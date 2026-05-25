"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { useUserContext } from "@/contexts/user-context";
import { withTimeout } from "@/lib/async/with-timeout";
import { bindRealtimeChannel } from "@/lib/supabase/realtime";
import { normalizeUnreadCount } from "@/lib/unread/normalize-count";

export interface AdminUnreadSummary {
  supportMessages: number;
  pendingTutors: number;
  pendingRequests: number;
  pendingApplications: number;
  pendingUnlocks: number;
  reviewTotal: number;
  total: number;
}

interface UnreadMessagesContextValue {
  /** 底部 Tab / Navbar 消息红点 */
  totalUnread: number;
  /** 家长「我的」：未读学生投递 */
  parentApplicationsUnread: number;
  unreadByChat: Map<string, number>;
  /** 管理员：客服 + 待审汇总 */
  adminUnread: AdminUnreadSummary;
  refreshUnread: () => Promise<void>;
  /** 打开会话后本地立即清零 Tab 红点 */
  clearTabUnread: () => void;
}

const EMPTY_ADMIN: AdminUnreadSummary = {
  supportMessages: 0,
  pendingTutors: 0,
  pendingRequests: 0,
  pendingApplications: 0,
  pendingUnlocks: 0,
  reviewTotal: 0,
  total: 0,
};

const UnreadMessagesContext = createContext<UnreadMessagesContextValue | null>(null);

const EMPTY_MAP = new Map<string, number>();

function mapsEqual(a: Map<string, number>, b: Map<string, number>) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (b.get(k) !== v) return false;
  }
  return true;
}

