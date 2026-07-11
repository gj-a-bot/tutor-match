"use client";

import { memo } from "react";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { CsRoleAvatar } from "@/components/support/cs-role-avatar";
import {
  getCsDisplayStatus,
  getRoleBadgeStyle,
} from "@/lib/support/cs-ui";
import { isVipParent } from "@/lib/platform/membership";
import { adminSearchPrimaryLabel } from "@/lib/admin/search-profiles";
import type { CsQueueStatus } from "@/types/platform";
import type { Profile } from "@/types/database";

export type CsConversationRow = {
  id: string;
  user_id: string;
  chat_id: string | null;
  cs_status: CsQueueStatus;
  last_message: string | null;
  last_message_at: string | null;
  unread_count_admin: number;
  intent: string;
  summary: string | null;
  related_request_id?: string | null;
  related_tutor_id?: string | null;
  payment_status?: string | null;
  request_title?: string | null;
  profiles: (Pick<
    Profile,
    "id" | "display_name" | "avatar_url" | "role" | "email" | "parent_membership" | "vip_expires_at" | "phone"
  > & {
    tutor_name?: string | null;
    tutor_school?: string | null;
  }) | null;
};

interface CsConversationItemProps {
  conv: CsConversationRow;
  active: boolean;
  onSelect: () => void;
}

function CsConversationItemComponent({
  conv,
  active,
  onSelect,
}: CsConversationItemProps) {
  const p = conv.profiles;
  const name = p
    ? adminSearchPrimaryLabel({
        id: p.id,
        display_name: p.display_name,
        email: p.email,
        role: p.role,
        avatar_url: p.avatar_url,
        phone: p.phone ?? null,
        tutor_name: p.tutor_name,
        tutor_school: p.tutor_school,
      })
    : "用户";
  const unread = conv.unread_count_admin ?? 0;
  const isVip = isVipParent(p as Profile | null);
  const roleBadge = getRoleBadgeStyle(p?.role ?? "parent", isVip);
  const statusLabel = getCsDisplayStatus(conv.cs_status, unread);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full gap-3 border-b border-gray-100 px-3 py-3 text-left transition-colors active:bg-gray-50",
        active && "bg-[#E8FFF3]/80",
        unread > 0 && !active && "bg-[#FFFDE7]/60"
      )}
    >
      <div className="relative">
        <CsRoleAvatar
          role={p?.role}
          src={p?.avatar_url}
          alt={name}
          size={48}
          isVip={isVip}
        />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span
            className={cn(
              "truncate text-[15px] text-[#1a1a1a]",
              unread > 0 && "font-semibold"
            )}
          >
            {name}
          </span>
          {conv.last_message_at && (
            <span className="shrink-0 text-[10px] text-gray-400">
              {formatDistanceToNow(new Date(conv.last_message_at), {
                addSuffix: true,
                locale: zhCN,
              })}
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span
            className={cn(
              "rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
              roleBadge.className
            )}
          >
            {roleBadge.label}
          </span>
          <span
            className={cn(
              "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
              statusLabel === "待回复"
                ? "bg-red-50 text-red-600"
                : statusLabel === "待处理"
                  ? "bg-amber-50 text-amber-700"
                  : statusLabel === "已完成"
                    ? "bg-gray-100 text-gray-500"
                    : "bg-[#E8FFF3] text-[#009A59]"
            )}
          >
            {statusLabel}
          </span>
        </div>
        {conv.request_title && (
          <p className="mt-0.5 truncate text-[11px] text-[#00BE6E]">
            {conv.request_title}
          </p>
        )}
        <p className="mt-0.5 truncate text-xs text-gray-500">
          {conv.last_message || conv.summary || "暂无消息"}
        </p>
      </div>
    </button>
  );
}

export const CsConversationItem = memo(CsConversationItemComponent);
