import type { ApplicationStatus } from "@/types/platform";

export type TutorApplicationTone = "waiting" | "pending" | "accepted" | "rejected";

export interface TutorApplicationDisplay {
  label: string;
  tone: TutorApplicationTone;
}

/** 学生端看到的投递状态文案 */
export function getTutorApplicationDisplay(
  status: ApplicationStatus | string,
  parentViewedAt?: string | null
): TutorApplicationDisplay {
  if (status === "accepted") {
    return { label: "家长已接受", tone: "accepted" };
  }
  if (status === "rejected") {
    return { label: "家长已拒绝", tone: "rejected" };
  }
  if (status === "withdrawn") {
    return { label: "已撤回", tone: "rejected" };
  }
  if (!parentViewedAt) {
    return { label: "待查看", tone: "waiting" };
  }
  return { label: "待家长确认", tone: "pending" };
}

export const TUTOR_APPLICATION_TONE_CLASS: Record<TutorApplicationTone, string> = {
  waiting: "bg-amber-50 text-amber-700 border-amber-200",
  pending: "bg-sky-50 text-sky-700 border-sky-200",
  accepted: "bg-[#E8FFF3] text-[#009A59] border-[#B8E6D0]",
  rejected: "bg-gray-100 text-gray-500 border-gray-200",
};
