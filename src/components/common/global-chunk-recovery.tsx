"use client";

import { useEffect } from "react";
import { isChunkLoadError } from "@/lib/api/request";

const STORAGE_KEY = "tutor-match-chunk-reload";
const MAX_RELOADS = 2;

function tryReload(msg: string) {
  if (!isChunkLoadError(msg)) return;
  const count = Number(sessionStorage.getItem(STORAGE_KEY) || "0");
  if (count >= MAX_RELOADS) return;
  sessionStorage.setItem(STORAGE_KEY, String(count + 1));
  window.location.reload();
}

/** 捕获 ChunkLoadError / 动态 import 失败，自动刷新（开发热更新 & 生产弱网） */
export function GlobalChunkRecovery() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      tryReload(event.message ?? "");
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const msg =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason ?? "");
      tryReload(msg);
    };

    const clear = () => sessionStorage.removeItem(STORAGE_KEY);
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
