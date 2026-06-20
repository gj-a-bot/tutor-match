import type { TutorProfile } from "@/types/database";
import { formatTutorHourlyRate } from "@/lib/tutor/hourly-rate-display";

/** 投递时自动生成的简历摘要 */
export function buildAutoCoverMessage(tutor: Pick<
  TutorProfile,
  "name" | "school" | "subjects" | "hourly_rate" | "bio" | "experience" | "available_times"
>): string {
  const subjects = (tutor.subjects || []).slice(0, 5).join("、") || "多科目";
  const lines = [
    `【简历投递】${tutor.name}`,
    `${tutor.school} · ${subjects} · ${formatTutorHourlyRate(tutor.hourly_rate)}`,
  ];
  if (tutor.available_times) lines.push(`可配合时间：${tutor.available_times}`);
  if (tutor.bio) lines.push(`简介：${tutor.bio.slice(0, 120)}`);
  else if (tutor.experience) lines.push(`经验：${tutor.experience.slice(0, 120)}`);
  return lines.join("\n");
}
