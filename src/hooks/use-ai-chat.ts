"use client";

import { useState, useCallback, useRef } from "react";
import type { AiChatMessage } from "@/types/ai";

interface UseAiChatReturn {
  messages: AiChatMessage[];
  loading: boolean;
  streaming: boolean;
  streamingContent: string;
  error: string;
  sendMessage: (content: string) => Promise<void>;
  loadMessages: () => Promise<void>;
}

export function useAiChat(sessionId: string | null): UseAiChatReturn {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const loadMessages = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/ai/chat/sessions/${sessionId}/messages`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "加载失败");
      }
      const data = await res.json();
      setMessages(data.messages ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
    setLoading(false);
  }, [sessionId]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!sessionId || !content.trim() || streaming) return;

      setError("");
      setStreaming(true);
      setStreamingContent("");

      // 先把用户消息加到列表
      const userMsg: AiChatMessage = {
        id: `temp-${Date.now()}`,
        session_id: sessionId,
        role: "user",
        content: content.trim(),
        tokens_used: 0,
        metadata: null,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        abortRef.current = new AbortController();
        const res = await fetch(
          `/api/ai/chat/sessions/${sessionId}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: content.trim() }),
            signal: abortRef.current.signal,
          }
        );

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            (data as { error?: string }).error ?? "发送失败"
          );
        }

        if (!res.body) {
          throw new Error("响应为空");
        }

        // 读取 SSE 流
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();

            try {
              const parsed = JSON.parse(data);
              if (parsed.type === "token" && parsed.content) {
                fullContent += parsed.content;
                setStreamingContent(fullContent);
              } else if (parsed.type === "error") {
                throw new Error(parsed.error);
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && parseErr.message !== "Unexpected token 'd'") {
                throw parseErr;
              }
            }
          }
        }

        // 流式完成，把 AI 回复加到消息列表
        if (fullContent) {
          const assistantMsg: AiChatMessage = {
            id: `temp-${Date.now()}`,
            session_id: sessionId,
            role: "assistant",
            content: fullContent,
            tokens_used: 0,
            metadata: null,
            created_at: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, assistantMsg]);
        }
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "发送失败");
      } finally {
        setStreaming(false);
        setStreamingContent("");
        abortRef.current = null;
      }
    },
    [sessionId, streaming]
  );

  return {
    messages,
    loading,
    streaming,
    streamingContent,
    error,
    sendMessage,
    loadMessages,
  };
}
