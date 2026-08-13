// Session-scoped cache for expensive web-search results. Uses sessionStorage so
// data is local + fast, survives in-app navigation, and clears when the tab
// closes (no stale data across sessions). All keys are namespaced.

const PREFIX = "samarthya:";

interface CacheEntry<T> {
  value: T;
  expires: number | null;
}

export function getSessionCache<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (entry.expires && Date.now() > entry.expires) {
      window.sessionStorage.removeItem(PREFIX + key);
      return null;
    }
    return entry.value;
  } catch {
    return null;
  }
}

export function setSessionCache<T>(key: string, value: T, ttlMs?: number): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CacheEntry<T> = {
      value,
      expires: ttlMs ? Date.now() + ttlMs : null,
    };
    window.sessionStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Storage full / unavailable — caching is best-effort.
  }
}

export function clearSessionCache(prefix?: string): void {
  if (typeof window === "undefined") return;
  const p = PREFIX + (prefix ?? "");
  for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
    const k = window.sessionStorage.key(i);
    if (k && k.startsWith(p)) {
      window.sessionStorage.removeItem(k);
    }
  }
}
