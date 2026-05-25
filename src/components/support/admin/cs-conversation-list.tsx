"use client";

import { MessageCirclePlus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NetworkFallback } from "@/components/common/network-fallback";
import { CsConversationItem, type CsConversationRow } from "@/components/support/admin/cs-conversation-item";
import { cn } from "@/lib/utils";
import type { CsQueueStatus } from "@/types/platform";

interface CsConversationListProps {
  list: CsConversationRow[];
  loading: boolean;
  failed: boolean;
  activeId: string | null;
  search: string;
  roleFilter: string;
  statusFilter: string;
  onSearchChange: (v: string) => void;
  onRoleFilter: (v: string) => void;
  onStatusFilter: (v: string) => void;
  onSelect: (id: string) => void;
  onRetry: () => void;
  onNewChat?: () => void;
  className?: string;
}

const ROLE_TABS = [
  { id: "all", label: "全部" },
  { id: "parent", label: "家长" },
  { id: "tutor", label: "大学生" },
] as const;

const STATUS_TABS: { id: string; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "pending", label: "待处理" },
  { id: "replied", label: "已跟进" },
  { id: "completed", label: "已完成" },
];

export function CsConversationList({
  list,
  loading,
  failed,
  activeId,
  search,
  roleFilter,
  statusFilter,
  onSearchChange,
  onRoleFilter,
  onStatusFilter,
  onSelect,
  onRetry,
  onNewChat,
  className,
}: CsConversationListProps) {
  return (
    <div
      className={cn(
        "flex w-full max-w-[340px] shrink-0 flex-col border-r border-gray-200 bg-white",
        className
      )}
    >
      <div className="border-b px-3 py-3 safe-area-pt md:safe-area-pt-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#1a1a1a]">客服工作台</h2>
            <p className="text-[11px] text-gray-400">可联系任意注册用户</p>
          </div>
          {onNewChat && (
            <button
              type="button"
              onClick={onNewChat}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-[#00BE6E] px-2.5 py-1.5 text-xs font-semibold text-white active:scale-95"
            >
              <MessageCirclePlus className="h-3.5 w-3.5" />
              联系用户
            </button>
          )}
        </div>
        <div className="relative mt-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            className="min-h-[40px] rounded-xl border-gray-200 bg-gray-50 pl-9 text-sm"
            placeholder="搜索昵称 / 需求标题"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <div className="mt-2 flex gap-1 overflow-x-auto scrollbar-hide">
          {ROLE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onRoleFilter(t.id)}
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium",
                roleFilter === t.id
                  ? "bg-[#E8FFF3] text-[#009A59]"
                  : "text-gray-500 active:bg-gray-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="mt-1 flex gap-1 overflow-x-auto scrollbar-hide">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onStatusFilter(t.id)}
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium",
                statusFilter === t.id
                  ? "bg-gray-200 text-gray-800"
                  : "text-gray-500 active:bg-gray-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        {loading && (
          <div className="space-y-0 p-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="mb-2 flex gap-3 rounded-xl p-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
                  <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        )}
        {failed && !loading && (
          <div className="p-4">
            <NetworkFallback compact onRetry={onRetry} />
          </div>
        )}
        {!loading && !failed && list.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-400">暂无会话</p>
        )}
        {!loading &&
          list.map((conv) => (
            <CsConversationItem
              key={conv.id}
              conv={conv}
              active={activeId === conv.id}
              onSelect={() => onSelect(conv.id)}
            />
          ))}
      </div>
    </div>
  );
}
