"use client";

import { useEffect } from "react";
import { useToast } from "@/contexts/toast-context";
import {
  bindGlobalChunkRecovery,
  toastChunkRecoveryGlobal,
} from "@/lib/chunk/chunk-recovery-notify";
import {
  clearChunkReloadCount,
  isChunkLoadError,
  isChunkLoadErrorReason,
  tryChunkAutoReloadFromReason,
  CHUNK_RELOAD_TOAST,
} from "@/lib/chunk/chunk-recovery";

function handleChunkFailure(
  reason: unknown,
  notify: (message: string) => void
): void {
  tryChunkAutoReloadFromReason(reason, {
    onBeforeReload: () => notify(CHUNK_RELOAD_TOAST),
  });
}

/**
 * 全局监听 ChunkLoadError / dynamic import failed / Loading chunk failed，
 * toast 提示后自动 reload（每会话最多 1 次）。
 */
export function GlobalChunkRecovery() {
  const { info } = useToast();

  useEffect(() => {
    const notify = (message: string) => {
      info(message);
      toastChunkRecoveryGlobal(message);
    };

    bindGlobalChunkRecovery(notify);

    const onError = (event: ErrorEvent) => {
      const reason = event.error ?? event.message ?? "";
      const msg = event.message ?? "";
      if (
        !isChunkLoadErrorReason(reason) &&
        !isChunkLoadError(msg) &&
        !(event.error instanceof SyntaxError && isChunkLoadError(msg))
      ) {
        return;
      }
      handleChunkFailure(reason || msg, notify);
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      handleChunkFailure(event.reason, notify);
    };

    const clear = () => clearChunkReloadCount();
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("load", clear);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("load", clear);
      bindGlobalChunkRecovery(null);
    };
  }, [info]);

  return null;
}
