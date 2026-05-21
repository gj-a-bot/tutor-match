"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    const msg = error?.message ?? "";
    const isChunk =
      msg.includes("ChunkLoadError") ||
      msg.includes("Loading chunk") ||
      msg.includes("Failed to fetch dynamically imported module");
    if (
      isChunk &&
      process.env.NODE_ENV === "development" &&
      !sessionStorage.getItem("tutor-match-chunk-reload")
    ) {
      sessionStorage.setItem("tutor-match-chunk-reload", "1");
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <h1 className="text-xl font-bold text-boss-dark">页面加载出错</h1>
      <p className="mt-3 text-sm text-gray-500">
        可能是网络或登录状态异常。您可以重试，或前往登录页。
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="boss" onClick={() => reset()}>
          重试
        </Button>
        <Link href="/auth/login">
          <Button variant="outline">去登录</Button>
        </Link>
      </div>
    </div>
  );
}
