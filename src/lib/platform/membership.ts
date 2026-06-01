import type { Profile } from "@/types/database";
import type { ParentMembership } from "@/types/platform";

/** 是否为有效 VIP 家长 */
export function isVipParent(profile: Profile | null | undefined): boolean {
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

export const VIP_BENEFITS = [
  "使用「找学长」主动搜索学习伙伴",
  "查看学校认证、证书与完整简历",
  "发起平台投诉与优先客服撮合",
  "平台担保下单与托管结算",
  "学习助手「小优」无限对话（普通用户 10 轮/天）",
  "查看孩子学习进展报告与能力画像",
] as const;

export const FREE_PARENT_LIMITS = [
  "可发布学习需求，等待伙伴投递简历",
  "在「收到的简历」中查看投递并接收/拒绝",
  "不可使用「找学长」主动搜索",
  "联系学习伙伴需通过平台客服审核",
] as const;
