import type { ManualPaymentStatus } from "@/types/platform";

export const PAYMENT_STATUS_ZH: Record<ManualPaymentStatus, string> = {
  none: "待确认",
  match_confirmed: "已确认撮合",
  awaiting_payment: "待付款",
  payment_submitted: "待核实到账",
  payment_confirmed: "已到账",
};

export const REQUEST_LIFECYCLE_ZH: Record<string, string> = {
  open: "可接单",
  matching: "客服匹配中",
  assigned: "已派遣",
  in_progress: "上课中",
  completed: "已完成",
  cancelled: "已取消",
};
