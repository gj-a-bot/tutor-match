"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface HomeEntryCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
  disabled?: boolean;
  locked?: boolean;
  highlight?: boolean;
  badge?: string;
  onDisabledClick?: () => void;
}

export function HomeEntryCard({
  icon: Icon,
  title,
  description,
  href,
  disabled = false,
  locked = false,
  highlight = false,
  badge,
  onDisabledClick,
}: HomeEntryCardProps) {
  const content = (
    <>
      <div
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors",
          disabled
            ? "bg-gray-100 text-gray-400"
            : highlight
              ? "bg-[#00BE6E] text-white shadow-sm"
              : "bg-[#E8FFF3] text-[#00A35C]"
        )}
      >
        {locked ? <Lock className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-center gap-1.5">
          <p
            className={cn(
              "text-sm font-semibold sm:text-base",
              disabled ? "text-gray-400" : "text-boss-dark"
            )}
          >
            {title}
          </p>
          {badge && (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
              {badge}
            </span>
          )}
        </div>
        <p className={cn("mt-0.5 text-xs leading-snug", disabled ? "text-gray-400" : "text-gray-500")}>
          {description}
        </p>
      </div>
    </>
  );

  const className = cn(
    "flex w-full items-center gap-3 rounded-xl border p-3.5 transition-all sm:p-4",
    disabled
      ? "cursor-not-allowed border-gray-100 bg-gray-50/80 opacity-90"
      : highlight
        ? "border-[#00BE6E]/35 bg-gradient-to-br from-[#E8FFF3] to-white shadow-card hover:border-[#00BE6E]/60 hover:shadow-card-hover active:scale-[0.99]"
        : "border-gray-100 bg-white shadow-sm hover:border-[#00BE6E]/30 hover:shadow-card active:scale-[0.99]"
  );

  if (disabled || !href) {
    return (
      <button
        type="button"
        className={className}
        onClick={onDisabledClick}
        title={locked ? "开通 VIP 会员后可使用" : undefined}
      >
        {content}
      </button>
    );
  }

  return (
    <Link href={href} className={className}>
      {content}
    </Link>
  );
}
