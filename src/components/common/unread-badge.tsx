"use client";

import { cn } from "@/lib/utils";

interface UnreadBadgeProps {
  count?: number;
  className?: string;
  dotOnly?: boolean;
}

export function UnreadBadge({ count = 0, className, dotOnly }: UnreadBadgeProps) {
  if (count <= 0) return null;

  if (dotOnly || count > 99) {
    return (
      <span
        className={cn(
          "absolute top-0 right-0 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white",
          className
        )}
        aria-label={`${count} 条未读消息`}
      />
    );
  }

  return (
    <span
      className={cn(
        "absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white ring-2 ring-white",
        className
      )}
      aria-label={`${count} 条未读消息`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
