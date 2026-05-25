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

/** 带超时的 getUser（服务端校验 JWT，勿用 getSession().user 作可信身份） */
export async function getUserSafe(supabase: SupabaseClient) {
  try {
    return await runRequest(() => supabase.auth.getUser(), {
      timeoutMs: 8000,
      retries: 1,
      label: "获取登录状态",
    });
  } catch (err) {
    console.warn("getUserSafe:", err);
    return { data: { user: null }, error: normalizeError(err) };
  }
}

/** @deprecated 请使用 getUserSafe */
export async function getSessionSafe(supabase: SupabaseClient) {
  const { data, error } = await getUserSafe(supabase);
  const user = data?.user ?? null;
  return {
    data: { session: user ? { user } : null },
    error,
  };
}
