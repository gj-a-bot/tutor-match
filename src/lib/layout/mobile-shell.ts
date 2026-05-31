/** 全屏沉浸页：无顶栏 Navbar、无底部 Tab（聊天类页面） */
export function isImmersivePath(pathname: string | null) {
  if (!pathname) return false;
  return (
    pathname.startsWith("/messages") ||
    pathname.startsWith("/admin/support") ||
    pathname.startsWith("/ai/chat")
  );
}

export function isAuthPath(pathname: string | null) {
  return pathname?.startsWith("/auth/") ?? false;
}

export function showMobileTabBar(pathname: string | null) {
  if (!pathname) return false;
  if (isAuthPath(pathname) || isImmersivePath(pathname)) return false;
  return true;
}
