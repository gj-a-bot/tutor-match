"use client";

import { memo } from "react";
import { MessageCircle, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { XIAO_YOU_AVATAR_LABEL, XIAO_YOU_NAME } from "@/lib/constants/ai";
import type { AiChatSession } from "@/types/ai";

interface AiSessionListProps {
  sessions: AiChatSession[];
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

export const AiSessionList = memo(function AiSessionList({
  sessions,
  onOpen,
  onDelete,
}: AiSessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
        <MessageCircle className="mb-3 h-12 w-12 opacity-30" />
        <p className="text-sm">还没有对话记录</p>
        <p className="text-xs">点击上方按钮，向{XIAO_YOU_NAME}提问</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sessions.map((session) => (
        <div
          key={session.id}
          className="group flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3.5 transition-all hover:border-[#00BE6E]/30 hover:shadow-sm"
          onClick={() => onOpen(session.id)}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00BE6E]/10 text-sm font-bold text-[#00BE6E]">
            {session.subject.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-800">
              {session.title ?? `${session.subject}答疑`}
            </p>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-400">
              <span>{session.subject}</span>
              {session.grade && <span>· {session.grade}</span>}
              <span>· {session.message_count} 条消息</span>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(session.id);
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-300 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
});
