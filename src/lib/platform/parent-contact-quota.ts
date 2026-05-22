import type { SupabaseClient } from "@supabase/supabase-js";
import { isVipParent } from "@/lib/platform/membership";
import type { Profile } from "@/types/database";

export type ParentContactCheck =
  | { ok: true; deductQuota: boolean }
  | { ok: false; code: "QUOTA_EXCEEDED"; message: string };

const QUOTA_MESSAGE =
  "普通家长仅可主动联系 1 位同学，升级会员后可无限撮合";

/** 大学生是否已向该家长的需求投递（可免额度联系） */
export async function tutorHasAppliedToParent(
  supabase: SupabaseClient,
  parentId: string,
  tutorUserId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("applications")
    .select("id")
    .eq("parent_id", parentId)
    .eq("tutor_id", tutorUserId)
    .in("status", ["pending", "reviewing", "accepted"])
    .limit(1);
  return (data?.length ?? 0) > 0;
}

export async function checkParentContactTutor(
  supabase: SupabaseClient,
  profile: Profile,
  tutorUserId: string
): Promise<ParentContactCheck> {
  if (profile.role !== "parent") {
    return { ok: true, deductQuota: false };
  }

  if (isVipParent(profile)) {
    return { ok: true, deductQuota: false };
  }

  const hasApplication = await tutorHasAppliedToParent(supabase, profile.id, tutorUserId);
  if (hasApplication) {
    return { ok: true, deductQuota: false };
  }

  const quota = profile.parent_contact_quota ?? 1;
  if (quota <= 0) {
    return { ok: false, code: "QUOTA_EXCEEDED", message: QUOTA_MESSAGE };
  }

  return { ok: true, deductQuota: true };
}

export async function deductParentContactQuota(
  supabase: SupabaseClient,
  parentId: string
): Promise<void> {
  const { data: row } = await supabase
    .from("profiles")
    .select("parent_contact_quota")
    .eq("id", parentId)
    .single();

  const current = row?.parent_contact_quota ?? 1;
  if (current <= 0) return;

  await supabase
    .from("profiles")
    .update({
      parent_contact_quota: Math.max(0, current - 1),
      updated_at: new Date().toISOString(),
    })
    .eq("id", parentId);
}
