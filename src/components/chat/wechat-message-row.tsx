"use client";

import { memo } from "react";
import Image from "next/image";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { Message } from "@/types/database";
import { SupportContextCards } from "@/components/support/support-context-cards";
import { KEFU_WECHAT_CARD_URL } from "@/lib/constants/support-assets";
import { CsRoleAvatar } from "@/components/support/cs-role-avatar";
import { getRoleBadgeStyle } from "@/lib/support/cs-ui";
import type { ChatParticipantInfo } from "@/lib/chat/chat-participant";

export interface WechatMessageRowProps {
  msg: Message;
  isMine: boolean;
  sender: ChatParticipantInfo;
  showReadStatus?: boolean;
}

function getImageUrl(metadata: Record<string, unknown> | null | undefined): string | null {
  if (!metadata) return null;
  const url = metadata.imageUrl;
  return typeof url === "string" && url.length > 0 ? url : null;
}

function ReadStatus({ isMine, isRead }: { isMine: boolean; isRead: boolean }) {
  if (!isMine) return null;
  return (
    <span className={cn("text-[10px]", isRead ? "text-white/75" : "text-white/50")}>
      {isRead ? "已读" : "未读"}
    </span>
  );
}

function WechatMessageRowComponent({
  msg,
  isMine,
  sender,
  showReadStatus = true,
}: WechatMessageRowProps) {
  const imageUrl =
    msg.message_type === "image" ? getImageUrl(msg.metadata) ?? KEFU_WECHAT_CARD_URL : null;
  const isKefuCard =
    msg.message_type === "image" ||
    (msg.metadata as Record<string, unknown> | null)?.type === "kefu_wechat_card";

  const isSystem =
    msg.message_type === "contact_intent" ||
    msg.message_type === "system" ||
    (isKefuCard && !imageUrl);

  const roleBadge = getRoleBadgeStyle(sender.role, sender.isVip);
  const timeStr = format(new Date(msg.created_at), "HH:mm", { locale: zhCN });

  if (isSystem) {
    return (
      <div className="flex justify-center px-2 py-1.5">
        <div className="max-w-[92%] rounded-lg bg-black/[0.06] px-3 py-2 text-center">
          <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-gray-600">
            {msg.content_masked}
          </p>
          <SupportContextCards metadata={msg.metadata} />
        </div>
      </div>
    );
  }

  if (isKefuCard && imageUrl) {
    return (
      <div className={cn("flex gap-2.5", isMine ? "flex-row-reverse" : "flex-row")}>
        <CsRoleAvatar
          role={sender.role}
          src={sender.avatarUrl}
          alt={sender.displayName}
          size={40}
          isVip={sender.isVip}
        />
        <div
          className={cn(
            "flex min-w-0 max-w-[78%] flex-col",
            isMine ? "items-end" : "items-start"
          )}
        >
          <SenderMeta
            isMine={isMine}
            displayName={sender.displayName}
            roleBadge={roleBadge}
          />
          <div className="mt-1 rounded-2xl border border-gray-100 bg-white p-2 shadow-sm">
            <p className="mb-1.5 px-1 text-xs font-medium text-[#009A59]">
              请长按识别添加平台客服微信
            </p>
            <div className="relative aspect-[4/5] w-[min(100%,240px)] overflow-hidden rounded-xl bg-gray-50">
              <Image src={imageUrl} alt="客服名片" fill className="object-contain" sizes="240px" />
            </div>
            <div
              className={cn(
                "mt-1 flex items-center gap-1.5 px-1",
                isMine ? "justify-end" : "justify-start"
              )}
            >
              <span className="text-[10px] text-gray-400">{timeStr}</span>
              {showReadStatus && <ReadStatus isMine={isMine} isRead={msg.is_read} />}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex gap-2.5", isMine ? "flex-row-reverse" : "flex-row")}>
      <CsRoleAvatar
        role={sender.role}
        src={sender.avatarUrl}
        alt={sender.displayName}
        size={40}
        isVip={sender.isVip}
      />
      <div
        className={cn(
          "flex min-w-0 max-w-[78%] flex-col",
          isMine ? "items-end" : "items-start"
        )}
      >
        <SenderMeta
          isMine={isMine}
          displayName={sender.displayName}
          roleBadge={roleBadge}
        />
        <div
          className={cn(
            "mt-0.5 rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed shadow-sm",
            isMine
              ? "rounded-br-md bg-[#00BE6E] text-white"
              : "rounded-bl-md border border-gray-100 bg-white text-[#1a1a1a]"
          )}
        >
          <p className="whitespace-pre-wrap break-words">{msg.content_masked}</p>
          <SupportContextCards metadata={msg.metadata} />
        </div>
        <div
          className={cn(
            "mt-1 flex items-center gap-1.5 px-0.5",
            isMine ? "flex-row-reverse" : "flex-row"
          )}
        >
          <span className="text-[10px] text-gray-400">{timeStr}</span>
          {showReadStatus && (
            <ReadStatus isMine={isMine} isRead={msg.is_read} />
          )}
        </div>
      </div>
    </div>
  );
}

function SenderMeta({
  isMine,
  displayName,
  roleBadge,
}: {
  isMine: boolean;
  displayName: string;
  roleBadge: { label: string; className: string };
}) {
  return (
    <div
      className={cn(
        "flex max-w-full items-center gap-1.5",
        isMine ? "flex-row-reverse" : "flex-row"
      )}
    >
      <span className="truncate text-xs font-medium text-gray-700">{displayName}</span>
      <span
        className={cn(
          "shrink-0 rounded border px-1 py-px text-[10px] font-medium",
          roleBadge.className
        )}
      >
        {roleBadge.label}
      </span>
    </div>
  );
}

export const WechatMessageRow = memo(WechatMessageRowComponent);
