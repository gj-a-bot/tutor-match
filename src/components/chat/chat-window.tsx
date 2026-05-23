"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Send, Shield, KeyRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { markChatAsRead } from "@/lib/chat/unread";
import { bindRealtimeChannel } from "@/lib/supabase/realtime";
import { maskMessageContent, containsContactInfo } from "@/lib/contact-mask";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WechatMessageRow } from "@/components/chat/wechat-message-row";
import {
  profileToParticipant,
  resolveMessageSender,
} from "@/lib/chat/chat-participant";
import { ChatWindowSkeleton } from "@/components/ui/skeleton";
import type { Message, ParentContactInfo, Profile, UserRole } from "@/types/database";
import type { ChatType } from "@/types/platform";
import {
  getChatDisplayName,
  shouldHideContactUnlock,
} from "@/lib/chat/chat-type";
import { PaymentStatusBar } from "@/components/chat/payment-status-bar";
import { Box } from "@/components/ui/box";

interface ChatWindowProps {
  chatId: string;
  chatType?: ChatType;
  currentUserId: string;
  currentUserRole: UserRole;
  self?: Profile | null;
  peer?: Profile;
  onRead?: () => void;
}

function ChatWindowComponent({
  chatId,
  chatType,
  currentUserId,
  currentUserRole,
  self,
  peer,
  onRead,
}: ChatWindowProps) {
  const selfParticipant = profileToParticipant(
    self ?? {
      id: currentUserId,
      role: currentUserRole,
      display_name: null,
      avatar_url: null,
      email: null,
      parent_membership: null,
      vip_expires_at: null,
    } as Profile
  );
  const peerParticipant = peer ? profileToParticipant(peer) : null;
  const hideUnlock = shouldHideContactUnlock(chatType) || peer?.role === "admin";
  const isParent = currentUserRole === "parent";
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [warn, setWarn] = useState("");
  const [unlockMsg, setUnlockMsg] = useState("");
  const [contactInfo, setContactInfo] = useState<ParentContactInfo | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const supabaseRef = useRef(getSupabaseBrowserClient());
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  const requestUnlock = useCallback(async () => {
    if (!peer) return;
    const { error } = await supabaseRef.current.from("unlock_requests").insert({
      chat_id: chatId,
      requester_id: currentUserId,
      target_id: peer.id,
    });
    setUnlockMsg(error ? error.message : "已提交解锁申请，等待管理员审核");
  }, [chatId, currentUserId, peer]);

  useEffect(() => {
    if (!chatId) return;

    let cancelled = false;
    const supabase = supabaseRef.current;

    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("messages")
        .select(
          "id,chat_id,sender_id,content,content_masked,is_read,message_type,metadata,created_at"
        )
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (!cancelled) {
        setMessages(data || []);
        setLoading(false);
        await markChatAsRead(supabase, chatId, currentUserId);
        onReadRef.current?.();
      }
    };

    load();

    const teardown = bindRealtimeChannel(
      supabase,
      `room:${chatId}`,
      (channel) =>
        channel.on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `chat_id=eq.${chatId}`,
          },
          (payload) => {
            if (cancelled) return;
            const msg = payload.new as Message;
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            if (msg.sender_id !== currentUserId) {
              markChatAsRead(supabase, chatId, currentUserId).then(() =>
                onReadRef.current?.()
              );
            }
          }
        )
    );

    return () => {
      cancelled = true;
      teardown();
    };
  }, [chatId, currentUserId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (hideUnlock || !peer || currentUserRole !== "tutor" || peer.role !== "parent") {
      setContactInfo(null);
      setContactLoading(false);
      return;
    }

    let cancelled = false;

    const loadContactInfo = async () => {
      setContactLoading(true);
      const res = await fetch(`/api/chats/${chatId}/contact`, { cache: "no-store" });
      if (!res.ok) {
        if (!cancelled) {
          setContactInfo(null);
          setContactLoading(false);
        }
        return;
      }

      const data = (await res.json()) as ParentContactInfo;
      if (!cancelled) {
        setContactInfo(data);
        setContactLoading(false);
      }
    };

    void loadContactInfo();

    return () => {
      cancelled = true;
    };
  }, [chatId, currentUserRole, peer, hideUnlock]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    if (containsContactInfo(text)) {
      setWarn(
        hideUnlock
          ? "请勿在消息中发送联系方式。所有撮合由平台客服中转，禁止私下联系。"
          : "请勿在消息中发送联系方式，平台将自动脱敏。"
      );
    } else {
      setWarn("");
    }

    setSending(true);
    const masked = maskMessageContent(text);
    const supabase = supabaseRef.current;

    const { error } = await supabase.from("messages").insert({
      chat_id: chatId,
      sender_id: currentUserId,
      content: text,
      content_masked: masked,
    });

    if (!error) {
      await supabase
        .from("chats")
        .update({ last_message: masked, last_message_at: new Date().toISOString() })
        .eq("id", chatId);
      setInput("");
    }
    setSending(false);
  }, [chatId, currentUserId, input, sending]);

  if (loading) {
    return <ChatWindowSkeleton />;
  }

  return (
    <Box className="flex h-full flex-col touch-pan-y">
      <Box className="flex items-center justify-between border-b px-3 sm:px-4 py-3 bg-white gap-2">
        <Box className="min-w-0">
          <p className="font-semibold text-boss-dark truncate">
            {getChatDisplayName(chatType, peer?.role, peer?.display_name)}
          </p>
          <p className="text-xs text-gray-400 flex items-center gap-1">
            <Shield className="h-3 w-3 text-[#00BE6E] shrink-0" />
            {hideUnlock ? "平台客服中转 · 禁止私下联系" : "消息已脱敏保护"}
          </p>
        </Box>
        {peer && !hideUnlock && (
          <Button variant="outline" size="sm" onClick={requestUnlock} className="shrink-0 text-xs sm:text-sm">
            <KeyRound className="mr-1 h-4 w-4" />
            <span className="hidden sm:inline">申请解锁联系方式</span>
            <span className="sm:hidden">解锁</span>
          </Button>
        )}
      </Box>
      <PaymentStatusBar chatId={chatId} isParent={isParent} />
      {unlockMsg && !hideUnlock && (
        <Box className="border-b bg-[#E8FFF3] px-4 py-2 text-xs text-[#00A35C]">{unlockMsg}</Box>
      )}
      {peer?.role === "parent" && currentUserRole === "tutor" && !hideUnlock && (
        <Box className="border-b bg-white px-4 py-3">
          <p className="text-sm font-medium text-boss-dark">家长联系方式</p>
          <p className="mt-1 text-xs text-gray-500">
            {contactInfo?.unlocked
              ? "管理员已审核通过，当前可查看家长完整电话和地区。"
              : "需管理员审核通过后，才能查看家长完整电话和所在地区。"}
          </p>
          <Box className="mt-3 grid gap-2 text-sm text-gray-700">
            <p>
              手机号：{contactLoading ? "加载中…" : (contactInfo?.phone || "未填写")}
            </p>
            <p>
              所在地区：{contactLoading ? "加载中…" : (contactInfo?.city || "未填写")}
            </p>
          </Box>
        </Box>
      )}
      <ScrollArea className="flex-1 bg-[#f5f6f8] p-3 sm:p-4">
        <Box className="space-y-4">
          {messages.map((msg) => {
            const { isMine, sender } = resolveMessageSender(
              msg,
              currentUserId,
              selfParticipant,
              peerParticipant
            );
            return (
              <WechatMessageRow
                key={msg.id}
                msg={msg}
                isMine={isMine}
                sender={sender}
              />
            );
          })}
          <div ref={bottomRef} />
        </Box>
      </ScrollArea>
      {warn && (
        <Box className="border-t bg-amber-50 px-4 py-2 text-xs text-amber-700">{warn}</Box>
      )}
      <Box className="flex gap-2 border-t bg-white p-3 sm:p-4 safe-area-pb">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入消息…"
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
          className="flex-1"
        />
        <Button variant="boss" size="icon" onClick={send} disabled={sending || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </Box>
    </Box>
  );
}

export const ChatWindow = memo(ChatWindowComponent, (prev, next) => {
  return (
    prev.chatId === next.chatId &&
    prev.chatType === next.chatType &&
    prev.currentUserId === next.currentUserId &&
    prev.currentUserRole === next.currentUserRole &&
    prev.peer?.id === next.peer?.id
  );
});
