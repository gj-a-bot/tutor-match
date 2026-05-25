"use client";

import { useEffect } from "react";
import {
  clearBuildReloadCount,
  tryBuildVersionReload,
} from "@/lib/chunk/chunk-recovery";

/**
 * 微信 WebView / 强缓存：检测到新版本 buildId 时自动刷新一次。
 */
export function BuildVersionGuard() {
  useEffect(() => {
    tryBuildVersionReload();

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        tryBuildVersionReload();
      }
    };

    const clear = () => clearBuildReloadCount();
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("load", clear);

    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("load", clear);
    };
  }, []);

  return null;
}
