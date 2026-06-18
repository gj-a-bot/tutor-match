import type { TutorProfile } from "@/types/database";

/** 简历状态查询常用字段（Supabase 部分 select） */
export type TutorResumeStatusRow = Pick<
  TutorProfile,
  | "id"
  | "user_id"
  | "name"
  | "school"
  | "major"
  | "grade"
  | "subjects"
  | "hourly_rate"
  | "bio"
  | "experience"
  | "available_times"
  | "status"
  | "is_suspended"
>;

export const TUTOR_RESUME_STATUS_SELECT =
  "id,user_id,name,school,major,grade,subjects,hourly_rate,bio,experience,available_times,status,is_suspended" as const;

/** 简历必填项（填写完整后才可投递） */
export type ResumeField =
  | "name"
  | "school"
  | "subjects"
  | "hourly_rate"
  | "bio_or_experience"
  | "available_times";

export const RESUME_FIELD_LABELS: Record<ResumeField, string> = {
  name: "姓名",
  school: "学校",
  subjects: "擅长方向",
  hourly_rate: "时薪",
  bio_or_experience: "个人简介或教学经验",
  available_times: "可配合时间",
};

export function getResumeMissingFields(
  profile: Partial<TutorProfile> | null | undefined
): ResumeField[] {
  if (!profile) {
    return Object.keys(RESUME_FIELD_LABELS) as ResumeField[];
  }

  const missing: ResumeField[] = [];
  if (!profile.name?.trim()) missing.push("name");
  if (!profile.school?.trim()) missing.push("school");
  if (!profile.subjects?.length) missing.push("subjects");
  if (!profile.hourly_rate || profile.hourly_rate <= 0) missing.push("hourly_rate");
  const hasBio = !!profile.bio?.trim();
  const hasExp = !!profile.experience?.trim();
  if (!hasBio && !hasExp) missing.push("bio_or_experience");
  if (!profile.available_times?.trim()) missing.push("available_times");
  return missing;
}

export function isTutorResumeComplete(
  profile: Partial<TutorProfile> | null | undefined
): boolean {
  return getResumeMissingFields(profile).length === 0;
}

export type TutorApplyBlockReason =
  | "no_profile"
  | "incomplete"
  | "pending_review"
  | "rejected"
  | "suspended"
  | "withdrawn";

/** 不可投递原因；null 表示可以投递 */
export function getTutorApplyBlockReason(
  profile: Partial<TutorProfile> | null | undefined
): TutorApplyBlockReason | null {
  if (!profile) return "no_profile";
  if (profile.is_suspended) return "suspended";
  if (profile.admin_withdrawn_at) return "withdrawn";
  if (!isTutorResumeComplete(profile)) return "incomplete";
  if (profile.status === "pending") return "pending_review";
  if (profile.status === "rejected" || profile.status === "banned") {
    return "rejected";
  }
  if (profile.status !== "approved") return "pending_review";
  return null;
}

/** 是否可向家长需求投递（简历完整 + 管理员审核通过 + 未封禁） */
export function canTutorApply(profile: Partial<TutorProfile> | null | undefined): boolean {
  return getTutorApplyBlockReason(profile) === null;
}

export function getTutorApplyBlockMessage(
  reason: TutorApplyBlockReason | null
): string {
  switch (reason) {
    case "no_profile":
      return "请先填写并提交学习伙伴简历。";
    case "incomplete":
      return "请先完善简历必填项后再提交审核。";
    case "pending_review":
      return "简历正在审核中，通过后即可向家长需求投递。";
    case "rejected":
      return "简历未通过审核，请修改后重新提交。";
    case "suspended":
      return "账号处于限制期，暂不可投递。";
    case "withdrawn":
      return "您的资料已被平台下架，暂不可投递。如有疑问请联系客服。";
    default:
      return "";
  }
}

export function getResumeIncompleteMessage(
  profile: Partial<TutorProfile> | null | undefined
): string {
  const missing = getResumeMissingFields(profile);
  if (missing.length === 0) return "";
  const labels = missing.map((f) => RESUME_FIELD_LABELS[f]).join("、");
  return `请先完善简历：${labels}`;
}

/** 简历有效字数：简介 + 教学经验（去空白后计字符，符合中文「字数」习惯） */
export function getTutorResumeCharCount(
  profile: Partial<TutorProfile> | null | undefined
): number {
  if (!profile) return 0;
  const text = [profile.bio ?? "", profile.experience ?? ""].join("");
  return text.replace(/\s/g, "").length;
}

/** 匹配分相同时，简历更详尽的学长排在前面 */
export function compareByScoreThenResumeChars(
  scoreA: number,
  scoreB: number,
  profileA: Partial<TutorProfile> | null | undefined,
  profileB: Partial<TutorProfile> | null | undefined
): number {
  if (scoreB !== scoreA) return scoreB - scoreA;
  return (
    getTutorResumeCharCount(profileB) - getTutorResumeCharCount(profileA)
  );
}
