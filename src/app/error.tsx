"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NetworkFallback } from "@/components/common/network-fallback";
import { ChunkRecoveryFallback } from "@/components/common/chunk-recovery-fallback";
import {
  isChunkLoadError,
  tryChunkAutoReload,
} from "@/lib/chunk/chunk-recovery";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [recovering, setRecovering] = useState(false);
  const msg = error?.message ?? "";
  const chunkError = isChunkLoadError(msg);

  useEffect(() => {
    console.error(error);
    if (!chunkError) return;

    setRecovering(true);
    const timer = window.setTimeout(() => {
      if (!tryChunkAutoReload(msg)) {
        setRecovering(false);
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [error, msg, chunkError]);

  if (chunkError && recovering) {
    return <ChunkRecoveryFallback />;
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <NetworkFallback
        title={chunkError ? "页面资源已更新" : "页面加载出错"}
        description={
          chunkError
            ? "自动恢复失败，请手动刷新或返回首页"
            : "可能是网络波动或资源加载失败，请重试"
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
