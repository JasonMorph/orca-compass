import { describe, expect, it, vi } from 'vitest';
import { formatDownloads } from '../docs/.vitepress/theme/site-stats';
import { downloadRanges, refreshDownloads } from '../scripts/update-site-stats.mjs';

const previous = 1800;
const now = new Date('2025-01-01T15:30:00Z');
const metadata = {
  time: { created: '2024-01-01T20:30:00Z' },
};

describe('formatDownloads', () => {
  it.each([
    [0, '0'], [450, '450'], [999, '999'], [1000, '1K+'],
    [3499, '3K+'], [12999, '12K+'],
  ])('formats %i downloads as %s', (downloads, label) => {
    expect(formatDownloads(downloads)).toBe(label);
  });
});

describe('npm site stats', () => {
  it('splits inclusive dates into consecutive ranges across a leap year', () => {
    expect([...downloadRanges('2024-01-01', '2025-01-01')]).toEqual([
      { start: '2024-01-01', end: '2024-12-30' },
      { start: '2024-12-31', end: '2025-01-01' },
    ]);
  });

  function mockNpm({ failedRequest = 0 } = {}) {
    let requests = 0;
    return vi.fn(async (url: string) => {
      if (++requests === failedRequest) return new Response(null, { status: 503 });
      if (url === 'https://registry.npmjs.org/orcacompass') {
        return Response.json(metadata);
      }
      const match = /\/point\/([\d-]+):([\d-]+)\/orcacompass$/.exec(url);
      if (!match) throw new Error(`Unexpected npm URL: ${url}`);
      const [, start, end] = match;
      return Response.json({ package: 'orcacompass', start, end, downloads: requests * 1000 });
    });
  }

  it('sums every chunk from the npm creation date', async () => {
    const fetcher = mockNpm();
    expect(await refreshDownloads(previous, { fetcher, now })).toEqual({ downloads: 5000 });
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      'https://registry.npmjs.org/orcacompass',
      'https://api.npmjs.org/downloads/point/2024-01-01:2024-12-30/orcacompass',
      'https://api.npmjs.org/downloads/point/2024-12-31:2025-01-01/orcacompass',
    ]);
  });

  it('preserves the whole download total if a later chunk fails', async () => {
    const fetcher = mockNpm({ failedRequest: 3 });
    const { downloads, error } = await refreshDownloads(previous, { fetcher, now });
    expect(downloads).toBe(previous);
    expect(error).toHaveProperty('message', expect.stringContaining('HTTP 503'));
  });

  it('preserves the total during a registry outage', async () => {
    const fetcher = mockNpm({ failedRequest: 1 });
    const { downloads, error } = await refreshDownloads(previous, { fetcher, now });
    expect(downloads).toBe(previous);
    expect(error).toHaveProperty('message', expect.stringContaining('HTTP 503'));
  });
});
