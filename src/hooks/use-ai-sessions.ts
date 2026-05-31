"use client";

import { useState, useCallback, useEffect } from "react";
import type { AiChatSession, CreateSessionInput } from "@/types/ai";

interface UseAiSessionsReturn {
  sessions: AiChatSession[];
  loading: boolean;
  error: string;
  createSession: (input: CreateSessionInput) => Promise<AiChatSession | null>;
  deleteSession: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

export function useAiSessions(): UseAiSessionsReturn {
  const [sessions, setSessions] = useState<AiChatSession[]>([]);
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
    setLoading(false);
  }, []);

  const createSession = useCallback(
    async (input: CreateSessionInput): Promise<AiChatSession | null> => {
      try {
        const res = await fetch("/api/ai/chat/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? "创建失败");
        }
        const data = await res.json();
        const session = data.session as AiChatSession;
        setSessions((prev) => [session, ...prev]);
        return session;
      } catch (e) {
        setError(e instanceof Error ? e.message : "创建失败");
        return null;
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

  return { sessions, loading, error, createSession, deleteSession, reload };
}
