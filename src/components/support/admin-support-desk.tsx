"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import Image from "next/image";
import { useUser } from "@/hooks/use-user";
import { SupportChatPanel } from "@/components/support/support-chat-panel";
import { MobileTopBar } from "@/components/layout/mobile-top-bar";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CsQueueStatus } from "@/types/platform";
import { Box } from "@/components/ui/box";

type ConvRow = {
  id: string;
  user_id: string;
  chat_id: string | null;
  cs_status: CsQueueStatus;
  last_message: string | null;
  last_message_at: string | null;
  unread_count_admin: number;
  intent: string;
  profiles: {
    id: string;
    display_name: string | null;
    avatar_url: string | null;
    role: string;
    email: string | null;
  } | null;
};

const ROLE_LABEL: Record<string, string> = {
  parent: "家长",
  tutor: "大学生",
};

const STATUS_LABEL: Record<CsQueueStatus, string> = {
  pending: "待处理",
  replied: "已回复",
  completed: "已完成",
};

export function AdminSupportDesk() {
  const { user, profile } = useUser();
  const [list, setList] = useState<ConvRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "all") params.set("csStatus", statusFilter);
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/admin/support/conversations?${params}`);
      const data = await res.json();
      setList(data.conversations ?? []);
    } catch {
      if (!silent) setList([]);
    }
    if (!silent) setLoading(false);
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    void load(false);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 15000);
    return () => clearInterval(t);
  }, [load]);

  const active = list.find((c) => c.id === activeId);
  const showMobileChat = Boolean(active?.chat_id && user);

  const setStatus = async (id: string, csStatus: CsQueueStatus) => {
    await fetch(`/api/admin/support/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csStatus }),
    });
    void load();
  };

  const statusToolbar = active ? (
    <Box className="flex shrink-0 flex-wrap gap-1 border-b bg-white px-2 py-2 sm:px-4">
      {(["pending", "replied", "completed"] as CsQueueStatus[]).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => void setStatus(active.id, s)}
          className={cn(
            "min-h-[36px] rounded-lg px-3 py-1.5 text-xs sm:min-h-0",
            active.cs_status === s
              ? "bg-[#00BE6E] text-white"
              : "bg-gray-100 text-gray-600 active:bg-gray-200"
          )}
        >
          {STATUS_LABEL[s]}
        </button>
      ))}
    </Box>
  ) : null;

  const chatPanel =
    active?.chat_id && user ? (
      <SupportChatPanel
        key={active.chat_id}
        chatId={active.chat_id}
        conversationId={active.id}
        currentUserId={user.id}
        currentUserRole={profile?.role ?? "admin"}
        isAdminDesk
        headerTitle={active.profiles?.display_name || "用户咨询"}
        headerSubtitle={`${ROLE_LABEL[active.profiles?.role ?? ""]} · ${active.intent}`}
        hideHeaderOnMobile
        fixedComposer
      />
    ) : null;

  return (
    <Box className="flex h-dvh min-h-0 overflow-hidden bg-white md:h-[calc(100vh-10rem)] md:min-h-[480px] md:rounded-xl md:border md:shadow-card">
      {/* 左侧会话列表：移动端未选会话时全屏 */}
      <Box
        className={cn(
          "flex w-full flex-col border-r md:w-80 lg:w-96 shrink-0",
          showMobileChat && "hidden md:flex"
        )}
      >
        <Box className="border-b px-3 py-3 safe-area-pt md:safe-area-pt-0">
          <h2 className="font-bold text-boss-dark">客服工作台</h2>
          <p className="text-xs text-gray-400">用户 ↔ 平台客服</p>
          <Input
            className="mt-2 min-h-[44px] text-base sm:min-h-0 sm:text-sm"
            placeholder="搜索昵称 / 邮箱"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void load(false)}
          />
          <Box className="mt-2 flex flex-wrap gap-1.5">
            {(["all", "parent", "tutor"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={cn(
                  "min-h-[32px] rounded-lg px-2.5 py-1 text-xs",
                  roleFilter === r ? "bg-[#E8FFF3] text-[#00A35C]" : "text-gray-500 active:bg-gray-50"
                )}
              >
                {r === "all" ? "全部" : ROLE_LABEL[r]}
              </button>
            ))}
          </Box>
          <Box className="mt-1.5 flex flex-wrap gap-1.5">
            {(["all", "pending", "replied", "completed"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "min-h-[32px] rounded-lg px-2.5 py-1 text-xs",
                  statusFilter === s ? "bg-slate-200 text-slate-800" : "text-gray-500 active:bg-gray-50"
                )}
              >
                {s === "all" ? "全部状态" : STATUS_LABEL[s]}
              </button>
            ))}
          </Box>
        </Box>

        <Box className="flex-1 overflow-y-auto overscroll-contain">
          {loading && (
            <p className="p-4 text-center text-sm text-gray-400">加载中…</p>
          )}
          {!loading && list.length === 0 && (
            <p className="p-6 text-center text-sm text-gray-400">暂无会话</p>
          )}
          {list.map((conv) => {
            const p = conv.profiles;
            const name = p?.display_name || p?.email || conv.user_id.slice(0, 8);
            const unread = conv.unread_count_admin ?? 0;
            const isActive = activeId === conv.id;

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveId(conv.id)}
                className={cn(
                  "flex w-full gap-3 border-b px-3 py-3.5 text-left transition-colors active:bg-gray-100",
                  isActive && "bg-[#E8FFF3]/60",
                  unread > 0 && !isActive && "bg-amber-50/50"
                )}
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-gray-100">
                  {p?.avatar_url ? (
                    <Image src={p.avatar_url} alt="" fill className="object-cover" sizes="44px" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-sm font-medium text-[#00A35C]">
                      {name.slice(0, 1)}
                    </span>
                  )}
                  {unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                      {unread > 99 ? "99+" : unread}
                    </span>
                  )}
                </div>
                <Box className="min-w-0 flex-1">
                  <Box className="flex items-center justify-between gap-1">
                    <span className={cn("truncate text-sm", unread > 0 && "font-semibold")}>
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
                  </Box>
                  <Box className="mt-0.5 flex flex-wrap items-center gap-1">
                    <Badge variant="outline" className="text-[10px] px-1 py-0">
                      {ROLE_LABEL[p?.role ?? ""] ?? "用户"}
                    </Badge>
                    <Badge variant="gray" className="text-[10px] px-1 py-0">
                      {STATUS_LABEL[conv.cs_status] ?? conv.cs_status}
                    </Badge>
                  </Box>
                  <p className="mt-1 truncate text-xs text-gray-500">
                    {conv.last_message || "暂无消息"}
                  </p>
                </Box>
              </button>
            );
          })}
        </Box>
      </Box>

      {/* 桌面端右侧聊天 */}
      <Box className="hidden min-w-0 flex-1 flex-col md:flex">
        {active?.chat_id && user ? (
          <>
            <Box className="hidden items-center justify-between border-b px-4 py-2 bg-white md:flex">
              <Box>
                <p className="font-medium text-sm">
                  {active.profiles?.display_name || active.user_id}
                </p>
                <p className="text-xs text-gray-400">{ROLE_LABEL[active.profiles?.role ?? ""]}</p>
              </Box>
              <Box className="flex gap-1">
                {(["pending", "replied", "completed"] as CsQueueStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void setStatus(active.id, s)}
                    className={cn(
                      "rounded px-2 py-1 text-xs",
                      active.cs_status === s
                        ? "bg-[#00BE6E] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    )}
                  >
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </Box>
            </Box>
            <Box className="flex-1 min-h-0">{chatPanel}</Box>
          </>
        ) : (
          <Box className="flex flex-1 items-center justify-center text-gray-400 text-sm">
            选择左侧会话开始处理
          </Box>
        )}
      </Box>

      {/* 移动端：全屏聊天（类微信） */}
      {showMobileChat && active && (
        <Box className="fixed inset-0 z-50 flex min-h-0 flex-col bg-[#f5f6f8] md:hidden">
          <MobileTopBar
            title={active.profiles?.display_name || "用户咨询"}
            subtitle={ROLE_LABEL[active.profiles?.role ?? ""]}
            onBack={() => setActiveId(null)}
          />
          {statusToolbar}
          <Box className="flex min-h-0 flex-1 flex-col">{chatPanel}</Box>
        </Box>
      )}
    </Box>
  );
}
