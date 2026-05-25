import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

/** 首页 SSR：仅拉 role，避免与客户端完整 profile 重复字段 */
export async function getInitialRole(): Promise<UserRole | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await Promise.race([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      new Promise<{ data: null }>((resolve) =>
        setTimeout(() => resolve({ data: null }), 5000)
      ),
    ]);

    return (data?.role as UserRole) ?? null;
  } catch {
    return null;
  }
}
