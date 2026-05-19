"use client";

import { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import {
  dedupeSupportChats,
  ensureSupportChat,
  findSupportChat,
  getSupportAdminId,
  getSupportLoginRedirect,
} from "@/lib/chat/support";
import { ChatList, type ChatWithPeer } from "@/components/chat/chat-list";
import { ChatWindow } from "@/components/chat/chat-window";
import { ChatListSkeleton, ChatWindowSkeleton } from "@/components/ui/skeleton";
import { CHAT_LIST_PAGE_SIZE } from "@/lib/constants/pagination";
import type { Profile } from "@/types/database";
import type { ChatType } from "@/types/platform";
import { isPlatformChatType, PLATFORM_CHAT_TYPES } from "@/lib/chat/chat-type";
import { Box } from "@/components/ui/box";

function MessagesContent() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading, supabase } = useUser();
  const searchParams = useSearchParams();
  const { unreadByChat, refreshUnread } = useUnreadMessages();
  const [chats, setChats] = useState<ChatWithPeer[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [activeChatId, setActiveChatId] = useState<string | undefined>();
  const [chatPage, setChatPage] = useState(1);
  const [supportError, setSupportError] = useState("");
  const supportOpeningRef = useRef(false);
  const supportOpenedRef = useRef(false);

  useEffect(() => {
    supportOpeningRef.current = false;
    supportOpenedRef.current = false;
  }, [user?.id]);

  const loadChats = useCallback(async () => {
    if (!user) return;
    setChatsLoading(true);
    try {
      const adminId = await getSupportAdminId(supabase);
      const from = (chatPage - 1) * CHAT_LIST_PAGE_SIZE;

      const { data: chatRows, error: chatError } = await supabase
        .from("chats")
        .select(
          "id,parent_id,tutor_id,chat_type,support_conversation_id,order_id,last_message,last_message_at,created_at"
        )
        .or(`parent_id.eq.${user.id},tutor_id.eq.${user.id}`)
        .order("last_message_at", { ascending: false })
        .range(from, from + CHAT_LIST_PAGE_SIZE - 1);

      if (chatError) throw chatError;

      const platformOnly = (chatRows || []).filter((c) => {
        const type = c.chat_type as string | null;
        if (isPlatformChatType(type)) {
          return PLATFORM_CHAT_TYPES.includes(type);
        }
        if (!adminId) return false;
        return c.parent_id === adminId || c.tutor_id === adminId;
      });

      const rows = dedupeSupportChats(platformOnly, user.id, adminId);

      const peerIds = rows.map((c) =>
        c.parent_id === user.id ? c.tutor_id : c.parent_id
      );

      const uniquePeerIds = [...new Set(peerIds)];
      const { data: profiles } = uniquePeerIds.length
        ? await supabase
            .from("profiles")
            .select("id,display_name,avatar_url,role")
            .in("id", uniquePeerIds)
        : { data: [] as Profile[] };

      const profileMap = new Map((profiles || []).map((p) => [p.id, p]));
      const mapped: ChatWithPeer[] = rows.map((c) => ({
        ...c,
        peer: profileMap.get(c.parent_id === user.id ? c.tutor_id : c.parent_id),
      }));

      setChats(mapped);
    } catch (err) {
      console.warn("loadChats:", err);
      setChats([]);
    } finally {
      setChatsLoading(false);
    }
  }, [user, supabase, chatPage]);

  useEffect(() => {
    if (!authLoading && user) {
      loadChats();
    }
    if (!authLoading && !user) {
      setChatsLoading(false);
    }
  }, [loadChats, authLoading, user]);

  useEffect(() => {
    if (!authLoading && !user && searchParams.get("support") === "1") {
      router.replace(getSupportLoginRedirect());
    }
  }, [authLoading, user, searchParams, router]);

  const openSupportChat = useCallback(async () => {
    if (!user || supportOpeningRef.current) return;
    const role = profile?.role ?? "parent";
    supportOpeningRef.current = true;
    setSupportError("");

    const { chatId, error } = await ensureSupportChat(supabase, user.id, role);

    supportOpeningRef.current = false;

    if (error) {
      setSupportError(error);
      return;
    }
    if (!chatId) return;

    setActiveChatId(chatId);
    router.replace(`/messages?chat=${chatId}`, { scroll: false });
    await loadChats();
  }, [user, profile, supabase, router, loadChats]);

  useEffect(() => {
    if (!user || authLoading) return;

    const chatParam = searchParams.get("chat");
    if (chatParam) {
      setActiveChatId(chatParam);
      return;
    }

    if (searchParams.get("support") === "1" && !supportOpenedRef.current) {
      supportOpenedRef.current = true;
      void openSupportChat();
    }
  }, [user?.id, authLoading, searchParams, openSupportChat]);

  useEffect(() => {
    if (!user || authLoading) return;

    const tutorUserId = searchParams.get("tutor");
    const parentUserId = searchParams.get("parent");
    if (!tutorUserId && !parentUserId) return;
    if (searchParams.get("chat") || searchParams.get("support") === "1") return;

    setSupportError(
      "平台已关闭用户间直接私聊。请使用页面上的「联系平台客服」由客服审核后撮合。"
    );
    router.replace("/messages", { scroll: false });
  }, [user?.id, authLoading, searchParams, router]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId),
    [chats, activeChatId]
  );

  const peer = activeChat?.peer;
  const activeChatType = activeChat?.chat_type as ChatType | undefined;

  const handleSelectChat = useCallback((id: string) => {
    setActiveChatId(id);
    router.replace(`/messages?chat=${id}`, { scroll: false });
  }, [router]);

  if (!authLoading && !user) {
    return <Box className="p-8 text-center text-gray-500">请先登录后查看消息</Box>;
  }

  return (
    <Box className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-6xl flex-col lg:flex-row">
      <Box
        className={`w-full border-b lg:w-80 lg:border-b-0 lg:border-r bg-white ${
          activeChatId ? "hidden lg:block" : "block"
        }`}
      >
        <Box className="border-b px-4 py-3">
          <h1 className="font-bold text-boss-dark">平台客服</h1>
          <p className="text-xs text-gray-400">所有撮合与沟通由平台客服中转，禁止私下联系</p>
          {supportError && (
            <p className="mt-1 text-xs text-amber-600">{supportError}</p>
          )}
        </Box>
        <Box className="h-[min(240px,40dvh)] lg:h-[calc(100%-57px)]">
          {chatsLoading || authLoading || !user ? (
            <ChatListSkeleton />
          ) : (
            <ChatList
              chats={chats}
              activeId={activeChatId}
              currentUserId={user.id}
              unreadByChat={unreadByChat}
              onSelect={handleSelectChat}
            />
          )}
        </Box>
        {chats.length >= CHAT_LIST_PAGE_SIZE && (
          <Box className="flex justify-center gap-2 border-t p-2">
            <button
              type="button"
              disabled={chatPage <= 1}
              className="text-xs text-gray-500 disabled:opacity-40"
              onClick={() => setChatPage((p) => Math.max(1, p - 1))}
            >
              上一页
            </button>
            <span className="text-xs text-gray-400">第 {chatPage} 页</span>
            <button
              type="button"
              className="text-xs text-gray-500"
              onClick={() => setChatPage((p) => p + 1)}
            >
              下一页
            </button>
          </Box>
        )}
      </Box>
      <Box className={`flex-1 min-h-0 ${activeChatId ? "flex" : "hidden lg:flex"}`}>
        {activeChatId && user ? (
          <ChatWindow
            key={activeChatId}
            chatId={activeChatId}
            chatType={activeChatType}
            currentUserId={user.id}
            currentUserRole={profile?.role ?? "parent"}
            peer={peer}
            onRead={refreshUnread}
          />
        ) : (
          <Box className="flex h-full w-full items-center justify-center text-gray-400">
            选择左侧会话开始聊天
          </Box>
        )}
      </Box>
      {activeChatId && (
        <button
          type="button"
          className="lg:hidden fixed bottom-4 left-4 z-10 rounded-full bg-white border shadow-md px-4 py-2 text-sm"
          onClick={() => {
            setActiveChatId(undefined);
            router.replace("/messages", { scroll: false });
          }}
        >
          ← 返回列表
        </button>
      )}
    </Box>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <Box className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-6xl p-4">
          <ChatListSkeleton />
        </Box>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
