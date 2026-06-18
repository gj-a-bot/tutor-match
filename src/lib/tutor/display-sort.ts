import type { TutorProfile } from "@/types/database";
import { getTutorResumeCharCount } from "@/lib/tutor/resume";

/** 优先用库内缓存字段，否则现场计算简介+经验字数 */
export function getTutorDisplayResumeChars(
  profile: Partial<TutorProfile> | null | undefined
): number {
  if (!profile) return 0;
  if (typeof profile.resume_char_count === "number") {
    return profile.resume_char_count;
  }
  return getTutorResumeCharCount(profile);
}

/** 首页：浏览量相同则简历更详尽的靠前 */
export function sortHomeTutors(tutors: TutorProfile[]): TutorProfile[] {
  return [...tutors].sort((a, b) => {
    const viewDiff = (b.view_count ?? 0) - (a.view_count ?? 0);
    if (viewDiff !== 0) return viewDiff;
    return getTutorDisplayResumeChars(b) - getTutorDisplayResumeChars(a);
  });
}

/** 找学长列表：评分相同则简历更详尽的靠前，再按入驻时间 */
export function sortBrowseTutors(tutors: TutorProfile[]): TutorProfile[] {
  return [...tutors].sort((a, b) => {
    const ratingDiff = (b.avg_rating ?? 0) - (a.avg_rating ?? 0);
    if (ratingDiff !== 0) return ratingDiff;
    const resumeDiff =
      getTutorDisplayResumeChars(b) - getTutorDisplayResumeChars(a);
    if (resumeDiff !== 0) return resumeDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}
