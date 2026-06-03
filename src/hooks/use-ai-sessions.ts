"use client";

import { useState, useCallback, useEffect } from "react";
import type { AiChatSession, CreateSessionInput } from "@/types/ai";

interface UseAiSessionsReturn {
  sessions: AiChatSession[];
  quota: { remaining: number; limit: number; allowed: boolean } | null;
  loading: boolean;
  error: string;
  createSession: (
    input: CreateSessionInput
  ) => Promise<{ session: AiChatSession | null; error?: string }>;
  deleteSession: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

export function useAiSessions(): UseAiSessionsReturn {
  const [sessions, setSessions] = useState<AiChatSession[]>([]);
  const [quota, setQuota] = useState<{
    remaining: number;
    limit: number;
    allowed: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/chat/sessions");
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "加载失败");
      }
      const data = await res.json();
      setSessions(data.sessions ?? []);
      setQuota(data.quota ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
    setLoading(false);
  }, []);

  const createSession = useCallback(
    async (
      input: CreateSessionInput
    ): Promise<{ session: AiChatSession | null; error?: string }> => {
      setError("");
      try {
        const res = await fetch("/api/ai/chat/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg =
            (data as { error?: string }).error ??
            (res.status === 500
              ? "服务器错误，请稍后重试或联系管理员"
              : "创建失败");
          setError(msg);
          return { session: null, error: msg };
        }
        const session = (data as { session: AiChatSession }).session;
        setSessions((prev) => [session, ...prev]);
        return { session };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "创建失败";
        setError(msg);
        return { session: null, error: msg };
      }
    },
    []
  );

  const deleteSession = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/ai/chat/sessions/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "删除失败");
      }
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "删除失败");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { sessions, quota, loading, error, createSession, deleteSession, reload };
}
