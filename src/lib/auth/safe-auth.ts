import type { SupabaseClient } from "@supabase/supabase-js";
import { AUTH_TIMEOUT_MS, normalizeError, runRequest } from "@/lib/api/request";

/** 带超时与一次重试的密码登录，缓解 Failed to fetch */
export async function signInWithPasswordSafe(
  supabase: SupabaseClient,
  email: string,
  password: string
) {
  return runRequest(
    () =>
      supabase.auth.signInWithPassword({
        email,
        password,
      }),
    {
      timeoutMs: AUTH_TIMEOUT_MS,
      retries: 1,
      label: "登录",
    }
  );
}

/** 带超时的 getSession */
export async function getSessionSafe(supabase: SupabaseClient) {
  try {
    return await runRequest(() => supabase.auth.getSession(), {
      timeoutMs: 8000,
      retries: 1,
      label: "获取登录状态",
    });
  } catch (err) {
    console.warn("getSessionSafe:", err);
    return { data: { session: null }, error: normalizeError(err) };
  }
}
