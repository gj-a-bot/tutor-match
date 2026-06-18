"use client";

import { useEffect, type ReactNode } from "react";
import { UserProvider } from "@/contexts/user-context";
import {
  ToastProvider,
  bindGlobalToastError,
  bindGlobalToastInfo,
  useToast,
} from "@/contexts/toast-context";
import { GlobalChunkRecovery } from "@/components/system/global-chunk-recovery";
import { BuildVersionGuard } from "@/components/common/build-version-guard";
import { AnnouncementProvider } from "@/components/announcements/announcement-provider";

function ToastGlobalBinder() {
  const { error, info } = useToast();
  useEffect(() => {
    bindGlobalToastError(error);
    bindGlobalToastInfo(info);
  }, [error, info]);
  return null;
}

/**
 * 根级壳层：仅保留登录态 + Toast + 全局恢复。
 * 未读 Realtime、聊天等重模块放在各路由 layout，避免根 layout chunk 过大。
 */
export function ProviderShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ToastGlobalBinder />
      <GlobalChunkRecovery />
      <BuildVersionGuard />
      <UserProvider>
        {children}
        <AnnouncementProvider />
      </UserProvider>
    </ToastProvider>
  );
}
