import type { MineApplicationItem } from "@/app/api/applications/mine/route";

const BRIEF_TTL_MS = 5 * 60 * 1000;
const APPS_TTL_MS = 30 * 1000;

let briefCache: { tutorProfileId: string | null; at: number } | null = null;
let briefInflight: Promise<string | null> | null = null;

const appsByKey = new Map<
  string,
  { map: Record<string, MineApplicationItem>; at: number }
>();
const appsInflight = new Map<string, Promise<Record<string, MineApplicationItem>>>();

export function getCachedTutorProfileId(): string | null | undefined {
  if (!briefCache) return undefined;
  if (Date.now() - briefCache.at > BRIEF_TTL_MS) {
    briefCache = null;
    return undefined;
  }
  return briefCache.tutorProfileId;
}

export function setCachedTutorProfileId(tutorProfileId: string | null) {
  briefCache = { tutorProfileId, at: Date.now() };
}

export async function fetchTutorProfileIdOnce(): Promise<string | null> {
  const cached = getCachedTutorProfileId();
  if (cached !== undefined) return cached;

  if (briefInflight) return briefInflight;

  briefInflight = (async () => {
    try {
      const res = await fetch("/api/tutor/profile-brief", { cache: "no-store" });
      const data = await res.json();
      const id = res.ok && data.tutorProfileId ? (data.tutorProfileId as string) : null;
      setCachedTutorProfileId(id);
      return id;
    } catch {
      setCachedTutorProfileId(null);
      return null;
    } finally {
      briefInflight = null;
    }
  })();

  return briefInflight;
}

function appsCacheKey(requestIds: string[]) {
  return [...requestIds].sort().join(",");
}

export function getCachedApplications(
  requestIds: string[]
): Record<string, MineApplicationItem> | undefined {
  if (!requestIds.length) return {};
  const key = appsCacheKey(requestIds);
  const hit = appsByKey.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > APPS_TTL_MS) {
    appsByKey.delete(key);
    return undefined;
  }
  return hit.map;
}

export function mergeApplicationsCache(map: Record<string, MineApplicationItem>) {
  const ids = Object.keys(map);
  if (!ids.length) return;
  const key = appsCacheKey(ids);
  appsByKey.set(key, { map, at: Date.now() });
}

export async function fetchApplicationsForRequests(
  requestIds: string[]
): Promise<Record<string, MineApplicationItem>> {
  if (!requestIds.length) return {};

  const cached = getCachedApplications(requestIds);
  if (cached) return cached;

  const key = appsCacheKey(requestIds);
  const inflight = appsInflight.get(key);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const res = await fetch(
        `/api/applications/mine?requestIds=${requestIds.join(",")}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      const map = (res.ok ? data.applications : {}) as Record<
        string,
        MineApplicationItem
      >;
      mergeApplicationsCache(map);
      return map;
    } catch {
      return {};
    } finally {
      appsInflight.delete(key);
    }
  })();

  appsInflight.set(key, promise);
  return promise;
}

export function invalidateApplicationsCache() {
  appsByKey.clear();
  appsInflight.clear();
}

const batchPending = new Set<string>();
const batchWaiters = new Map<string, Array<(app: MineApplicationItem | null) => void>>();
let batchTimer: ReturnType<typeof setTimeout> | null = null;

/** 列表页合并为一次批量请求（50ms 窗口） */
export function queueApplicationLookup(
  requestId: string,
  onResult: (app: MineApplicationItem | null) => void
) {
  const cachedMaps = Array.from(appsByKey.values());
  for (const entry of cachedMaps) {
    if (Date.now() - entry.at <= APPS_TTL_MS && entry.map[requestId]) {
      onResult(entry.map[requestId]);
      return;
    }
  }

  const waiters = batchWaiters.get(requestId) ?? [];
  waiters.push(onResult);
  batchWaiters.set(requestId, waiters);
  batchPending.add(requestId);

  if (batchTimer) return;
  batchTimer = setTimeout(() => {
    batchTimer = null;
    const ids = Array.from(batchPending);
    batchPending.clear();
    if (!ids.length) return;

    void fetchApplicationsForRequests(ids).then((map) => {
      for (const id of ids) {
        const cbs = batchWaiters.get(id) ?? [];
        batchWaiters.delete(id);
        const app = map[id] ?? null;
        for (const cb of cbs) cb(app);
      }
    });
  }, 50);
}
