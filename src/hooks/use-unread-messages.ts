"use client";

import { useUnreadMessagesContext } from "@/contexts/unread-messages-context";

const EMPTY = {
  totalUnread: 0,
  unreadByChat: new Map<string, number>(),
  refreshUnread: async () => {},
};

/** 全局未读消息；未登录或未挂载 Provider 时返回空数据，不抛错 */
export function useUnreadMessages() {
  try {
    return useUnreadMessagesContext();
  } catch {
    return EMPTY;
  }
}
