"use client";

import { useUnreadMessagesContext } from "@/contexts/unread-messages-context";
import type { AdminUnreadSummary } from "@/contexts/unread-messages-context";

const EMPTY_ADMIN: AdminUnreadSummary = {
  supportMessages: 0,
  pendingTutors: 0,
  pendingRequests: 0,
  pendingApplications: 0,
  pendingUnlocks: 0,
  reviewTotal: 0,
  total: 0,
};

const EMPTY = {
  totalUnread: 0,
  parentApplicationsUnread: 0,
  unreadByChat: new Map<string, number>(),
  adminUnread: EMPTY_ADMIN,
  refreshUnread: async () => {},
  clearTabUnread: () => {},
};

/** 全局未读消息；未登录或未挂载 Provider 时返回空数据，不抛错 */
export function useUnreadMessages() {
  try {
    return useUnreadMessagesContext();
  } catch {
    return EMPTY;
  }
}
