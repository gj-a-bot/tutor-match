"use client";

import { useEffect } from "react";
import {
  clearChunkReloadCount,
  tryChunkAutoReload,
} from "@/lib/chunk/chunk-recovery";

function extractErrorMessage(reason: unknown): string {
  if (reason instanceof Error) return reason.message;
  if (typeof reason === "string") return reason;
  return String(reason ?? "");
}

/**
 * 全局监听 ChunkLoadError / 动态 import / CSS chunk 失败，自动 reload（最多 2 次）。
 */
export function GlobalChunkRecovery() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      tryChunkAutoReload(event.message ?? "");
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      tryChunkAutoReload(extractErrorMessage(event.reason));
    };

    const clear = () => clearChunkReloadCount();
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("load", clear);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("load", clear);
    };
  }, []);

  return null;
}
