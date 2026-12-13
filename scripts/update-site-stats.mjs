import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageName = 'orcacompass';
const registryUrl = `https://registry.npmjs.org/${packageName}`;
const statsFile = new URL('../docs/.vitepress/site-stats.json', import.meta.url);
const dayMs = 86_400_000;
const validDownloads = value => Number.isSafeInteger(value) && value >= 0;
const utcDay = date => date.toISOString().slice(0, 10);

// npm counts both endpoint dates, so each chunk ends a day before the next begins.
export function* downloadRanges(start, end) {
  const first = Date.parse(start);
  const last = Date.parse(end);
  if (!Number.isFinite(first) || !Number.isFinite(last) || first > last) {
    throw new Error('Invalid npm download date range');
  }
  for (let day = first; day <= last; day += 365 * dayMs) {
    yield {
      start: utcDay(new Date(day)),
      end: utcDay(new Date(Math.min(day + 364 * dayMs, last))),
    };
  }
}

async function fetchJson(fetcher, url) {
  const response = await fetcher(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return response.json();
}

async function fetchDownloads(fetcher, created, now) {
  const launch = new Date(typeof created === 'string' ? created : NaN);
  if (!Number.isFinite(launch.getTime()) || launch > now) throw new Error('Invalid npm creation date');

  let total = 0;
  for (const { start, end } of downloadRanges(utcDay(launch), utcDay(now))) {
    const data = await fetchJson(fetcher, `https://api.npmjs.org/downloads/point/${start}:${end}/${packageName}`);
    if (data?.package !== packageName || data.start !== start || data.end !== end ||
        !validDownloads(data.downloads) || !validDownloads(total + data.downloads)) {
      throw new Error(`Invalid npm download count for ${start} through ${end}`);
    }
    total += data.downloads;
  }
  return total;
}

export async function refreshDownloads(previous, { fetcher = fetch, now = new Date() } = {}) {
  try {
    const metadata = await fetchJson(fetcher, registryUrl);
    return { downloads: await fetchDownloads(fetcher, metadata?.time?.created, now) };
  } catch (error) {
    return { downloads: previous, error };
  }
}

async function main() {
  const existing = await readFile(statsFile, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  const previous = existing === undefined ? undefined : JSON.parse(existing);
  const { downloads, error } = await refreshDownloads(previous?.downloads);
  if (error) console.warn(`npm downloads: ${error}`);
  if (!validDownloads(downloads)) throw new Error('No valid cached or fetched npm download count');

  const snapshot = `${JSON.stringify({ downloads }, null, 2)}\n`;
  if (snapshot !== existing) {
    const temporary = new URL(`./site-stats-${randomUUID()}.tmp`, statsFile);
    try {
      await writeFile(temporary, snapshot);
      await rename(temporary, statsFile);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  console.log(`OrcaCompass npm stats: ${downloads} cumulative downloads`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await main();
}
