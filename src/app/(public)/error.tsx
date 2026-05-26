"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NetworkFallback } from "@/components/common/network-fallback";
import { ChunkRecoveryFallback } from "@/components/common/chunk-recovery-fallback";
import {
  isChunkLoadError,
  tryChunkAutoReloadFromReason,
  CHUNK_RELOAD_TOAST,
} from "@/lib/chunk/chunk-recovery";
import { toastChunkRecoveryGlobal } from "@/lib/chunk/chunk-recovery-notify";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [recovering, setRecovering] = useState(false);
  const msg = error?.message ?? "";
  const chunkError = isChunkLoadError(msg) || error?.name === "ChunkLoadError";

  useEffect(() => {
    if (!chunkError) {
      console.error(error);
      return;
    }

    setRecovering(true);
    const scheduled = tryChunkAutoReloadFromReason(error, {
      onBeforeReload: () => toastChunkRecoveryGlobal(CHUNK_RELOAD_TOAST),
    });

    if (!scheduled) {
      setRecovering(false);
      console.error(error);
    }
  }, [error, chunkError]);

  if (chunkError && recovering) {
    return (
      <div className="page-container min-h-[50vh] py-8">
        <ChunkRecoveryFallback />
      </div>
    );
  }

  return (
    <div className="page-container min-h-[50vh] py-8">
      <NetworkFallback
        title={chunkError ? "页面资源已更新" : "页面加载出错"}
        description={
          chunkError
            ? "自动恢复失败，请手动刷新或返回首页"
            : "可能是网络波动或登录状态失效，请重试或返回首页"
        }
        onRetry={() => (chunkError ? window.location.reload() : reset())}
      />
      <div className="mt-4 flex justify-center gap-3">
        <Link href="/">
          <Button variant="outline">返回首页</Button>
        </Link>
        <Link href="/auth/login">
          <Button variant="ghost">去登录</Button>
        </Link>
      </div>
    </div>
  );
}
