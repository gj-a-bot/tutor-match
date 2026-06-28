import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { hasEnhancedParentAccess, isVipParent } from "@/lib/platform/membership";

export const FREE_MONTHLY_REQUEST_LIMIT = 3;
export const FREE_MONTHLY_CONTACT_QUOTA = 1;
export const VIP_REQUEST_FEATURED_PRIORITY = 10;

export function currentQuotaPeriod(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function monthStartIso(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
}

/** 本月已用于主动联系的学生（客服会话关联对象） */
export async function getParentLockedContactTutorId(
  supabase: SupabaseClient,
  parentId: string
): Promise<string | null> {
  const { data } = await supabase
    .from("support_conversations")
    .select("related_tutor_id")
    .eq("user_id", parentId)
    .eq("intent", "contact_tutor")
    .not("related_tutor_id", "is", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.related_tutor_id ?? null;
}

/** 自然月内已发布需求数（含待审核） */
export async function countParentRequestsThisMonth(
  supabase: SupabaseClient,
  parentId: string
): Promise<number> {
  const { count, error } = await supabase
    .from("parent_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", parentId)
    .gte("created_at", monthStartIso());

  if (error) {
    console.warn("countParentRequestsThisMonth:", error.message);
    return 0;
  }
  return count ?? 0;
}

export type ParentPublishCheck =
  | { ok: true; remaining: number | null }
  | { ok: false; code: "REQUEST_LIMIT"; message: string; used: number; limit: number };

export async function checkParentCanPublishRequest(
  supabase: SupabaseClient,
  profile: Profile
): Promise<ParentPublishCheck> {
  if (profile.role !== "parent") {
    return { ok: true, remaining: null };
  }
  if (hasEnhancedParentAccess(profile)) {
    return { ok: true, remaining: null };
  }

  const used = await countParentRequestsThisMonth(supabase, profile.id);
  if (used >= FREE_MONTHLY_REQUEST_LIMIT) {
    return {
      ok: false,
      code: "REQUEST_LIMIT",
      message: `普通家长每月最多发布 ${FREE_MONTHLY_REQUEST_LIMIT} 次需求，本月已用完。升级 VIP 可无限发布。`,
      used,
      limit: FREE_MONTHLY_REQUEST_LIMIT,
    };
  }

  return {
    ok: true,
    remaining: FREE_MONTHLY_REQUEST_LIMIT - used,
  };
}

/** 新自然月自动恢复普通家长 1 次主动联系额度 */
export async function ensureParentMonthlyContactQuota(
  supabase: SupabaseClient,
  profile: Profile
): Promise<Profile> {
  if (profile.role !== "parent" || hasEnhancedParentAccess(profile)) {
    return profile;
  }

  if (profile.proactive_contact_frozen) {
    return profile;
  }

  const period = currentQuotaPeriod();
  if (profile.parent_quota_period === period) {
    return profile;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      parent_contact_quota: FREE_MONTHLY_CONTACT_QUOTA,
      parent_quota_period: period,
      updated_at: new Date().toISOString(),
    })
    .eq("id", profile.id)
    .select(
      "id,role,parent_membership,parent_contact_quota,parent_quota_period,vip_expires_at,is_banned,ban_until"
    )
    .single();

  if (error || !data) {
    return profile;
  }

  return { ...profile, ...(data as Profile) };
}

export type ParentLimitsSummary = {
  isVip: boolean;
  isOrgVerified: boolean;
  hasEnhancedAccess: boolean;
  requestsUsedThisMonth: number;
  requestsLimit: number | null;
  requestsRemaining: number | null;
  contactQuota: number;
  contactQuotaPeriod: string;
  /** 本月已联系的学生（额度用完后仅可继续该会话） */
  lockedContactTutorId: string | null;
  /** 试课不满意退出后不可再主动联系（VIP 除外） */
  proactiveContactFrozen: boolean;
  /** 换人赠送的免费主动联系次数 */
  replacementContactBonus: number;
};

export async function getParentLimitsSummary(
  supabase: SupabaseClient,
  profile: Profile
): Promise<ParentLimitsSummary> {
  const refreshed = await ensureParentMonthlyContactQuota(supabase, profile);
  const vip = isVipParent(refreshed);
  const orgVerified = refreshed.org_verified === true;
  const enhanced = hasEnhancedParentAccess(refreshed);
  const used = await countParentRequestsThisMonth(supabase, refreshed.id);

  const frozen =
    !enhanced && Boolean(refreshed.proactive_contact_frozen);
  const replacementBonus = refreshed.replacement_contact_bonus ?? 0;

  let contactQuota = enhanced
    ? 999
    : refreshed.parent_contact_quota == null
      ? FREE_MONTHLY_CONTACT_QUOTA
      : Math.max(0, refreshed.parent_contact_quota);

  if (frozen && replacementBonus <= 0) {
    contactQuota = 0;
  }

  const lockedContactTutorId =
    !enhanced && contactQuota <= 0 && replacementBonus <= 0
      ? await getParentLockedContactTutorId(supabase, refreshed.id)
      : null;

  return {
    isVip: vip,
    isOrgVerified: orgVerified,
    hasEnhancedAccess: enhanced,
    requestsUsedThisMonth: used,
    requestsLimit: enhanced ? null : FREE_MONTHLY_REQUEST_LIMIT,
    requestsRemaining: enhanced ? null : Math.max(0, FREE_MONTHLY_REQUEST_LIMIT - used),
    contactQuota,
    contactQuotaPeriod: currentQuotaPeriod(),
    lockedContactTutorId,
    proactiveContactFrozen: frozen,
    replacementContactBonus: replacementBonus,
  };
}
