import type { ContentStatus, TeachingMode, TutorProfile } from "@/types/database";
import { isTutorResumeComplete } from "@/lib/tutor/resume";

export type ResumeReviewDisplayKey =
  | "draft"
  | "incomplete"
  | ContentStatus;

export type TutorResumeFormPayload = {
  name: string;
  school: string;
  major: string;
  grade: string;
  gender: string;
  subjects: string[];
  experience: string;
  bio: string;
  hourly_rate: number;
  available_times: string;
  regions: string[];
  teaching_mode: TeachingMode;
  tags: string[];
};

export const RESUME_REVIEW_UI: Record<
  ResumeReviewDisplayKey,
  { label: string; hint: string; badgeClass: string; bannerClass: string }
> = {
  draft: {
    label: "未提交",
    hint: "填写完整简历后，点击下方「提交审核」。",
    badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
    bannerClass: "border-gray-200 bg-gray-50",
  },
  incomplete: {
    label: "待完善",
    hint: "请先补全必填项，再提交审核。",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    bannerClass: "border-amber-200 bg-amber-50",
  },
  pending: {
    label: "审核中",
    hint: "平台正在审核您的简历，通过后即可向家长需求投递。",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    bannerClass: "border-blue-200 bg-blue-50",
  },
  approved: {
    label: "已通过",
    hint: "简历已通过审核，可向家长需求投递。修改内容并重新提交后，将重新进入审核，通过前暂不可投递。",
    badgeClass: "bg-[#E8FFF3] text-[#00A35C] border-[#00BE6E]/30",
    bannerClass: "border-[#00BE6E]/30 bg-[#E8FFF3]/50",
  },
  rejected: {
    label: "未通过",
    hint: "简历未通过审核，请修改后重新提交。",
    badgeClass: "bg-red-50 text-red-800 border-red-200",
    bannerClass: "border-red-200 bg-red-50",
  },
  banned: {
    label: "已限制",
    hint: "简历已被限制展示，如有疑问请联系平台客服。",
    badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
    bannerClass: "border-gray-200 bg-gray-50",
  },
};

export function getResumeReviewDisplayKey(
  profile: Partial<TutorProfile> | null | undefined
): ResumeReviewDisplayKey {
  if (!profile) return "draft";
  if (!isTutorResumeComplete(profile)) return "incomplete";
  return profile.status ?? "pending";
}

function normalizeStr(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((v, i) => v === sortedB[i]);
}

/** 简历正文是否有改动（有改动时重新提交应进入审核） */
export function hasTutorResumeContentChanges(
  existing: TutorProfile,
  form: TutorResumeFormPayload
): boolean {
  if (normalizeStr(existing.name) !== normalizeStr(form.name)) return true;
  if (normalizeStr(existing.school) !== normalizeStr(form.school)) return true;
  if (normalizeStr(existing.major) !== normalizeStr(form.major)) return true;
  if (normalizeStr(existing.grade) !== normalizeStr(form.grade)) return true;
  if (normalizeStr(existing.gender) !== normalizeStr(form.gender)) return true;
  if (!arraysEqual(existing.subjects ?? [], form.subjects)) return true;
  if (normalizeStr(existing.experience) !== normalizeStr(form.experience)) return true;
  if (normalizeStr(existing.bio) !== normalizeStr(form.bio)) return true;
  if (existing.hourly_rate !== form.hourly_rate) return true;
  if (normalizeStr(existing.available_times) !== normalizeStr(form.available_times))
    return true;
  if (!arraysEqual(existing.regions ?? [], form.regions)) return true;
  if (existing.teaching_mode !== form.teaching_mode) return true;
  if (!arraysEqual(existing.tags ?? [], form.tags)) return true;
  return false;
}