export function UnreadMessagesProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, profile, authLoading, supabase } = useUserContext();
  const [totalUnread, setTotalUnread] = useState(0);
  const [parentApplicationsUnread, setParentApplicationsUnread] = useState(0);
  const [unreadByChat, setUnreadByChat] = useState<Map<string, number>>(EMPTY_MAP);
  const [adminUnread, setAdminUnread] = useState<AdminUnreadSummary>(EMPTY_ADMIN);
  const fetchingRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAdmin = profile?.role === "admin";
  const isParent = profile?.role === "parent";
  const onSupportDesk = pathname?.startsWith("/admin/support");
  const onUserMessages = pathname?.startsWith("/messages");
  const onProfilePage = pathname?.startsWith("/profile");
  const onApplicationsInbox =
    pathname?.includes("/applications") || pathname === "/my-requests";

  const refreshUnread = useCallback(async () => {
    if (!user) {
      setTotalUnread(0);
      setParentApplicationsUnread(0);
      setUnreadByChat(EMPTY_MAP);
      setAdminUnread(EMPTY_ADMIN);
      return;
    }
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      if (isAdmin) {
        const res = await withTimeout(
          fetch("/api/admin/unread-count", { cache: "no-store" }),
          8000,
          null as Response | null
        );
        if (res?.ok) {
          const data = (await res.json()) as AdminUnreadSummary;
          setAdminUnread((prev) =>
            prev.total === data.total && prev.supportMessages === data.supportMessages
              ? prev
              : data
          );
          setTotalUnread(data.total);
        }
      } else {
        const res = await withTimeout(
          fetch("/api/messages/unread-count", { cache: "no-store" }),
          6000,
          null as Response | null
        );
        if (!res?.ok) return;

        const data = (await res.json()) as {
          total?: number;
          byChat?: Record<string, number>;
          parentApplications?: number;
        };
        const byChat = new Map<string, number>();
        Object.entries(data.byChat ?? {}).forEach(([id, n]) => {
          const count = normalizeUnreadCount(n);
          if (count > 0) byChat.set(id, count);
        });
        const total = normalizeUnreadCount(data.total);
        const apps = normalizeUnreadCount(data.parentApplications);
        setUnreadByChat((prev) => (mapsEqual(prev, byChat) ? prev : byChat));
        if (!onUserMessages) {
          setTotalUnread((prev) => (prev === total ? prev : total));
        }
        if (isParent && !onApplicationsInbox) {
          setParentApplicationsUnread((prev) => (prev === apps ? prev : apps));
        } else if (isParent) {
          setParentApplicationsUnread(0);
        }
      }
    } catch (err) {
      console.warn("refreshUnread:", err);
    } finally {
      fetchingRef.current = false;
    }
  }, [user, isAdmin, isParent, onUserMessages, onApplicationsInbox]);

  const refreshRef = useRef(refreshUnread);
  refreshRef.current = refreshUnread;

  const clearTabUnread = useCallback(() => {
    setTotalUnread(0);
    if (isAdmin) {
      setAdminUnread((prev) => ({
        ...prev,
        supportMessages: 0,
        total: Math.max(0, prev.total - prev.supportMessages),
      }));
    }
  }, [isAdmin]);

  const scheduleRefresh = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void refreshRef.current();
    }, 400);
  }, []);

  useEffect(() => {
    if (authLoading || !user) {
      setTotalUnread(0);
      setUnreadByChat(EMPTY_MAP);
      setAdminUnread(EMPTY_ADMIN);
      return;
    }
    void refreshRef.current();
  }, [user?.id, authLoading, profile?.role]);

  /** 离开消息/客服页，或进入「我的」后同步未读 */
  useEffect(() => {
    if (authLoading || !user) return;
    if (onUserMessages || onSupportDesk) return;
    void refreshRef.current();
  }, [user?.id, authLoading, onUserMessages, onSupportDesk, onProfilePage]);

  /** Realtime + 轮询兜底 */
  useEffect(() => {
    if (authLoading || !user) return;

    const userId = user.id;

    const onMessageInsert = (payload: { new: { sender_id?: string; chat_id?: string } }) => {
      const row = payload.new;
      if (row.sender_id === userId) return;
      scheduleRefresh();
    };

    let teardown: (() => void) | null = null;
    const subscribeTimer = window.setTimeout(() => {
      if (isAdmin) {
        teardown = bindRealtimeChannel(
          supabase,
          `admin-unread:${userId}`,
          (channel) =>
            channel
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "messages" },
                onMessageInsert
              )
              .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "support_conversations" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "support_conversations" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "tutor_profiles" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "tutor_profiles" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "parent_requests" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "parent_requests" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "applications" },
                scheduleRefresh
              )
              .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "applications" },
                scheduleRefresh
              )
        );
      } else {
        teardown = bindRealtimeChannel(
          supabase,
          `unread:${userId}`,
          (channel) => {
            let ch = channel
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "messages" },
                onMessageInsert
              )
              .on(
                "postgres_changes",
                {
                  event: "UPDATE",
                  schema: "public",
                  table: "support_conversations",
                  filter: `user_id=eq.${userId}`,
                },
                scheduleRefresh
              );
            if (isParent) {
              ch = ch
                .on(
                  "postgres_changes",
                  {
                    event: "INSERT",
                    schema: "public",
                    table: "applications",
                    filter: `parent_id=eq.${userId}`,
                  },
                  scheduleRefresh
                )
                .on(
                  "postgres_changes",
                  {
                    event: "UPDATE",
                    schema: "public",
                    table: "applications",
                    filter: `parent_id=eq.${userId}`,
                  },
                  scheduleRefresh
                );
            }
            return ch;
          }
        );
      }
    }, 500);

    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshRef.current();
    }, 20000);

    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshRef.current();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(subscribeTimer);
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      teardown?.();
    };
  }, [user?.id, authLoading, supabase, isAdmin, isParent, scheduleRefresh]);

  const value = useMemo(
    () => ({
      totalUnread,
      parentApplicationsUnread,
      unreadByChat,
      adminUnread,
      refreshUnread,
      clearTabUnread,
    }),
    [
      totalUnread,
      parentApplicationsUnread,
      unreadByChat,
      adminUnread,
      refreshUnread,
      clearTabUnread,
    ]
  );

  return (
    <UnreadMessagesContext.Provider value={value}>
      {children}
    </UnreadMessagesContext.Provider>
  );
}

export function useUnreadMessagesContext() {
  const ctx = useContext(UnreadMessagesContext);
  if (!ctx) {
    throw new Error("useUnreadMessagesContext must be used within UnreadMessagesProvider");
  }
  return ctx;
}
