// The newest release on PyPI, alphas included, read once per build.
const cache = new Map<string, Promise<string | undefined>>();

async function fetchLatest(name: string): Promise<string | undefined> {
  try {
    const res = await fetch(`https://pypi.org/pypi/${name}/json`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return undefined;
    const data = await res.json();
    let best: string | undefined;
    let bestTime = '';
    for (const [version, files] of Object.entries(data.releases as Record<string, { upload_time_iso_8601: string; yanked: boolean }[]>)) {
      const live = files.filter((f) => !f.yanked);
      if (!live.length) continue;
      const time = live[0].upload_time_iso_8601;
      if (time > bestTime) [best, bestTime] = [version, time];
    }
    return best;
  } catch {
    return undefined;
  }
}

export function latestRelease(name: string): Promise<string | undefined> {
  if (!cache.has(name)) cache.set(name, fetchLatest(name));
  return cache.get(name)!;
}
