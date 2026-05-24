"use client";

import { useEffect, type ReactNode } from "react";
import { UserProvider } from "@/contexts/user-context";
import {
  ToastProvider,
  bindGlobalToastError,
  useToast,
} from "@/contexts/toast-context";
import { GlobalChunkRecovery } from "@/components/common/global-chunk-recovery";
import { BuildVersionGuard } from "@/components/common/build-version-guard";

function ToastGlobalBinder() {
  const { error } = useToast();
  useEffect(() => {
    bindGlobalToastError(error);
  }, [error]);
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
      <UserProvider>{children}</UserProvider>
    </ToastProvider>
  );
}
