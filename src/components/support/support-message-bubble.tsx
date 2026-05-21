"use client";

import { memo } from "react";
import Image from "next/image";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { Message } from "@/types/database";
import { SupportContextCards } from "@/components/support/support-context-cards";
import { KEFU_WECHAT_CARD_URL } from "@/lib/constants/support-assets";

interface SupportMessageBubbleProps {
  msg: Message;
  isMine: boolean;
}

function getImageUrl(metadata: Record<string, unknown> | null | undefined): string | null {
  if (!metadata) return null;
  const url = metadata.imageUrl;
  return typeof url === "string" && url.length > 0 ? url : null;
}

function SupportMessageBubbleComponent({ msg, isMine }: SupportMessageBubbleProps) {
  const imageUrl =
    msg.message_type === "image" ? getImageUrl(msg.metadata) ?? KEFU_WECHAT_CARD_URL : null;
  const isKefuCard =
    msg.message_type === "image" ||
    (msg.metadata as Record<string, unknown> | null)?.type === "kefu_wechat_card";

  const isSystem =
    msg.message_type === "contact_intent" ||
    msg.message_type === "system" ||
    (isKefuCard && !imageUrl);

  if (isKefuCard && imageUrl) {
    return (
      <div className={cn("flex", isMine ? "justify-end" : "justify-start")}>
        <div className="max-w-[92%] sm:max-w-[78%] rounded-xl border bg-white p-2 shadow-sm">
          <p className="mb-2 px-1 text-xs font-medium text-[#00A35C]">
            请长按识别添加平台客服微信
          </p>
          <div className="relative aspect-[4/5] w-[min(100%,260px)] overflow-hidden rounded-lg bg-gray-50">
            <Image
              src={imageUrl}
              alt="企业微信客服名片"
              fill
              className="object-contain"
              sizes="260px"
            />
          </div>
          <p className="mt-1.5 px-1 text-[10px] text-gray-400">
            {format(new Date(msg.created_at), "MM-dd HH:mm", { locale: zhCN })}
          </p>
        </div>
      </div>
    );
  }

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
