/** Chunk / 动态 import 失败检测与自动恢复（生产 + 微信 WebView） */

export const CHUNK_RELOAD_STORAGE_KEY = "tutor-match-chunk-reload";
export const BUILD_ID_STORAGE_KEY = "tutor-match-app-build-id";
export const BUILD_RELOAD_STORAGE_KEY = "tutor-match-build-reload";

export const MAX_CHUNK_AUTO_RELOADS = 2;
export const MAX_BUILD_AUTO_RELOADS = 2;

export function isChunkLoadError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("chunkloaderror") ||
    m.includes("loading chunk") ||
    m.includes("failed to fetch dynamically imported module") ||
    m.includes("loading css chunk") ||
    m.includes("importing a module script failed") ||
    m.includes("error loading dynamically imported module")
  );
}

export function getChunkReloadCount(): number {
  if (typeof sessionStorage === "undefined") return 0;
  return Number(sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY) || "0");
}

export function clearChunkReloadCount(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(CHUNK_RELOAD_STORAGE_KEY);
}

/** 自动刷新页面恢复 chunk；返回是否已触发 reload */
export function tryChunkAutoReload(message: string): boolean {
  if (typeof window === "undefined") return false;
  if (!isChunkLoadError(message)) return false;

  const count = getChunkReloadCount();
  if (count >= MAX_CHUNK_AUTO_RELOADS) return false;

  sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(count + 1));
  window.location.reload();
  return true;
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
