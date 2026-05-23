"use client";

import { useEffect, type ReactNode } from "react";
import { UserProvider } from "@/contexts/user-context";
import { UnreadMessagesProvider } from "@/contexts/unread-messages-context";
import {
  ToastProvider,
  bindGlobalToastError,
  useToast,
} from "@/contexts/toast-context";
import { GlobalChunkRecovery } from "@/components/common/global-chunk-recovery";

function ToastGlobalBinder() {
  const { error } = useToast();
  useEffect(() => {
    bindGlobalToastError(error);
  }, [error]);
  return null;
}

/**
 * 根级 Provider 壳：结构固定、不随路由切换挂载/卸载，避免 ChunkLoadError。
 */
export function ProviderShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ToastGlobalBinder />
      <GlobalChunkRecovery />
      <UserProvider>
        <UnreadMessagesProvider>{children}</UnreadMessagesProvider>
      </UserProvider>
    </ToastProvider>
  );
}
