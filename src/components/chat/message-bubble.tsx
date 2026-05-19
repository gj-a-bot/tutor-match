"use client";

import { memo } from "react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { Message } from "@/types/database";

interface MessageBubbleProps {
  msg: Message;
  isMine: boolean;
}

function MessageBubbleComponent({ msg, isMine }: MessageBubbleProps) {
  return (
    <div className={cn("flex", isMine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2 text-sm",
          isMine
            ? "bg-[#00BE6E] text-white rounded-br-md"
            : "bg-white text-gray-800 shadow-sm rounded-bl-md"
        )}
      >
        <p className="whitespace-pre-wrap break-words">{msg.content_masked}</p>
        <p className={cn("mt-1 text-[10px]", isMine ? "text-white/70" : "text-gray-400")}>
          {format(new Date(msg.created_at), "HH:mm", { locale: zhCN })}
        </p>
      </div>
    </div>
  );
}

export const MessageBubble = memo(MessageBubbleComponent, (prev, next) => {
  return prev.msg.id === next.msg.id && prev.isMine === next.isMine;
});
