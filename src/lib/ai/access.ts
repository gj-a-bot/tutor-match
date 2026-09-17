import {
  isOrgVerifiedParent,
  isVipParent,
  type VipParentProfileCheck,
} from "@/lib/platform/membership";

export const AI_VIP_REQUIRED_CODE = "AI_VIP_REQUIRED";
export const AI_VIP_REQUIRED_MESSAGE =
  "小优 AI 学习助手为 VIP 会员专属功能，开通会员后即可使用";

export const AI_ORG_BLOCKED_CODE = "AI_ORG_BLOCKED";
export const AI_ORG_BLOCKED_MESSAGE =
  "机构认证账号不支持使用小优，请使用招聘发布与面向家长的需求发布功能";

export type AiAccessProfile = VipParentProfileCheck;

export type AiAccessDeniedReason = "guest" | "not_vip" | "org";

/** 大学生或管理员可使用小优备课（在 /ai 页） */
export function canUsePrepAssistant(
  profile: AiAccessProfile | null | undefined
): boolean {
  if (!profile) return false;
  return profile.role === "tutor" || profile.role === "admin";
}

/** VIP 家长或管理员可使用小优 AI 答疑聊天（机构认证账号不可用） */
export function canUseAiPartner(
  profile: AiAccessProfile | null | undefined
): boolean {
  if (!profile) return false;
  if (profile.role === "admin") return true;
  if (profile.role === "tutor") return false;
  if (profile.role === "parent") {
    if (isOrgVerifiedParent(profile)) return false;
    return isVipParent(profile);
  }
  return false;
}

export function getAiAccessDeniedReason(
  user: { id: string } | null | undefined,
  profile: AiAccessProfile | null | undefined
): AiAccessDeniedReason | null {
  if (!user) return "guest";
  if (profile?.role === "tutor") return null;
  if (isOrgVerifiedParent(profile)) return "org";
  if (!canUseAiPartner(profile)) return "not_vip";
  return null;
}
