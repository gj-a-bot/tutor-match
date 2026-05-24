"use client";

import type { ReactNode } from "react";
import { UnreadMessagesProvider } from "@/contexts/unread-messages-context";

/** 与路由绑定的未读 Provider，避免塞进根 layout 增大首屏 chunk */
export function UnreadMessagesBoundary({ children }: { children: ReactNode }) {
  return <UnreadMessagesProvider>{children}</UnreadMessagesProvider>;
}
