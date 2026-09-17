"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export type ParentFindMode = "tutors" | "institutions";

/** 家长：找大学生 / 找机构 切换 */
export function ParentFindModeSwitch({
  mode,
  tutorsHref = "/tutors",
  institutionsHref = "/institutions",
  className,
}: {
  mode: ParentFindMode;
  tutorsHref?: string;
  institutionsHref?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 grid grid-cols-2 gap-1 rounded-2xl border bg-white p-1 shadow-card",
        className
      )}
      role="tablist"
      aria-label="选择找大学生或找机构"
    >
      <Link
        href={tutorsHref}
        role="tab"
        aria-selected={mode === "tutors"}
        className={cn(
          "flex min-h-[44px] items-center justify-center rounded-xl text-sm font-semibold transition-colors",
          mode === "tutors"
            ? "bg-[#00BE6E] text-white"
            : "text-gray-600 hover:bg-gray-50"
        )}
      >
        找大学生
      </Link>
      <Link
        href={institutionsHref}
        role="tab"
        aria-selected={mode === "institutions"}
        className={cn(
          "flex min-h-[44px] items-center justify-center rounded-xl text-sm font-semibold transition-colors",
          mode === "institutions"
            ? "bg-[#1a56db] text-white"
            : "text-gray-600 hover:bg-gray-50"
        )}
      >
        找机构
      </Link>
    </div>
  );
}
