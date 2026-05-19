import type { SupabaseClient } from "@supabase/supabase-js";
import { isVipParent } from "@/lib/platform/membership";
import type { Profile } from "@/types/database";

export type TutorsAccessResult =
  | { allowed: true; profile: Profile }
  | { allowed: false; reason: "guest" | "tutor" | "not_vip" | "forbidden" };

/** 是否可访问「找学长」列表（仅 VIP 家长与管理员） */
export async function checkTutorsBrowseAccess(
  supabase: SupabaseClient
): Promise<TutorsAccessResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { allowed: false, reason: "guest" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,role,parent_membership,vip_expires_at,is_banned,ban_until")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { allowed: false, reason: "forbidden" };
  }

  const p = profile as Profile;

  if (p.role === "admin") {
    return { allowed: true, profile: p };
  }

  if (p.role === "tutor") {
    return { allowed: false, reason: "tutor" };
  }

  if (p.role === "parent" && isVipParent(p)) {
    return { allowed: true, profile: p };
  }

  if (p.role === "parent") {
    return { allowed: false, reason: "not_vip" };
  }

  return { allowed: false, reason: "forbidden" };
}
