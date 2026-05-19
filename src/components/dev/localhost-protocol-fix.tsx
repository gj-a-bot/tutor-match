"use client";

import { useEffect } from "react";
import { isLocalhost } from "@/lib/auth/app-origin";

/**
 * 开发时若误用 https://localhost，Chrome 会显示 chrome-error 页并阻止 iframe 跳转。
 * 自动改回 http://
 */
export function LocalhostProtocolFix() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const { protocol, hostname, host, pathname, search, hash } = window.location;
    if (protocol === "https:" && isLocalhost(hostname)) {
      window.location.replace(`http://${host}${pathname}${search}${hash}`);
    }
  }, []);

  return null;
}
