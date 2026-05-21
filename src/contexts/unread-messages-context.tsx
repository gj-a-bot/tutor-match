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
import { fetchUnreadByChat } from "@/lib/chat/unread";
import { bindRealtimeChannel } from "@/lib/supabase/realtime";

interface UnreadMessagesContextValue {
  totalUnread: number;
  unreadByChat: Map<string, number>;
  refreshUnread: () => Promise<void>;
}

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
  const { user, authLoading, supabase } = useUserContext();
  const [totalUnread, setTotalUnread] = useState(0);
  const [unreadByChat, setUnreadByChat] = useState<Map<string, number>>(EMPTY_MAP);
  const fetchingRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshUnread = useCallback(async () => {
    if (!user) {
      setTotalUnread(0);
      setUnreadByChat(EMPTY_MAP);
      return;
    }
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const byChat = await withTimeout(
        fetchUnreadByChat(supabase, user.id),
        6000,
        new Map<string, number>()
      );
      let total = 0;
      byChat.forEach((n) => {
        total += n;
      });
      setUnreadByChat((prev) => (mapsEqual(prev, byChat) ? prev : byChat));
      setTotalUnread((prev) => (prev === total ? prev : total));
    } catch (err) {
      console.warn("refreshUnread:", err);
    } finally {
      fetchingRef.current = false;
    }
  }, [user, supabase]);

  const refreshRef = useRef(refreshUnread);
  refreshRef.current = refreshUnread;

  const scheduleRefresh = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void refreshRef.current();
    }, 600);
  }, []);

  useEffect(() => {
    if (authLoading || !user) {
      setTotalUnread(0);
      setUnreadByChat(EMPTY_MAP);
      return;
    }

    void refreshRef.current();

    const onMessagesPage = pathname?.startsWith("/messages");
    if (!onMessagesPage) {
      return;
    }

    let teardown: (() => void) | null = null;

    const subscribeTimer = window.setTimeout(() => {
      teardown = bindRealtimeChannel(
        supabase,
        `unread:${user.id}`,
        (channel) =>
          channel
            .on(
              "postgres_changes",
              {
                event: "INSERT",
                schema: "public",
                table: "messages",
                filter: `sender_id=neq.${user.id}`,
              },
              scheduleRefresh
            )
            .on(
              "postgres_changes",
              {
                event: "UPDATE",
                schema: "public",
                table: "chat_participants",
                filter: `user_id=eq.${user.id}`,
              },
              scheduleRefresh
            )
      );
    }, 2000);

    return () => {
      window.clearTimeout(subscribeTimer);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      teardown?.();
    };
  }, [user?.id, authLoading, supabase, pathname, scheduleRefresh]);

  const value = useMemo(
    () => ({ totalUnread, unreadByChat, refreshUnread }),
    [totalUnread, unreadByChat, refreshUnread]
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
