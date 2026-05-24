import { cn } from "@/lib/utils";
import {
  getResumeReviewDisplayKey,
  RESUME_REVIEW_UI,
} from "@/lib/tutor/resume-review-status";
import type { TutorProfile } from "@/types/database";
import { Box } from "@/components/ui/box";

export function TutorResumeReviewBadge({
  profile,
  className,
}: {
  profile: Partial<TutorProfile> | null | undefined;
  className?: string;
}) {
  const key = getResumeReviewDisplayKey(profile);
  const ui = RESUME_REVIEW_UI[key];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        ui.badgeClass,
        className
      )}
    >
      {ui.label}
    </span>
  );
}

export function TutorResumeReviewBanner({
  profile,
  className,
}: {
  profile: Partial<TutorProfile> | null | undefined;
  className?: string;
}) {
  const key = getResumeReviewDisplayKey(profile);
  const ui = RESUME_REVIEW_UI[key];

  return (
    <Box
      className={cn(
        "rounded-xl border p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between",
        ui.bannerClass,
        className
      )}
      role="status"
      aria-label={`简历审核状态：${ui.label}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-boss-dark">审核状态</span>
        <TutorResumeReviewBadge profile={profile} />
      </div>
      <p className="text-sm text-gray-700 sm:max-w-[70%] sm:text-right">{ui.hint}</p>
    </Box>
  );
}
