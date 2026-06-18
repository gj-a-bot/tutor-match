import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { getParentLimitsSummary } from "@/lib/platform/parent-limits";

export type ParentBrowseContext = {
  isVip: boolean;
  contactQuota: number;
  lockedContactTutorId: string | null;
  proactiveContactFrozen: boolean;
  replacementContactBonus: number;
};

/** 家长浏览大学生列表时的会员与联系额度 */
export async function getParentBrowseContext(
  supabase: SupabaseClient,
  profile: Profile
): Promise<ParentBrowseContext> {
  const limits = await getParentLimitsSummary(supabase, profile);
  return {
    isVip: limits.isVip,
    contactQuota: limits.isVip ? 999 : limits.contactQuota,
    lockedContactTutorId: limits.lockedContactTutorId,
    proactiveContactFrozen: limits.proactiveContactFrozen,
    replacementContactBonus: limits.replacementContactBonus,
  };
}
