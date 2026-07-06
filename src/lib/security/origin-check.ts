import { getAppOrigin } from "@/lib/auth/app-origin";

const LOCAL_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://localhost:3000",
  "https://127.0.0.1:3000",
]);

function hostFromOrigin(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

function addOriginVariants(set: Set<string>, origin: string) {
  const normalized = origin.replace(/\/$/, "");
  if (!normalized) return;
  set.add(normalized);

  try {
    const url = new URL(normalized);
    const { hostname, host, protocol } = url;
    set.add(`${protocol}//${host}`);

    if (hostname.startsWith("www.")) {
      const bare = hostname.slice(4);
      set.add(`${protocol}//${bare}${url.port ? `:${url.port}` : ""}`);
    } else if (!LOCAL_HOSTS.has(hostname)) {
      set.add(`${protocol}//www.${host}`);
    }
  } catch {
    // ignore malformed
  }
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function addHostOrigins(set: Set<string>, host: string, forwardedProto?: string | null) {
  const trimmed = host.trim();
  if (!trimmed) return;

  const isLocal = LOCAL_HOSTS.has(trimmed.split(":")[0] ?? trimmed);
  const schemes =
    process.env.NODE_ENV === "production" && !isLocal
      ? [forwardedProto || "https"]
      : ["http", "https"];

  for (const scheme of schemes) {
    set.add(`${scheme}://${trimmed}`);
  }
}

function buildAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>(LOCAL_ORIGINS);

  addOriginVariants(allowed, getAppOrigin());

  const host = request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host) {
    addHostOrigins(allowed, host, forwardedProto);
  }

  return allowed;
}

function originMatchesAllowed(candidate: string, allowed: Set<string>): boolean {
  try {
    const o = new URL(candidate).origin;
    if (allowed.has(o)) return true;

    // 配置域名与当前访问 Host 一致（如 NEXT_PUBLIC_APP_URL 未更新但 Host 正确）
    const candidateHost = hostFromOrigin(o);
    if (!candidateHost) return false;

    for (const entry of allowed) {
      const entryHost = hostFromOrigin(entry);
      if (entryHost && entryHost === candidateHost) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** 校验请求是否来自本站（防 CSRF / 跨站写 session） */
export function isSameOriginRequest(request: Request): boolean {
  const allowed = buildAllowedOrigins(request);

  const origin = request.headers.get("origin")?.trim();
  if (origin) {
    return originMatchesAllowed(origin, allowed);
  }

  const referer = request.headers.get("referer")?.trim();
  if (referer) {
    return originMatchesAllowed(referer, allowed);
  }

  // 无 Origin/Referer：开发环境放行；生产环境仅当 Host 与配置站点一致
  if (process.env.NODE_ENV !== "production") {
    return true;
  }

  const host = request.headers.get("host")?.trim();
  const appHost = hostFromOrigin(getAppOrigin());
  if (host && appHost && (host === appHost || host.replace(/^www\./, "") === appHost.replace(/^www\./, ""))) {
    return true;
  }

  return false;
}

export const ORIGIN_REJECTED_MESSAGE = "非法请求来源，请通过本站地址访问并刷新后重试";
