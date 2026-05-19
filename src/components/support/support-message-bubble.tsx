"use client";

import { memo } from "react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { Message } from "@/types/database";
import { SupportContextCards } from "@/components/support/support-context-cards";

interface SupportMessageBubbleProps {
  msg: Message;
  isMine: boolean;
}

function SupportMessageBubbleComponent({ msg, isMine }: SupportMessageBubbleProps) {
  const isSystem =
    msg.message_type === "contact_intent" || msg.message_type === "system";

  return (
    <div className={cn("flex", isMine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[92%] sm:max-w-[78%] rounded-lg px-3 py-2.5 text-sm",
          isSystem
            ? "bg-slate-100 border border-slate-200 text-slate-800 w-full max-w-full"
            : isMine
              ? "bg-[#00BE6E] text-white"
              : "bg-white border border-gray-100 text-gray-800 shadow-sm"
        )}
      >
        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
          {msg.content_masked}
        </p>
        <SupportContextCards metadata={msg.metadata} />
        <p
          className={cn(
            "mt-1.5 text-[10px]",
            isSystem ? "text-slate-400" : isMine ? "text-white/70" : "text-gray-400"
          )}
        >
          {format(new Date(msg.created_at), "MM-dd HH:mm", { locale: zhCN })}
        </p>
      </div>
    </div>
  );
}

export const SupportMessageBubble = memo(SupportMessageBubbleComponent);
