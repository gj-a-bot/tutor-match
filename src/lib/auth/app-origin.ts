const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function normalizeLocalOrigin(origin: string) {
  try {
    const url = new URL(origin);
    if (LOCAL_HOSTS.has(url.hostname) && url.protocol === "https:") {
      url.protocol = "http:";
      return url.origin;
    }
    return url.origin;
  } catch {
    return "http://localhost:3000";
  }
}

/** 站点根 URL；本地开发强制 http，避免 https://localhost 导致浏览器报错 */
/** 服务端/API 使用的站点根 URL（无 window 时读环境变量） */
export function getAppOrigin() {
  const fallback = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return normalizeLocalOrigin(fallback);
}

export function getSiteOrigin() {
  const fallback = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  if (typeof window !== "undefined") {
    const { hostname, port, protocol } = window.location;
    if (LOCAL_HOSTS.has(hostname)) {
      const p = port || "3000";
      return `http://${hostname}:${p}`;
    }
    if (protocol === "http:" || protocol === "https:") {
      return window.location.origin;
    }
  }

  return normalizeLocalOrigin(fallback);
}

export function isLocalhost(hostname: string) {
  return LOCAL_HOSTS.has(hostname);
}
