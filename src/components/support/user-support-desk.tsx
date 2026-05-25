"use client";

import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { SupportChatPanel } from "@/components/support/support-chat-panel";
import {
  KEFU_PARTICIPANT,
  profileToParticipant,
} from "@/lib/chat/chat-participant";
import { MobileTopBar } from "@/components/layout/mobile-top-bar";
import { ChatWindowSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export function UserSupportDesk() {
  const { user, profile, authLoading } = useUser();
  const { refreshUnread, clearTabUnread } = useUnreadMessages();
  const [chatId, setChatId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const initSession = useCallback(async () => {
    if (!user || !profile || profile.role === "admin") return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/support/session", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "无法接入客服");
        setLoading(false);
        return;
      }
      setChatId(data.chatId);
      setConversationId(data.conversation?.id ?? null);
    } catch {
      setError("网络错误");
    }
    setLoading(false);
  }, [user, profile]);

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
      <Box className="flex h-dvh flex-col bg-white">
        <MobileTopBar title="平台客服" backHref="/" />
        <Box className="flex-1 p-4">
          <ChatWindowSkeleton />
        </Box>
      </Box>
    );
  }

  if (!user) {
    return (
      <Box className="flex h-dvh items-center justify-center text-gray-500">
        请先登录
      </Box>
    );
  }

  if (error || !chatId) {
    return (
      <Box className="flex h-dvh flex-col bg-white">
        <MobileTopBar title="平台客服" backHref="/" />
        <Box className="flex flex-1 flex-col items-center justify-center gap-3 px-4">
          <p className="text-gray-500">{error || "暂无客服会话"}</p>
          <button
            type="button"
            className="min-h-[44px] rounded-lg bg-[#00BE6E] px-6 text-sm font-medium text-white"
            onClick={() => void initSession()}
          >
            重试
          </button>
        </Box>
      </Box>
    );
  }

  return (
    <Box className="flex h-dvh min-h-0 flex-col overflow-hidden bg-[#f5f6f8]">
      <MobileTopBar
        title="平台客服"
        subtitle="学习互助 · 平台撮合"
        backHref="/"
      />
      <Box className="flex min-h-0 flex-1 flex-col md:mx-auto md:max-w-3xl md:w-full md:border-x md:bg-white">
        <SupportChatPanel
          chatId={chatId}
          conversationId={conversationId}
          currentUserId={user.id}
          currentUserRole={profile?.role ?? "parent"}
          selfParticipant={profileToParticipant(profile)}
          peerParticipant={KEFU_PARTICIPANT}
          headerTitle="平台客服"
          headerSubtitle="请勿私下交换联系方式"
          onRead={() => {
            clearTabUnread();
            void refreshUnread();
          }}
          hideHeaderOnMobile
          fixedComposer
        />
      </Box>
    </Box>
  );
}
