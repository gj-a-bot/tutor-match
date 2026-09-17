import type { Profile } from "@/types/database";
import type { ParentMembership } from "@/types/platform";

/** isVipParent 判定所需的最小 profile 字段（支持 Supabase 部分 select） */
export type VipParentProfileCheck = Pick<Profile, "role"> &
  Partial<
    Pick<
      Profile,
      | "is_banned"
      | "ban_until"
      | "parent_membership"
      | "vip_expires_at"
      | "org_verified"
      | "org_name"
      | "org_cert_status"
      | "display_name"
      | "email"
    >
  >;

/** 机构认证已通过的家长（可发布招聘/机构服务） */
export function isOrgVerifiedParent(
  profile: VipParentProfileCheck | null | undefined
): boolean {
  if (!profile || profile.role !== "parent") return false;
  if (profile.is_banned) return false;
  if (profile.ban_until && new Date(profile.ban_until) > new Date()) return false;
  return profile.org_verified === true;
}

/**
 * 机构账号（含审核中 / 已通过 / 被拒可重提）
 * 用于登录后展示机构界面；发布权限仍以 isOrgVerifiedParent 为准
 */
export function isOrgAccountParent(
  profile: VipParentProfileCheck | null | undefined
): boolean {
  if (!profile || profile.role !== "parent") return false;
  if (profile.is_banned) return false;
  if (profile.ban_until && new Date(profile.ban_until) > new Date()) return false;
  if (profile.org_verified === true) return true;
  const status = profile.org_cert_status;
  if (status === "pending" || status === "approved" || status === "rejected") {
    return true;
  }
  // 兜底：已填写机构名即视为机构账号（避免字段未同步时仍显示家长会员）
  return Boolean(profile.org_name?.trim());
}

/** 账号类型文案：机构不显示「普通会员」 */
export function getAccountTypeLabel(
  profile: VipParentProfileCheck | null | undefined
): string {
  if (!profile) return "用户";
  if (profile.role === "tutor") return "学习伙伴";
  if (profile.role === "admin") return "管理员";
  if (isOrgAccountParent(profile)) {
    if (isOrgVerifiedParent(profile)) return "机构";
    if (profile.org_cert_status === "pending") return "机构（审核中）";
    if (profile.org_cert_status === "rejected") return "机构（未通过）";
    return "机构";
  }
  return getMembershipLabel(profile.parent_membership);
}

/**
 * 对外展示名：机构账号优先显示机构名，避免「家长XXXX」
 */
export function getProfileDisplayName(
  profile:
    | (Partial<Pick<Profile, "role" | "org_name" | "org_verified" | "org_cert_status" | "display_name" | "email">> &
        object)
    | null
    | undefined,
  fallback = "用户"
): string {
  if (!profile) return fallback;
  const orgName = profile.org_name?.trim();
  if (
    orgName &&
    (profile.role === "parent" || profile.role == null) &&
    (profile.org_verified === true ||
      profile.org_cert_status === "approved" ||
      profile.org_cert_status === "pending" ||
      profile.org_cert_status === "rejected" ||
      Boolean(orgName))
  ) {
    return orgName;
  }
  return (
    profile.display_name?.trim() ||
    profile.email?.split("@")[0] ||
    fallback
  );
}

/** 发布需求 / 主动联系等权益：VIP 或机构认证 */
export function hasEnhancedParentAccess(
  profile: VipParentProfileCheck | null | undefined
): boolean {
  return isVipParent(profile) || isOrgVerifiedParent(profile);
}

/** 是否为有效 VIP 家长 */
export function isVipParent(
  profile: VipParentProfileCheck | null | undefined
): boolean {
  if (!profile || profile.role !== "parent") return false;
  if (profile.is_banned) return false;
  if (profile.ban_until && new Date(profile.ban_until) > new Date()) return false;
  if (profile.parent_membership !== "vip") return false;
  if (profile.vip_expires_at && new Date(profile.vip_expires_at) <= new Date()) {
    return false;
  }
  return true;
}

export function getMembershipLabel(m: ParentMembership | null | undefined) {
  return m === "vip" ? "VIP 会员" : "普通会员";
}

export const FREE_PARENT_BENEFITS = [
  "发布家教需求（每月最多 3 次），学生可主动投递简历",
  "浏览所有大学生家教简历",
  "每月可主动联系 1 位学生（用完后仅能处理投递，无法再联系其他学生）",
] as const;

export const ORG_VERIFIED_BENEFITS = [
  "平台「机构认证」专属标识，登录后显示机构名称",
  "在「找学长」发布招聘/兼职信息，供大学生投递",
  "在「发布需求」面向家长展示机构班课/服务",
  "无限发布，客服协助撮合",
] as const;

export const VIP_BENEFITS = [
  "小优 AI 学习助手（答疑、能力画像、智能匹配）",
  "无限发布家教需求",
  "发布的需求优先展示在首页",
  "可主动联系更多学生（客服撮合）",
  "不满意可随时更换老师（联系客服）",
  "可对家教进行评分和评价",
  "获得「VIP 专属标识」",
] as const;

/** @deprecated 使用 FREE_PARENT_BENEFITS */
export const FREE_PARENT_LIMITS = FREE_PARENT_BENEFITS;
