import { createClient } from "@supabase/supabase-js";

/** 是否已配置服务端 service role（未配置时不应直接调用 createAdminClient） */
export function hasAdminClient(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/** 仅服务端 API 路由使用；未配置环境变量时返回 null */
export function tryCreateAdminClient() {
  if (!hasAdminClient()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

/** 仅服务端 API 路由使用 */
export function createAdminClient() {
  const client = tryCreateAdminClient();
  if (!client) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY 未配置");
  }
  return client;
}
