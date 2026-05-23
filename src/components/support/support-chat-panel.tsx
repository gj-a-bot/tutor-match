"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { markChatAsRead } from "@/lib/chat/unread";
import { bindRealtimeChannel } from "@/lib/supabase/realtime";
import { containsContactInfo } from "@/lib/contact-mask";
import { markConversationRead } from "@/lib/chat/support-hub";
import { MESSAGE_PAGE_SIZE } from "@/lib/chat/message-pagination";
import {
  ADMIN_QUICK_ACTIONS,
  ADMIN_QUICK_REPLIES,
  getQuickPhrasesForRole,
} from "@/lib/chat/quick-phrases";
import { WechatMessageRow } from "@/components/chat/wechat-message-row";
import { CsMessageList } from "@/components/support/admin/cs-message-list";
import {
  KEFU_PARTICIPANT,
  resolveMessageSender,
  type ChatParticipantInfo,
} from "@/lib/chat/chat-participant";
import type { ReactNode } from "react";
import { QuickPhrasesBar } from "@/components/support/quick-phrases-bar";
import { PaymentStatusBar } from "@/components/chat/payment-status-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatWindowSkeleton } from "@/components/ui/skeleton";
import type { Message, UserRole } from "@/types/database";
import { cn } from "@/lib/utils";

interface SupportChatPanelProps {
  chatId: string;
  conversationId?: string | null;
  currentUserId: string;
  currentUserRole: UserRole;
  isAdminDesk?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
  onRead?: () => void;
  hideHeaderOnMobile?: boolean;
  fixedComposer?: boolean;
  hideHeader?: boolean;
  renderBubble?: (msg: Message, isMine: boolean) => ReactNode;
  selfParticipant?: ChatParticipantInfo;
  peerParticipant?: ChatParticipantInfo | null;
}

const MESSAGE_SELECT =
  "id,chat_id,sender_id,content,content_masked,is_read,message_type,metadata,created_at" as const;

