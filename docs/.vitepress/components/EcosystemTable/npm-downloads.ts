export const dayMs = 24 * 60 * 60 * 1000;

const earliestNpmStats = Date.parse("2015-01-10");
const downloadsEndpoint = "https://api.npmjs.org/downloads/point";

interface DownloadPoint {
  start: string;
  end: string;
  downloads: number;
}

export function formatDay(day: number) {
  return new Date(day).toISOString().slice(0, 10);
}

// 构建和浏览器补数共用并发上限，避免缺少快照时同时请求所有包的完整元数据。
export async function forEachPackage(names: Iterable<string>, load: (name: string) => Promise<void>) {
  const remaining = names[Symbol.iterator]();
  async function worker() {
    let item = remaining.next();
    while (!item.done) {
      await load(item.value);
      item = remaining.next();
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.json() as T;
}

export async function getLatestDownloadDay(): Promise<number | null> {
  const point = await fetchJson<DownloadPoint>(`${downloadsEndpoint}/last-day`).catch(() => null);
  const through = Date.parse(point?.end ?? "");
  return Number.isFinite(through) ? through : null;
}

export async function sumDownloadWindow(name: string, first: number, through: number): Promise<number | null> {
  try {
    // npm dates are inclusive. These windows have no overlap.
    let total = 0;
    for (let start = first; start <= through; start += 365 * dayMs) {
      const from = formatDay(start);
      const to = formatDay(Math.min(start + 364 * dayMs, through));
      const point = await fetchJson<DownloadPoint>(`${downloadsEndpoint}/${from}:${to}/${name}`);
      if (point.start !== from || point.end !== to ||
          !Number.isSafeInteger(point.downloads) || point.downloads < 0) {
        return null;
      }
      total += point.downloads;
    }
    return total;
  } catch {
    return null;
  }
}

export async function getCumulativeDownloads(name: string, through: number): Promise<number | null> {
  try {
    const metadata = await fetchJson<{ time?: { created?: string } }>(
      `https://registry.npmjs.org/${encodeURIComponent(name)}`
    );
    const created = Date.parse(metadata.time?.created?.slice(0, 10) ?? "");
    return Number.isFinite(created) && created >= earliestNpmStats
      ? await sumDownloadWindow(name, created, through)
      : null;
  } catch {
    return null;
  }
}
