import { getAppOrigin } from "@/lib/auth/app-origin";

const LOCAL_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://localhost:3000",
  "https://127.0.0.1:3000",
]);

/** 校验请求是否来自本站（防 CSRF / 跨站写 session） */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin")?.trim();
  const referer = request.headers.get("referer")?.trim();

  const allowed = new Set<string>(LOCAL_ORIGINS);
  const appOrigin = getAppOrigin().replace(/\/$/, "");
  if (appOrigin) allowed.add(appOrigin);

  if (origin) {
    try {
      const o = new URL(origin).origin;
      return allowed.has(o);
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const r = new URL(referer).origin;
      return allowed.has(r);
    } catch {
      return false;
    }
  }

  // 无 Origin/Referer：部分同源导航或 curl；生产环境建议拒绝
  if (process.env.NODE_ENV === "production") {
    return false;
  }
  return true;
}
