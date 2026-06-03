/** Chunk / 动态 import 失败检测与自动恢复（生产 + 开发 + 微信 WebView） */

export const CHUNK_RELOAD_STORAGE_KEY = "chunk_reload_count";
/** @deprecated 旧版 key，读取后迁移 */
const LEGACY_CHUNK_RELOAD_KEY = "tutor-match-chunk-reload";

export const BUILD_ID_STORAGE_KEY = "tutor-match-app-build-id";
export const BUILD_RELOAD_STORAGE_KEY = "tutor-match-build-reload";

/** 单次会话最多自动刷新 1 次，防止无限循环 */
export const MAX_CHUNK_AUTO_RELOADS = 1;
export const MAX_BUILD_AUTO_RELOADS = 2;

export const CHUNK_RELOAD_TOAST = "页面已更新，正在刷新…";

const RELOAD_SCHEDULED_KEY = "chunk_reload_scheduled";

export function isChunkLoadError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("chunkloaderror") ||
    m.includes("loading chunk") ||
    m.includes("loading chunk failed") ||
    m.includes("failed to fetch dynamically imported module") ||
    m.includes("dynamic import failed") ||
    m.includes("loading css chunk") ||
    m.includes("importing a module script failed") ||
    m.includes("error loading dynamically imported module") ||
    // 旧 chunk 404 返回 HTML，浏览器解析为 JS 时报此错
    m.includes("invalid or unexpected token") ||
    m.includes("unexpected token '<'") ||
    m.includes("unexpected token '<!'")
  );
}

export function isChunkLoadErrorReason(reason: unknown): boolean {
  if (reason instanceof Error) {
    if (reason.name === "ChunkLoadError") return true;
    return isChunkLoadError(reason.message);
  }
  return isChunkLoadError(typeof reason === "string" ? reason : String(reason ?? ""));
}

export function getChunkReloadCount(): number {
  if (typeof sessionStorage === "undefined") return 0;
  const current = sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
  if (current != null) return Number(current) || 0;
  const legacy = sessionStorage.getItem(LEGACY_CHUNK_RELOAD_KEY);
  if (legacy != null) {
    sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, legacy);
    sessionStorage.removeItem(LEGACY_CHUNK_RELOAD_KEY);
    return Number(legacy) || 0;
  }
  return 0;
}

export function clearChunkReloadCount(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(CHUNK_RELOAD_STORAGE_KEY);
  sessionStorage.removeItem(LEGACY_CHUNK_RELOAD_KEY);
  sessionStorage.removeItem(RELOAD_SCHEDULED_KEY);
}

function getReloadDelayMs(): number {
  return process.env.NODE_ENV === "production" ? 900 : 400;
}

export type ChunkReloadOptions = {
  /** 刷新前回调（toast 等） */
  onBeforeReload?: () => void;
};

/**
 * 自动刷新页面恢复 chunk；返回是否已安排 reload。
 * 使用 sessionStorage chunk_reload_count 限制次数。
 */
export function tryChunkAutoReload(
  message: string,
  options?: ChunkReloadOptions
): boolean {
  if (typeof window === "undefined") return false;
  if (!isChunkLoadError(message)) return false;

  if (sessionStorage.getItem(RELOAD_SCHEDULED_KEY) === "1") {
    return true;
  }

  const count = getChunkReloadCount();
  if (count >= MAX_CHUNK_AUTO_RELOADS) return false;

  sessionStorage.setItem(RELOAD_SCHEDULED_KEY, "1");
  sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(count + 1));

  options?.onBeforeReload?.();

  const delay = getReloadDelayMs();
  window.setTimeout(() => {
    window.location.reload();
  }, delay);

  return true;
}

export function tryChunkAutoReloadFromReason(
  reason: unknown,
  options?: ChunkReloadOptions
): boolean {
  if (!isChunkLoadErrorReason(reason)) return false;
  const message =
    reason instanceof Error
      ? reason.message
      : typeof reason === "string"
        ? reason
        : String(reason ?? "");
  return tryChunkAutoReload(message, options);
}

export function getAppBuildId(): string {
  return process.env.NEXT_PUBLIC_APP_BUILD_ID?.trim() || "dev";
}

export function getBuildReloadCount(): number {
  if (typeof sessionStorage === "undefined") return 0;
  return Number(sessionStorage.getItem(BUILD_RELOAD_STORAGE_KEY) || "0");
}

export function clearBuildReloadCount(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(BUILD_RELOAD_STORAGE_KEY);
}

/** 部署新版本后 buildId 变化 → 刷新（微信 WebView 缓存旧 JS） */
export function tryBuildVersionReload(): boolean {
  if (typeof window === "undefined") return false;

  const current = getAppBuildId();
  if (!current || current === "dev") return false;

  const stored = localStorage.getItem(BUILD_ID_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(BUILD_ID_STORAGE_KEY, current);
    return false;
  }

  if (stored === current) return false;

  const count = getBuildReloadCount();
  if (count >= MAX_BUILD_AUTO_RELOADS) {
    localStorage.setItem(BUILD_ID_STORAGE_KEY, current);
    return false;
  }

  sessionStorage.setItem(BUILD_RELOAD_STORAGE_KEY, String(count + 1));
  localStorage.setItem(BUILD_ID_STORAGE_KEY, current);
  window.location.reload();
  return true;
}

export function isWeChatBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /micromessenger/i.test(navigator.userAgent);
}
