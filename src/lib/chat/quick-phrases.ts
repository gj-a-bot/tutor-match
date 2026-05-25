import type { UserRole } from "@/types/database";

export const PARENT_QUICK_PHRASES = [
  "我想联系这个大学生",
  "我想更换老师",
  "我想退款",
  "这个学生什么时候有空",
  "我想发布新的学习需求",
  "如何保障安全",
  "如何收费",
] as const;

export const TUTOR_QUICK_PHRASES = [
  "我想接单",
  "我想修改简历",
  "家长多久回复",
  "如何提现",
  "如何提高曝光",
  "遇到骚扰怎么办",
  "如何联系平台",
] as const;

export const ADMIN_QUICK_REPLIES = [
  "已收到，正在帮您联系",
  "对方暂时未回复",
  "请先确认预算",
  "请先支付托管费用",
  "已帮您登记需求",
] as const;

export const ADMIN_QUICK_ACTIONS = [
  { id: "rules", label: "平台规则", content: "【平台规则】学习交流须在平台内进行，禁止私下交换联系方式；撮合与收款由平台客服审核。" },
  {
    id: "payment",
    label: "收款说明",
    content:
      "【收款说明】请先与客服确认金额与课时，添加企业微信客服付款，付款后点击「我已付款」等待核实。",
  },
] as const;

export function getQuickPhrasesForRole(role: UserRole | undefined) {
  if (role === "parent") return [...PARENT_QUICK_PHRASES];
  if (role === "tutor") return [...TUTOR_QUICK_PHRASES];
  return [];
}
