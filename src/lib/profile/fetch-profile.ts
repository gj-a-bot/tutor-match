import { withTimeout } from "@/lib/async/with-timeout";
import { PROFILE_SELECT_COLUMNS } from "@/lib/profile/columns";
import type { Profile } from "@/types/database";
import type { SupabaseClient } from "@supabase/supabase-js";

const PROFILE_TIMEOUT_MS = 6000;
const cache = new Map<string, Profile | null>();
const inflight = new Map<string, Promise<Profile | null>>();

/** 清除缓存（登出或主动刷新时） */
export function invalidateProfileCache(userId?: string) {
  if (userId) {
    cache.delete(userId);
    inflight.delete(userId);
    return;
  }
  cache.clear();
  inflight.clear();
}

/**
 * 全局单例：同一 userId 只发起一次 profiles 查询，失败返回 null 不抛错。
 */
export async function fetchProfileOnce(
  supabase: SupabaseClient,
  userId: string,
  options?: { force?: boolean }
): Promise<Profile | null> {
  if (!options?.force && cache.has(userId)) {
    return cache.get(userId) ?? null;
  }

  const existing = inflight.get(userId);
  if (existing && !options?.force) {
    return existing;
  }

  const promise = (async (): Promise<Profile | null> => {
    try {
      const result = await withTimeout(
        supabase
          .from("profiles")
          .select(PROFILE_SELECT_COLUMNS)
          .eq("id", userId)
          .maybeSingle(),
        PROFILE_TIMEOUT_MS,
        { data: null, error: null }
      );

      if (result.error) {
        console.warn("fetchProfileOnce:", result.error.message);
        cache.set(userId, null);
        return null;
      }

      cache.set(userId, result.data);
      return result.data;
    } catch (err) {
      console.warn("fetchProfileOnce:", err);
      cache.set(userId, null);
      return null;
    } finally {
      inflight.delete(userId);
    }
  })();

  inflight.set(userId, promise);
  return promise;
}