export function SupportChatPanel({
  chatId,
  conversationId,
  currentUserId,
  currentUserRole,
  isAdminDesk = false,
  headerTitle = "平台客服",
  headerSubtitle = "客服中台 · 禁止私下联系",
  onRead,
  hideHeaderOnMobile = false,
  fixedComposer = false,
  hideHeader = false,
  renderBubble,
  selfParticipant,
  peerParticipant = null,
}: SupportChatPanelProps) {
  const self: ChatParticipantInfo =
    selfParticipant ??
    ({
      userId: currentUserId,
      role: currentUserRole === "tutor" ? "tutor" : currentUserRole === "admin" ? "admin" : "parent",
      displayName: "我",
    } as ChatParticipantInfo);

  const peer: ChatParticipantInfo | null =
    peerParticipant ?? (isAdminDesk ? null : KEFU_PARTICIPANT);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlder, setHasOlder] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [warn, setWarn] = useState("");
  const [resolvedConvId, setResolvedConvId] = useState<string | null>(
    conversationId ?? null
  );

  const listRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);
  const sendingRef = useRef(false);
  const supabaseRef = useRef(getSupabaseBrowserClient());
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  const effectiveConvId = resolvedConvId ?? conversationId ?? null;
  const effectiveConvIdRef = useRef(effectiveConvId);
  effectiveConvIdRef.current = effectiveConvId;

  useEffect(() => {
    setResolvedConvId(conversationId ?? null);
  }, [conversationId, chatId]);

  useEffect(() => {
    if (effectiveConvId || !chatId) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabaseRef.current
        .from("support_conversations")
        .select("id")
        .eq("chat_id", chatId)
        .maybeSingle();
      if (!cancelled && data?.id) setResolvedConvId(data.id);
    })();
    return () => {
      cancelled = true;
    };
  }, [chatId, effectiveConvId]);

  const userPhrases = getQuickPhrasesForRole(
    isAdminDesk ? undefined : currentUserRole
  );
  const adminReplies = isAdminDesk ? [...ADMIN_QUICK_REPLIES] : [];
  const adminActions = isAdminDesk ? ADMIN_QUICK_ACTIONS : [];

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  const markRead = useCallback(async () => {
    const supabase = supabaseRef.current;
    await markChatAsRead(supabase, chatId, currentUserId);
    const convId = effectiveConvIdRef.current;
    if (convId) {
      await markConversationRead(supabase, convId, isAdminDesk);
    }
    if (!isAdminDesk) {
      void fetch("/api/messages/mark-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId }),
      });
    }
    onReadRef.current?.();
  }, [chatId, currentUserId, isAdminDesk]);

  const fetchPage = useCallback(
    async (before?: string) => {
      const supabase = supabaseRef.current;
      let q = supabase
        .from("messages")
        .select(MESSAGE_SELECT)
        .eq("chat_id", chatId)
        .order("created_at", { ascending: false })
        .limit(MESSAGE_PAGE_SIZE);

      if (before) {
        q = q.lt("created_at", before);
      }

      const { data } = await q;
      const batch = ((data as Message[]) || []).reverse();
      return batch;
    },
    [chatId]
  );

  useEffect(() => {
    if (!chatId) return;
    let cancelled = false;
    shouldScrollRef.current = true;

    const init = async () => {
      setLoading(true);
      setHasOlder(true);
      try {
        const batch = await fetchPage();
        if (cancelled) return;
        setMessages(batch);
        setHasOlder(batch.length >= MESSAGE_PAGE_SIZE);
        setLoading(false);
        await markRead();
        requestAnimationFrame(() => scrollToBottom("auto"));
      } catch (err) {
        console.warn("load messages:", err);
        if (!cancelled) setLoading(false);
      }
    };

    void init();

    const supabase = supabaseRef.current;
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
              const withoutOptimistic = prev.filter(
                (m) =>
                  !(
                    m.id.startsWith("local-") &&
                    m.sender_id === msg.sender_id &&
                    m.content_masked === msg.content_masked
                  )
              );
              return [...withoutOptimistic, msg];
            });
            shouldScrollRef.current = true;
            if (msg.sender_id !== currentUserId) {
              void markRead();
            }
          }
        )
    );

    return () => {
      cancelled = true;
      teardown();
    };
  }, [chatId, fetchPage, scrollToBottom, currentUserId, markRead]);

  useEffect(() => {
    if (!shouldScrollRef.current) return;
    scrollToBottom("smooth");
    shouldScrollRef.current = false;
  }, [messages, scrollToBottom]);

  const loadOlder = useCallback(async () => {
    if (loadingOlder || !hasOlder || messages.length === 0) return;
    const oldest = messages[0]?.created_at;
    if (!oldest) return;

    setLoadingOlder(true);
    const list = listRef.current;
    const prevHeight = list?.scrollHeight ?? 0;

    try {
      const batch = await fetchPage(oldest);
      if (batch.length === 0) {
        setHasOlder(false);
      } else {
        setMessages((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const merged = batch.filter((m) => !ids.has(m.id));
          return [...merged, ...prev];
        });
        setHasOlder(batch.length >= MESSAGE_PAGE_SIZE);
        requestAnimationFrame(() => {
          if (list) {
            list.scrollTop = list.scrollHeight - prevHeight;
          }
        });
      }
    } finally {
      setLoadingOlder(false);
    }
  }, [loadingOlder, hasOlder, messages, fetchPage]);

  const onListScroll = useCallback(() => {
    const el = listRef.current;
    if (!el || el.scrollTop > 120) return;
    void loadOlder();
  }, [loadOlder]);

  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending || sendingRef.current) return;

      if (containsContactInfo(trimmed)) {
        setWarn("请勿发送联系方式，所有撮合由平台客服处理。");
        return;
      }
      setWarn("");
      sendingRef.current = true;
      setSending(true);

      try {
        const res = await fetch("/api/support/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatId, content: trimmed }),
        });
        const data = await res.json();
        if (!res.ok) {
          setWarn(data.error || "发送失败，请重试");
          return;
        }
        if (data.conversationId) {
          setResolvedConvId(data.conversationId);
        }
        shouldScrollRef.current = true;
        setInput("");
      } catch (err) {
        console.warn("send:", err);
        setWarn("发送失败，请重试");
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [chatId, sending]
  );

  const send = () => void sendText(input);

  if (loading) {
    return <ChatWindowSkeleton />;
  }

  const renderOne = (msg: Message) => {
    const { isMine, sender } = resolveMessageSender(msg, currentUserId, self, peer);
    if (renderBubble) return renderBubble(msg, isMine);
    return (
      <WechatMessageRow key={msg.id} msg={msg} isMine={isMine} sender={sender} />
    );
  };

  const useVirtualList = isAdminDesk || messages.length >= 60;

  const messageList = useVirtualList ? (
    <CsMessageList
      messages={messages}
      loadingOlder={loadingOlder}
      hasOlder={hasOlder}
      onLoadOlder={() => void loadOlder()}
      bottomRef={bottomRef}
      renderMessage={(msg) => renderOne(msg)}
    />
  ) : (
    <div
      ref={listRef}
      onScroll={onListScroll}
      className={cn(
        "flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4",
        fixedComposer && "pb-2"
      )}
    >
      {(loadingOlder || hasOlder) && messages.length > 0 && (
        <div className="mb-2 flex justify-center">
          {loadingOlder ? (
            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
          ) : (
            <button
              type="button"
              className="text-xs text-[#00BE6E]"
              onClick={() => void loadOlder()}
            >
              查看更多历史消息
            </button>
          )}
        </div>
      )}
      <div className="space-y-4">
        {messages.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400">
            发送消息开始咨询，客服将尽快回复
          </p>
        )}
        {messages.map((msg) => (
          <div key={msg.id}>{renderOne(msg)}</div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );

  const composerBlock = (
    <>
      {warn && (
        <div className="shrink-0 border-t bg-amber-50 px-4 py-2 text-xs text-amber-700">
          {warn}
        </div>
      )}
      {!isAdminDesk && userPhrases.length > 0 && (
        <QuickPhrasesBar
          phrases={userPhrases}
          disabled={sending}
          onPick={(p) => void sendText(p)}
        />
      )}
      {isAdminDesk && (
        <>
          <QuickPhrasesBar
            title="快捷回复"
            phrases={adminReplies}
            disabled={sending}
            onPick={(p) => void sendText(p)}
          />
          <div className="flex gap-2 overflow-x-auto border-t bg-white px-3 py-2 scrollbar-hide snap-x snap-mandatory">
            {adminActions.map((a) => (
              <Button
                key={a.id}
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px] shrink-0 snap-start text-xs sm:min-h-0"
                disabled={sending}
                onClick={() => void sendText(a.content)}
              >
                {a.label}
              </Button>
            ))}
          </div>
        </>
      )}
      <div
        className={cn(
          "flex gap-2 border-t bg-white p-3 safe-area-pb",
          fixedComposer && "mobile-composer shadow-[0_-4px_12px_rgba(0,0,0,0.06)]"
        )}
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入消息…"
          className="min-h-[44px] flex-1 bg-gray-50 text-base sm:min-h-0 sm:text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <Button
          variant="boss"
          size="icon"
          className="shrink-0"
          onClick={send}
          disabled={sending || !input.trim()}
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f5f6f8]">
      <div
        className={cn(
          "shrink-0 border-b bg-white px-4 py-3",
          (hideHeader || hideHeaderOnMobile) && "hidden"
        )}
      >
        <p className="font-semibold text-boss-dark">{headerTitle}</p>
        <p className="text-xs text-gray-400">{headerSubtitle}</p>
      </div>

      {!isAdminDesk && currentUserRole === "parent" && (
        <PaymentStatusBar chatId={chatId} isParent />
      )}

      {messageList}
      <div className="shrink-0">{composerBlock}</div>
    </div>
  );
}
