"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, Brain, Target } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { AiChatBubble } from "@/components/ai/ai-chat-bubble";
import { AiChatInput } from "@/components/ai/ai-chat-input";
import { useAiChat } from "@/hooks/use-ai-chat";
import {
  XIAO_YOU_GREETING,
  XIAO_YOU_GREETING_HINT,
  XIAO_YOU_SCOPE_HINT,
  XIAO_YOU_TAGLINE,
  XIAO_YOU_THINKING,
  XIAO_YOU_TITLE,
  XIAO_YOU_NAME,
} from "@/lib/constants/ai";

export default function AiChatPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const router = useRouter();
  const {
    messages,
    loading,
    streaming,
    streamingContent,
    error,
    sendMessage,
    loadMessages,
  } = useAiChat(sessionId);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // 加载历史消息
  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  // 自动滚动到底部
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, streamingContent]);

  return (
    <div className="flex h-[100dvh] flex-col bg-white">
      {/* 顶部导航 */}
      <div className="flex items-center gap-3 border-b border-gray-100 px-3 py-2.5 safe-area-pt">
        <button
          onClick={() => router.push("/ai")}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-sm font-semibold text-gray-800">{XIAO_YOU_TITLE}</h1>
          <p className="text-xs text-gray-400">{XIAO_YOU_TAGLINE}</p>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => router.push("/ai/profile")}
            className="flex h-8 items-center gap-1 rounded-full border border-gray-200 px-2.5 text-xs text-gray-500 hover:bg-gray-50"
          >
            <Brain className="h-3.5 w-3.5" />
            画像
          </button>
          <button
            onClick={() => router.push("/ai/match")}
            className="flex h-8 items-center gap-1 rounded-full border border-[#00BE6E]/30 bg-[#00BE6E]/5 px-2.5 text-xs text-[#00BE6E] hover:bg-[#00BE6E]/10"
          >
            <Target className="h-3.5 w-3.5" />
            匹配
          </button>
        </div>
      </div>

      {/* 消息列表 */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto py-4"
      >
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-sm text-gray-400">加载中…</div>
          </div>
        ) : messages.length === 0 && !streaming ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#00BE6E]/10">
              <span className="text-2xl font-black text-[#00BE6E]">优</span>
            </div>
            <p className="mb-2 text-base font-medium text-gray-700">
              {XIAO_YOU_GREETING}
            </p>
            <p className="text-sm text-gray-400">
              {XIAO_YOU_GREETING_HINT}
            </p>
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              {XIAO_YOU_SCOPE_HINT}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((msg) => (
              <AiChatBubble
                key={msg.id}
                role={msg.role}
                content={msg.content}
              />
            ))}
            {streaming && streamingContent && (
              <AiChatBubble
                role="assistant"
                content={streamingContent}
                isStreaming
              />
            )}
            {streaming && !streamingContent && (
              <AiChatBubble role="assistant" content="" isStreaming />
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="mx-4 mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
          {error}
        </div>
      )}

      {/* 输入框 */}
      <AiChatInput
        onSend={sendMessage}
        disabled={streaming}
        placeholder={streaming ? XIAO_YOU_THINKING : `向${XIAO_YOU_NAME}提问…`}
      />
    </div>
  );
}
