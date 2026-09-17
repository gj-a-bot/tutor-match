import type { RequestLifecycleStatus } from "@/types/platform";

/** 列表/详情查询字段 */
export const REQUEST_BROWSE_SELECT =
  "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,lesson_hours,start_date,end_date,lesson_frequency_text,expected_duration_text,detailed_address,hourly_rate,estimated_total_price,platform_service_fee,tutor_expected_income,description,status,lifecycle_status,assigned_tutor_user_id,applicant_count,view_count,featured_priority,is_org_request,org_audience,created_at,closed_at,assigned_at";

/** 内容审核通过后、可投递 */
export const REQUEST_LISTABLE_LIFECYCLE: RequestLifecycleStatus[] = ["open"];

/** 不可再投递 / 联系撮合 */
export const REQUEST_CLOSED_LIFECYCLE: RequestLifecycleStatus[] = [
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
];

/** 列表卡片灰显、禁止报名 */
export const REQUEST_GRAYED_LIFECYCLE: RequestLifecycleStatus[] = [
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
];

export const REQUEST_LIFECYCLE_LABEL: Record<RequestLifecycleStatus, string> = {
  open: "可接单",
  matching: "客服匹配中",
  assigned: "已匹配老师",
  in_progress: "上课中",
  completed: "已完成",
  cancelled: "已取消",
};

/** 列表短标签（移动端友好） */
export const REQUEST_LIFECYCLE_UI: Record<
  RequestLifecycleStatus,
  { dot: string; short: string; className: string }
> = {
  open: { dot: "🟢", short: "可报名", className: "bg-[#E8FFF3] text-[#00A35C]" },
  matching: { dot: "🟡", short: "匹配中", className: "bg-amber-50 text-amber-700" },
  assigned: { dot: "🔵", short: "已派遣", className: "bg-blue-50 text-blue-700" },
  in_progress: { dot: "🟣", short: "进行中", className: "bg-violet-50 text-violet-700" },
  completed: { dot: "⚫", short: "已完成", className: "bg-gray-100 text-gray-600" },
  cancelled: { dot: "🔴", short: "已取消", className: "bg-red-50 text-red-600" },
};

export type RequestLifecycleFilter = "active" | "open" | "matching" | "ended" | "all";

export const REQUEST_LIFECYCLE_FILTER_TABS: {
  value: RequestLifecycleFilter;
  label: string;
}[] = [
  { value: "all", label: "全部" },
  { value: "active", label: "可报名" },
  { value: "matching", label: "匹配中" },
  { value: "ended", label: "已结束" },
  { value: "open", label: "仅开放" },
];

const LIFECYCLE_SORT_ORDER: Record<RequestLifecycleStatus, number> = {
  open: 0,
  matching: 1,
  assigned: 2,
  in_progress: 3,
  completed: 4,
  cancelled: 5,
};

export function getLifecycleStatusesForFilter(
  filter?: string | null
): RequestLifecycleStatus[] {
  const f = (filter || "all") as RequestLifecycleFilter;
  switch (f) {
    case "open":
      return ["open"];
    case "matching":
      return ["matching"];
    case "ended":
      return ["assigned", "in_progress", "completed"];
    case "all":
      return ["open", "matching", "assigned", "in_progress", "completed", "cancelled"];
    case "active":
    default:
      return ["open", "matching"];
  }
}

export function sortRequestsForBrowse<
  T extends { lifecycle_status?: string | null; featured_priority?: number | null },
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const fp = (b.featured_priority ?? 0) - (a.featured_priority ?? 0);
    if (fp !== 0) return fp;
    const la = LIFECYCLE_SORT_ORDER[(a.lifecycle_status ?? "open") as RequestLifecycleStatus] ?? 9;
    const lb = LIFECYCLE_SORT_ORDER[(b.lifecycle_status ?? "open") as RequestLifecycleStatus] ?? 9;
    if (la !== lb) return la - lb;
    return 0;
  });
}

export function isRequestOpenForApplications(lifecycle: string | null | undefined) {
  return lifecycle === "open";
}

export function isRequestGrayedInList(lifecycle: string | null | undefined) {
  return REQUEST_GRAYED_LIFECYCLE.includes(lifecycle as RequestLifecycleStatus);
}

export function isRequestPubliclyListable(
  approvalStatus: string,
  lifecycle: string | null | undefined
) {
  return approvalStatus === "approved" && lifecycle === "open";
}

export function canContactForRequest(lifecycle: string | null | undefined) {
  return lifecycle === "open" || lifecycle === "matching";
}

export function getRequestClosedListHint(lifecycle: string | null | undefined) {
  if (lifecycle === "assigned" || lifecycle === "in_progress") {
    return "已匹配老师";
  }
  if (lifecycle === "completed") {
    return "该需求已结束";
  }
  if (lifecycle === "cancelled") {
    return "需求已取消";
  }
  return null;
}

export function getRequestDetailClosedMessage(lifecycle: string | null | undefined) {
  if (lifecycle === "assigned" || lifecycle === "in_progress") {
    return "该需求已成功匹配";
  }
  if (lifecycle === "completed") {
    return "该学习需求已结束";
  }
  if (lifecycle === "cancelled") {
    return "该需求已取消";
  }
  if (lifecycle === "matching") {
    return "平台客服正在匹配中";
  }
  return null;
}
