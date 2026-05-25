"use client";

import { Loader2 } from "lucide-react";

/** Chunk 失效恢复中全屏提示 */
export function ChunkRecoveryFallback() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-[#00BE6E]" aria-hidden />
      <p className="text-base font-medium text-boss-dark">页面已更新，正在恢复…</p>
      <p className="text-sm text-gray-500">请稍候，即将自动刷新</p>
    </div>
  );
}
