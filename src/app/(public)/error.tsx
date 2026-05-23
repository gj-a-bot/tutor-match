"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NetworkFallback } from "@/components/common/network-fallback";
import { isChunkLoadError } from "@/lib/api/request";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    const msg = error?.message ?? "";
    if (isChunkLoadError(msg) && !sessionStorage.getItem("tutor-match-chunk-reload")) {
      sessionStorage.setItem("tutor-match-chunk-reload", "1");
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="page-container min-h-[50vh] py-8">
      <NetworkFallback
        title="页面加载出错"
        description="可能是网络波动或登录状态失效，请重试或返回首页"
        onRetry={() => reset()}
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
