"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { UserProvider, useUserContext } from "@/contexts/user-context";
import { UnreadMessagesProvider } from "@/contexts/unread-messages-context";

function isAuthPath(pathname: string | null) {
  return pathname?.startsWith("/auth/") ?? false;
}

/** 已登录后再挂载未读（首屏只拉一次 REST，realtime 仅在消息页） */
function UnreadMessagesGate({ children }: { children: ReactNode }) {
  const { user, authLoading } = useUserContext();

  if (authLoading || !user) {
    return <>{children}</>;
  }

  return <UnreadMessagesProvider>{children}</UnreadMessagesProvider>;
}

/**
 * 认证页零 Provider：登录/注册秒开。
 * 业务页固定 UserProvider 树，避免路由切换反复挂载。
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const authPage = isAuthPath(pathname);

  if (authPage) {
    return <>{children}</>;
  }

  return (
    <UserProvider>
      <UnreadMessagesGate>{children}</UnreadMessagesGate>
    </UserProvider>
  );
}
