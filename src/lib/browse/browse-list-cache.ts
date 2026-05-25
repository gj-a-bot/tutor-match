/** 列表页内存 + session 缓存，返回时恢复数据与滚动位置 */

const TTL_MS = 5 * 60 * 1000;
const SCROLL_PREFIX = "tm_scroll_";
const DATA_PREFIX = "tm_browse_";

export interface BrowseListCacheEntry<T> {
  items: T[];
  page: number;
  hasMore: boolean;
  scrollY: number;
  filtersKey: string;
  savedAt: number;
}

const memory = new Map<string, BrowseListCacheEntry<unknown>>();

function storageKey(kind: string, filtersKey: string) {
  return `${DATA_PREFIX}${kind}_${filtersKey}`;
}

export function readBrowseListCache<T>(
  kind: string,
  filtersKey: string
): BrowseListCacheEntry<T> | null {
  const memKey = `${kind}:${filtersKey}`;
  const mem = memory.get(memKey) as BrowseListCacheEntry<T> | undefined;
  if (mem && Date.now() - mem.savedAt < TTL_MS) {
    return mem;
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(storageKey(kind, filtersKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BrowseListCacheEntry<T>;
    if (Date.now() - parsed.savedAt > TTL_MS) {
      sessionStorage.removeItem(storageKey(kind, filtersKey));
      return null;
    }
    memory.set(memKey, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function writeBrowseListCache<T>(
  kind: string,
  filtersKey: string,
  entry: Omit<BrowseListCacheEntry<T>, "filtersKey" | "savedAt">
) {
  const payload: BrowseListCacheEntry<T> = {
    ...entry,
    filtersKey,
    savedAt: Date.now(),
  };
  const memKey = `${kind}:${filtersKey}`;
  memory.set(memKey, payload as BrowseListCacheEntry<unknown>);

  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(storageKey(kind, filtersKey), JSON.stringify(payload));
    sessionStorage.setItem(`${SCROLL_PREFIX}${kind}_${filtersKey}`, String(entry.scrollY));
  } catch {
    /* quota */
  }
}

export function readBrowseScrollY(kind: string, filtersKey: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const v = sessionStorage.getItem(`${SCROLL_PREFIX}${kind}_${filtersKey}`);
    return v ? Number(v) : 0;
  } catch {
    return 0;
  }
}

export function clearBrowseListCache(kind: string, filtersKey?: string) {
  if (filtersKey) {
    memory.delete(`${kind}:${filtersKey}`);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(storageKey(kind, filtersKey));
      sessionStorage.removeItem(`${SCROLL_PREFIX}${kind}_${filtersKey}`);
    }
    return;
  }
  for (const key of [...memory.keys()]) {
    if (key.startsWith(`${kind}:`)) memory.delete(key);
  }
}
