import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";

export type TutorsAccessResult =
  | { allowed: true; profile: Profile }
  | { allowed: false; reason: "guest" | "tutor" | "not_vip" | "forbidden" };

/** 浏览大学生列表：已登录家长与管理员 */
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
    .select(
      "id,role,parent_membership,vip_expires_at,is_banned,ban_until,parent_contact_quota,parent_quota_period,replacement_contact_bonus,proactive_contact_frozen,org_verified,org_name,org_cert_status,display_name"
    )
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { allowed: false, reason: "forbidden" };
  }

  const p = profile as Profile;

  if (p.role === "admin" || p.role === "parent") {
    return { allowed: true, profile: p };
  }

  if (p.role === "tutor") {
    return { allowed: false, reason: "tutor" };
  }

  return { allowed: false, reason: "forbidden" };
}
