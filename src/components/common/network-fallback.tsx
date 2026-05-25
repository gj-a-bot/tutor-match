"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NetworkFallbackProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  compact?: boolean;
}

/** 接口失败时的占位 UI，保留页面框架不白屏 */
export function NetworkFallback({
  title = "网络异常，请重试",
  description = "请检查网络连接，或稍后再试",
  onRetry,
  retrying = false,
  className,
  compact = false,
}: NetworkFallbackProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white text-center",
        compact ? "px-4 py-8" : "px-6 py-12",
        className
      )}
    >
      <WifiOff className={cn("text-gray-300", compact ? "h-8 w-8" : "h-10 w-10")} />
      <p className={cn("mt-3 font-semibold text-boss-dark", compact && "text-sm")}>
        {title}
      </p>
      <p className="mt-1 max-w-xs text-xs text-gray-500 sm:text-sm">{description}</p>
      {onRetry && (
        <Button
          type="button"
          variant="boss"
          size="sm"
          className="mt-4 gap-1.5"
          disabled={retrying}
          onClick={onRetry}
        >
          <RefreshCw className={cn("h-4 w-4", retrying && "animate-spin")} />
          {retrying ? "重试中…" : "重试"}
        </Button>
      )}
    </div>
  );
}
