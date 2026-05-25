import type { CsQueueStatus } from "@/types/platform";
import type { ManualPaymentStatus } from "@/types/platform";

export const CS_STATUS_LABEL: Record<CsQueueStatus, string> = {
  pending: "待处理",
  replied: "已跟进",
  completed: "已完成",
};

export function getCsDisplayStatus(
  csStatus: CsQueueStatus,
  unreadAdmin: number
): string {
  if (unreadAdmin > 0 && csStatus !== "completed") return "待回复";
  return CS_STATUS_LABEL[csStatus] ?? csStatus;
}

export const ROLE_LABEL: Record<string, string> = {
  parent: "家长",
  tutor: "大学生",
  admin: "客服",
};

export function getRoleBadgeStyle(
  role: string,
  isVip?: boolean
): { className: string; label: string } {
  if (role === "admin") {
    return {
      label: "客服",
      className: "bg-[#FFF8E1] text-[#B8860B] border-[#F9A825]/40",
    };
  }
  if (isVip || role === "vip") {
    return {
      label: "VIP家长",
      className: "bg-gradient-to-r from-[#FFF8E1] to-[#FFE082] text-[#B8860B] border-[#F9A825]/50",
    };
  }
  if (role === "tutor") {
    return {
      label: "大学生",
      className: "bg-[#E0F7FA] text-[#00838F] border-[#80CBC4]/50",
    };
  }
  return {
    label: "家长",
    className: "bg-[#E8FFF3] text-[#009A59] border-[#B8E6D0]",
  };
}

export const PAYMENT_STATUS_LABEL: Record<ManualPaymentStatus, string> = {
  none: "待确认",
  match_confirmed: "已确认撮合",
  awaiting_payment: "待付定金",
  payment_submitted: "待核实到账",
  payment_confirmed: "已支付定金",
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "待确认",
  in_progress: "进行中",
  completed: "已完成",
  cancelled: "已取消",
  disputed: "争议中",
};
