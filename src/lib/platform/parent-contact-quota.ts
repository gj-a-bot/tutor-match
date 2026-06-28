import type { SupabaseClient } from "@supabase/supabase-js";
import { hasEnhancedParentAccess, isVipParent } from "@/lib/platform/membership";
import {
  PROACTIVE_CONTACT_FROZEN_MESSAGE,
} from "@/lib/platform/information-fee-policy";
import {
  currentQuotaPeriod,
  ensureParentMonthlyContactQuota,
  FREE_MONTHLY_CONTACT_QUOTA,
  getParentLockedContactTutorId,
} from "@/lib/platform/parent-limits";
import type { Profile } from "@/types/database";

export type ParentContactCheck =
  | { ok: true; deductQuota: boolean; useReplacementBonus: boolean }
  | { ok: false; code: "QUOTA_EXCEEDED" | "PROACTIVE_FROZEN"; message: string };

const QUOTA_MESSAGE =
  "本月主动联系额度已用完（普通家长每月仅可联系 1 位学生），升级 VIP 可联系更多";

/** 该大学生已向家长投递/被接受时，家长主动联系不扣额度 */
async function tutorHasAppliedToParent(
  supabase: SupabaseClient,
  parentId: string,
  tutorUserId: string
): Promise<boolean> {
  const { count, error } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", parentId)
    .eq("tutor_id", tutorUserId)
    .in("status", ["pending", "reviewing", "accepted"]);

  if (error) {
    console.warn("tutorHasAppliedToParent:", error.message);
    return false;
  }
  return (count ?? 0) > 0;
}

function readContactQuota(profile: Profile): number {
  if (profile.parent_contact_quota == null) {
    return FREE_MONTHLY_CONTACT_QUOTA;
  }
  return profile.parent_contact_quota;
}

export function isParentProactiveContactFrozen(
  profile: Profile | null | undefined
): boolean {
  if (!profile || profile.role !== "parent") return false;
  if (hasEnhancedParentAccess(profile)) return false;
  return Boolean(profile.proactive_contact_frozen);
}

export async function checkParentContactTutor(
  supabase: SupabaseClient,
  profile: Profile,
  tutorUserId: string
): Promise<ParentContactCheck> {
  if (profile.role !== "parent") {
    return { ok: true, deductQuota: false, useReplacementBonus: false };
  }

  if (hasEnhancedParentAccess(profile)) {
    return { ok: true, deductQuota: false, useReplacementBonus: false };
  }

  if (await tutorHasAppliedToParent(supabase, profile.id, tutorUserId)) {
    return { ok: true, deductQuota: false, useReplacementBonus: false };
  }

  if (isParentProactiveContactFrozen(profile)) {
    return {
      ok: false,
      code: "PROACTIVE_FROZEN",
      message: PROACTIVE_CONTACT_FROZEN_MESSAGE,
    };
  }

  profile = await ensureParentMonthlyContactQuota(supabase, profile);

  const replacementBonus = profile.replacement_contact_bonus ?? 0;
  if (replacementBonus > 0) {
    return { ok: true, deductQuota: false, useReplacementBonus: true };
  }

  const quota = readContactQuota(profile);

  if (quota <= 0) {
    const lockedTutorId = await getParentLockedContactTutorId(
      supabase,
      profile.id
    );
    if (lockedTutorId && lockedTutorId === tutorUserId) {
      return { ok: true, deductQuota: false, useReplacementBonus: false };
    }
    return { ok: false, code: "QUOTA_EXCEEDED", message: QUOTA_MESSAGE };
  }

  return { ok: true, deductQuota: true, useReplacementBonus: false };
}

export async function deductParentContactQuota(
  supabase: SupabaseClient,
  parentId: string
): Promise<void> {
  const { data: row } = await supabase
    .from("profiles")
    .select("parent_contact_quota, parent_quota_period")
    .eq("id", parentId)
    .single();

  const current = row?.parent_contact_quota;
  if (current == null || current <= 0) return;

  await supabase
    .from("profiles")
    .update({
      parent_contact_quota: Math.max(0, current - 1),
      parent_quota_period: row?.parent_quota_period ?? currentQuotaPeriod(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", parentId);
}

export async function deductReplacementContactBonus(
  supabase: SupabaseClient,
  parentId: string
): Promise<void> {
  const { data: row } = await supabase
    .from("profiles")
    .select("replacement_contact_bonus")
    .eq("id", parentId)
    .single();

  const current = row?.replacement_contact_bonus ?? 0;
  if (current <= 0) return;

  await supabase
    .from("profiles")
    .update({
      replacement_contact_bonus: Math.max(0, current - 1),
      updated_at: new Date().toISOString(),
    })
    .eq("id", parentId);
}

/** 联系成功后扣减额度或换人赠送次数 */
export async function applyParentContactDeduction(
  supabase: SupabaseClient,
  parentId: string,
  check: Extract<ParentContactCheck, { ok: true }>
): Promise<void> {
  if (check.useReplacementBonus) {
    await deductReplacementContactBonus(supabase, parentId);
    return;
  }
  if (check.deductQuota) {
    await deductParentContactQuota(supabase, parentId);
  }
}
