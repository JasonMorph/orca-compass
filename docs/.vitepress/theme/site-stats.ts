export function formatDownloads(downloads: number): string {
  return downloads < 1000
    ? String(downloads)
    : `${Math.floor(downloads / 1000).toLocaleString('en-US')}K+`
}
