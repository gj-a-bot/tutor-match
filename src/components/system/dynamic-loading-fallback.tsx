"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DynamicLoadingFallbackProps {
  label?: string;
  className?: string;
  fullScreen?: boolean;
}

/** dynamic() 统一 loading，避免懒加载白屏 */
export function DynamicLoadingFallback({
  label = "加载中…",
  className,
  fullScreen = false,
}: DynamicLoadingFallbackProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 bg-background text-gray-500",
        fullScreen ? "min-h-dvh w-full" : "min-h-[40vh] w-full py-12",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#00BE6E]" aria-hidden />
      <p className="text-sm">{label}</p>
    </div>
  );
}
