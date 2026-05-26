import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";

/** 注册/登录后确保 profiles 行存在（触发器失败时的客户端兜底） */
export async function ensureProfile(
  supabase: SupabaseClient,
  userId: string,
  options: {
    email?: string | null;
    phone?: string | null;
    role?: UserRole;
    displayName?: string;
  }
) {
  const email =
    options.email?.trim() ||
    `${userId.slice(0, 8)}@users.local`;
  const phone = options.phone?.trim() || null;
  const displayName =
    options.displayName?.trim() ||
    phone ||
    email.split("@")[0] ||
    "用户";
  const role = options.role ?? "parent";

  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      email,
      phone,
      role,
      display_name: displayName,
    },
    { onConflict: "id" }
  );

  return { error };
}
