"use client";

import type { ReactNode } from "react";
import { UserProvider } from "@/contexts/user-context";
import { UnreadMessagesProvider } from "@/contexts/unread-messages-context";
import { DevChunkRecovery } from "@/components/dev/dev-chunk-recovery";

/**
 * 根级 Provider 壳：结构固定、不随路由切换挂载/卸载，避免 ChunkLoadError。
 * 勿在此引入 Navbar / SiteShell / 业务组件。
 */
export function ProviderShell({ children }: { children: ReactNode }) {
  return (
    <UserProvider>
      <UnreadMessagesProvider>
        <DevChunkRecovery />
        {children}
      </UnreadMessagesProvider>
    </UserProvider>
  );
}
