"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileTopBarProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  className?: string;
  rightSlot?: React.ReactNode;
}

export function MobileTopBar({
  title,
  subtitle,
  backHref,
  onBack,
  className,
  rightSlot,
}: MobileTopBarProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backHref) {
      router.push(backHref);
      return;
    }
    router.back();
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex shrink-0 items-center gap-2 border-b bg-white/95 backdrop-blur-md px-3 py-2.5 safe-area-pt md:hidden",
        className
      )}
    >
      <button
        type="button"
        onClick={handleBack}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full active:bg-gray-100"
        aria-label="返回"
      >
        <ChevronLeft className="h-6 w-6 text-boss-dark" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-boss-dark">{title}</p>
        {subtitle && (
          <p className="truncate text-xs text-gray-400">{subtitle}</p>
        )}
      </div>
      {rightSlot}
    </header>
  );
}

/** 桌面端返回链接（可选） */
export function MobileBackLink({ href, label = "返回" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-1 text-sm text-[#00BE6E] hover:underline md:hidden"
    >
      <ChevronLeft className="h-4 w-4" />
      {label}
    </Link>
  );
}
