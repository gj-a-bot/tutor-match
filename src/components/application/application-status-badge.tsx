"use client";

import { cn } from "@/lib/utils";
import {
  TUTOR_APPLICATION_TONE_CLASS,
  type TutorApplicationTone,
} from "@/lib/platform/application-status";

interface ApplicationStatusBadgeProps {
  label: string;
  tone?: TutorApplicationTone | string;
  className?: string;
  size?: "sm" | "md";
}

export function ApplicationStatusBadge({
  label,
  tone = "waiting",
  className,
  size = "md",
}: ApplicationStatusBadgeProps) {
  const toneKey = (tone in TUTOR_APPLICATION_TONE_CLASS
    ? tone
    : "waiting") as TutorApplicationTone;

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-lg border font-semibold",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
        TUTOR_APPLICATION_TONE_CLASS[toneKey],
        className
      )}
    >
      {label}
    </span>
  );
}
