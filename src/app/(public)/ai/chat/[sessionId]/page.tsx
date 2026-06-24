"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Brain, Target } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { AiChatBubble } from "@/components/ai/ai-chat-bubble";
import { AiChatInput } from "@/components/ai/ai-chat-input";
import { AiVipBlocked } from "@/components/ai/ai-vip-blocked";
import { useAiChat } from "@/hooks/use-ai-chat";
import { useUser } from "@/hooks/use-user";
import { getAiAccessDeniedReason } from "@/lib/ai/access";
import {
  getStarterQuestions,
  XIAO_YOU_GREETING,
  XIAO_YOU_GREETING_HINT,
  XIAO_YOU_SCOPE_HINT,
  XIAO_YOU_TAGLINE,
  XIAO_YOU_TITLE,
  XIAO_YOU_NAME,
  XIAO_YOU_THINKING,
  XIAO_YOU_AVATAR_LABEL,
} from "@/lib/constants/ai";
import { cn } from "@/lib/utils";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";

export default function AiChatPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const accessDenied = getAiAccessDeniedReason(user, profile);
  const {
    messages,
    loading,
    streaming,
    streamingContent,
    streamingMetadata,
    error,
    sendMessage,
    loadMessages,
  } = useAiChat(sessionId);

  const [sessionSubject, setSessionSubject] = useState("学习");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (!sessionId) return;
    void (async () => {
      const res = await fetch(`/api/ai/chat/sessions/${sessionId}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.session?.subject) {
        setSessionSubject(data.session.subject);
      }
    })();
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  const starterQuestions = getStarterQuestions(sessionSubject);
  const isEmpty = messages.length === 0 && !streaming;

  useEffect(() => {
    if (profile?.role === "tutor") {
      router.replace("/ai");
    }
  }, [profile?.role, router]);

  if (authLoading || profileLoading) {
    return (
      <div className="page-container px-4 py-8">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (profile?.role === "tutor") {
    return (
      <div className="page-container px-4 py-8">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (accessDenied) {
    return <AiVipBlocked reason={accessDenied} />;
  }

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-3 py-2.5 safe-area-pt">
        <button
          type="button"
          onClick={() => router.push("/ai")}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100"
          aria-label="返回"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-gray-800">
            {sessionSubject} · {XIAO_YOU_TITLE}
          </h1>
          <p className="text-xs text-gray-400">{XIAO_YOU_TAGLINE}</p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => router.push("/ai/profile")}
            className="flex h-8 items-center gap-1 rounded-full border border-gray-200 px-2.5 text-xs text-gray-500 hover:bg-gray-50"
          >
            <Brain className="h-3.5 w-3.5" />
            画像
          </button>
          <button
            type="button"
            onClick={() => router.push("/ai/match")}
            className="flex h-8 items-center gap-1 rounded-full border border-[#00BE6E]/30 bg-[#00BE6E]/5 px-2.5 text-xs text-[#00BE6E] hover:bg-[#00BE6E]/10"
          >
            <Target className="h-3.5 w-3.5" />
            匹配
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain py-4 touch-pan-y">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-sm text-gray-400">加载中…</div>
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#00BE6E]/10">
              <span className="text-2xl font-black text-[#00BE6E]">
                {XIAO_YOU_AVATAR_LABEL}
              </span>
            </div>
            <p className="mb-2 text-base font-medium text-gray-700">
              {XIAO_YOU_GREETING}
            </p>
            <p className="max-w-sm text-sm text-gray-400">
              {XIAO_YOU_GREETING_HINT}
            </p>
            <p className="mt-3 max-w-sm rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              {XIAO_YOU_SCOPE_HINT}
            </p>
            <div className="mt-6 w-full max-w-md space-y-2 text-left">
              <p className="text-xs font-medium text-gray-500">
                试试这样问（点击即可发送）：
              </p>
              {starterQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={streaming}
                  onClick={() => void sendMessage(q)}
                  className={cn(
                    "w-full rounded-xl border border-gray-100 bg-gray-50 px-3 py-3 text-left text-sm text-gray-700",
                    "touch-manipulation active:bg-[#E8FFF3] active:border-[#00BE6E]/30"
                  )}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((msg) => (
              <AiChatBubble
                key={msg.id}
                role={msg.role}
                content={msg.content}
                metadata={msg.metadata}
              />
            ))}
            {streaming && streamingContent && (
              <AiChatBubble
                role="assistant"
                content={streamingContent}
                metadata={streamingMetadata}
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

      {error && (
        <div className="mx-4 mb-2 shrink-0 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
          {error}
        </div>
      )}

      <div className="shrink-0">
        <AiChatInput
          onSend={sendMessage}
          disabled={streaming}
          placeholder={streaming ? XIAO_YOU_THINKING : `向${XIAO_YOU_NAME}提问…`}
        />
      </div>
    </div>
  );
}
