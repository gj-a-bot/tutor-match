"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { SupportChatPanel } from "@/components/support/support-chat-panel";
import { ChatWindowSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { Headphones } from "lucide-react";

export function UserSupportDesk() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, authLoading, supabase } = useUser();
  const { refreshUnread } = useUnreadMessages();
  const [chatId, setChatId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const initSession = useCallback(async () => {
    if (!user || !profile || profile.role === "admin") return;
    setLoading(true);
    setError("");

    const paramChat = searchParams.get("chat");

    try {
      if (paramChat) {
        const { data: chat } = await supabase
          .from("chats")
          .select("id,support_conversation_id")
          .eq("id", paramChat)
          .maybeSingle();
        if (chat?.id) {
          setChatId(chat.id);
          setConversationId(chat.support_conversation_id);
          setLoading(false);
          return;
        }
      }

      const res = await fetch("/api/support/session", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "无法接入客服");
        setLoading(false);
        return;
      }
      setChatId(data.chatId);
      setConversationId(data.conversation?.id ?? null);
      if (data.chatId && data.chatId !== paramChat) {
        router.replace(`/messages?chat=${data.chatId}`, { scroll: false });
      }
    } catch {
      setError("网络错误");
    }
    setLoading(false);
  }, [user, profile, searchParams, supabase, router]);

  useEffect(() => {
    if (!authLoading && user && profile) {
      void initSession();
    }
    if (!authLoading && !user) {
      setLoading(false);
    }
  }, [authLoading, user?.id, profile?.role, initSession]);

  if (authLoading || loading) {
    return (
      <Box className="mx-auto h-[calc(100dvh-3.5rem)] max-w-3xl p-4">
        <ChatWindowSkeleton />
      </Box>
    );
  }

  if (!user) {
    return (
      <Box className="flex h-[calc(100dvh-3.5rem)] items-center justify-center text-gray-500">
        请先登录
      </Box>
    );
  }

  if (error || !chatId) {
    return (
      <Box className="flex h-[calc(100dvh-3.5rem)] flex-col items-center justify-center gap-3 px-4">
        <p className="text-gray-500">{error || "暂无客服会话"}</p>
        <button
          type="button"
          className="text-sm text-[#00BE6E] hover:underline"
          onClick={() => void initSession()}
        >
          重试
        </button>
      </Box>
    );
  }

  return (
    <Box className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-3xl flex-col overflow-hidden border-x bg-white">
      <Box className="flex items-center gap-2 border-b px-4 py-2.5 bg-[#E8FFF3]/40 lg:hidden">
        <Headphones className="h-4 w-4 text-[#00BE6E]" />
        <span className="text-sm font-medium text-boss-dark">平台客服</span>
      </Box>
      <Box className="flex-1 min-h-0">
        <SupportChatPanel
          chatId={chatId}
          conversationId={conversationId}
          currentUserId={user.id}
          currentUserRole={profile?.role ?? "parent"}
          headerTitle="平台客服"
          headerSubtitle="一对一客服中台 · 请勿私下联系"
          onRead={refreshUnread}
        />
      </Box>
    </Box>
  );
}
