// The highest release on PyPI, alphas included, read once per build.
const cache = new Map<string, Promise<string | undefined>>();
const PRE = { a: 0, b: 1, rc: 2 } as const;

// Sort key of a version such as "1.2.0a3": the release numbers, then the
// pre-release stage (a < b < rc < final) and its number. Other forms give null.
function key(version: string): number[] | null {
  const m = /^(\d+(?:\.\d+)*)(?:(a|b|rc)(\d+))?$/.exec(version);
  if (!m) return null;
  const release = m[1].split('.').map(Number);
  while (release.length < 4) release.push(0);
  return [...release, m[2] ? PRE[m[2] as keyof typeof PRE] : 3, m[3] ? Number(m[3]) : 0];
}

function greater(a: number[], b: number[]): boolean {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

async function fetchHighest(name: string): Promise<string | undefined> {
  try {
    const res = await fetch(`https://pypi.org/pypi/${name}/json`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return undefined;
    const data = await res.json();
    let best: string | undefined;
    let bestKey: number[] | null = null;
    for (const [version, files] of Object.entries(data.releases as Record<string, { yanked: boolean }[]>)) {
      if (!files.some((f) => !f.yanked)) continue;
      const k = key(version);
      if (k && (!bestKey || greater(k, bestKey))) [best, bestKey] = [version, k];
    }
    return best;
  } catch {
    return undefined;
  }
}

export function latestRelease(name: string): Promise<string | undefined> {
  if (!cache.has(name)) cache.set(name, fetchHighest(name));
  return cache.get(name)!;
}
