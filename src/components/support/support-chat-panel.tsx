"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { markChatAsRead } from "@/lib/chat/unread";
import { bindRealtimeChannel } from "@/lib/supabase/realtime";
import { containsContactInfo } from "@/lib/contact-mask";
import { insertHubMessage, markConversationRead } from "@/lib/chat/support-hub";
import {
  ADMIN_QUICK_ACTIONS,
  ADMIN_QUICK_REPLIES,
  getQuickPhrasesForRole,
} from "@/lib/chat/quick-phrases";
import { SupportMessageBubble } from "@/components/support/support-message-bubble";
import { QuickPhrasesBar } from "@/components/support/quick-phrases-bar";
import { PaymentStatusBar } from "@/components/chat/payment-status-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatWindowSkeleton } from "@/components/ui/skeleton";
import type { Message, UserRole } from "@/types/database";
import { Box } from "@/components/ui/box";

interface SupportChatPanelProps {
  chatId: string;
  conversationId?: string | null;
  currentUserId: string;
  currentUserRole: UserRole;
  isAdminDesk?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
  onRead?: () => void;
}

export function SupportChatPanel({
  chatId,
  conversationId,
  currentUserId,
  currentUserRole,
  isAdminDesk = false,
  headerTitle = "平台客服",
  headerSubtitle = "客服中台 · 禁止私下联系",
  onRead,
}: SupportChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [warn, setWarn] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const supabaseRef = useRef(getSupabaseBrowserClient());
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  const userPhrases = getQuickPhrasesForRole(
    isAdminDesk ? undefined : currentUserRole
  );
  const adminReplies = isAdminDesk ? [...ADMIN_QUICK_REPLIES] : [];
  const adminActions = isAdminDesk ? ADMIN_QUICK_ACTIONS : [];

  useEffect(() => {
    if (!chatId) return;
    let cancelled = false;
    const supabase = supabaseRef.current;

    const load = async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from("messages")
          .select(
            "id,chat_id,sender_id,content,content_masked,is_read,message_type,metadata,created_at"
          )
          .eq("chat_id", chatId)
          .order("created_at", { ascending: true })
          .limit(200);

        if (!cancelled) {
          setMessages((data as Message[]) || []);
          setLoading(false);
          await markChatAsRead(supabase, chatId, currentUserId);
          if (conversationId) {
            await markConversationRead(supabase, conversationId, isAdminDesk);
          }
          onReadRef.current?.();
        }
      } catch (err) {
        console.warn("load messages:", err);
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    const teardown = bindRealtimeChannel(
      supabase,
      `support:${chatId}`,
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
              void markChatAsRead(supabase, chatId, currentUserId).then(() =>
                onReadRef.current?.()
              );
              if (conversationId) {
                void markConversationRead(supabase, conversationId, isAdminDesk);
              }
            }
          }
        )
    );

    return () => {
      cancelled = true;
      teardown();
    };
  }, [chatId, conversationId, currentUserId, isAdminDesk]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending || !conversationId) return;

      if (containsContactInfo(trimmed)) {
        setWarn("请勿发送联系方式，所有撮合由平台客服处理。");
        return;
      }
      setWarn("");
      setSending(true);

      try {
        await insertHubMessage(supabaseRef.current, {
          chatId,
          conversationId,
          senderId: currentUserId,
          content: trimmed,
          messageType: "text",
          fromUser: !isAdminDesk,
        });
        setInput("");
      } catch (err) {
        console.warn("send:", err);
        setWarn("发送失败，请重试");
      }
      setSending(false);
    },
    [chatId, conversationId, currentUserId, isAdminDesk, sending]
  );

  const send = () => void sendText(input);

  if (loading) {
    return <ChatWindowSkeleton />;
  }

  return (
    <Box className="flex h-full min-h-0 flex-col bg-[#f5f6f8]">
      <Box className="shrink-0 border-b bg-white px-4 py-3">
        <p className="font-semibold text-boss-dark">{headerTitle}</p>
        <p className="text-xs text-gray-400">{headerSubtitle}</p>
      </Box>

      {!isAdminDesk && currentUserRole === "parent" && (
        <PaymentStatusBar chatId={chatId} isParent />
      )}

      <ScrollArea className="flex-1 min-h-0 px-3 py-4 sm:px-4">
        <Box className="space-y-3">
          {messages.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400">
              发送消息开始咨询，客服将尽快回复
            </p>
          )}
          {messages.map((msg) => (
            <SupportMessageBubble
              key={msg.id}
              msg={msg}
              isMine={msg.sender_id === currentUserId}
            />
          ))}
          <div ref={bottomRef} />
        </Box>
      </ScrollArea>

      {warn && (
        <Box className="shrink-0 border-t bg-amber-50 px-4 py-2 text-xs text-amber-700">
          {warn}
        </Box>
      )}

      {!isAdminDesk && userPhrases.length > 0 && (
        <QuickPhrasesBar
          phrases={userPhrases}
          disabled={sending || !conversationId}
          onPick={(p) => void sendText(p)}
        />
      )}

      {isAdminDesk && (
        <>
          <QuickPhrasesBar
            title="快捷回复"
            phrases={adminReplies}
            disabled={sending || !conversationId}
            onPick={(p) => void sendText(p)}
          />
          <Box className="flex flex-wrap gap-2 border-t bg-white px-3 py-2">
            {adminActions.map((a) => (
              <Button
                key={a.id}
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                disabled={sending || !conversationId}
                onClick={() => void sendText(a.content)}
              >
                {a.label}
              </Button>
            ))}
          </Box>
        </>
      )}

      <Box className="shrink-0 flex gap-2 border-t bg-white p-3 safe-area-pb">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入消息，Enter 发送"
          className="flex-1 bg-gray-50"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <Button variant="boss" size="icon" onClick={send} disabled={sending || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </Box>
    </Box>
  );
}
