"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { SupportChatPanel } from "@/components/support/support-chat-panel";
import {
  adminSelfParticipant,
  profileToParticipant,
} from "@/lib/chat/chat-participant";
import { CsStatsBar } from "@/components/support/admin/cs-stats-bar";
import { CsConversationList } from "@/components/support/admin/cs-conversation-list";
import { CsUserPicker } from "@/components/support/admin/cs-user-picker";
import type { CsConversationRow } from "@/components/support/admin/cs-conversation-item";
import { CsChatHeader } from "@/components/support/admin/cs-chat-header";
import {
  CsUserContactCard,
  type CsUserContact,
} from "@/components/support/admin/cs-user-contact-card";
import {
  CsOrderContextCard,
  type CsContextPayload,
} from "@/components/support/admin/cs-order-context-card";
import { CsMembershipActions } from "@/components/support/admin/cs-membership-actions";
import { CsDeskCollectStrip } from "@/components/admin/cs-desk-collect-strip";
import { CsMobileContextPanel } from "@/components/support/admin/cs-mobile-context-panel";
import { ORDER_STATUS_LABEL } from "@/lib/support/cs-ui";
import { isMembershipUpgradeConversation } from "@/lib/platform/membership-upgrade";
import { MobileTopBar } from "@/components/layout/mobile-top-bar";
import { PullToRefresh } from "@/components/layout/pull-to-refresh";
import { safeFetchJson } from "@/lib/api/request";
import { cn } from "@/lib/utils";
import type { CsQueueStatus } from "@/types/platform";
import type { Profile } from "@/types/database";
import { Box } from "@/components/ui/box";

export function AdminSupportDesk() {
  const { user, profile } = useUser();
  const { refreshUnread } = useUnreadMessages();
  const [list, setList] = useState<CsConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ctx, setCtx] = useState<CsContextPayload | null>(null);
  const [userContact, setUserContact] = useState<CsUserContact | null>(null);
  const [ctxLoading, setCtxLoading] = useState(false);
  const [tutorProfileId, setTutorProfileId] = useState<string | null>(null);
  const [userPickerOpen, setUserPickerOpen] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setFailed(false);
      }
      const params = new URLSearchParams();
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "all") params.set("csStatus", statusFilter);
      if (search.trim()) params.set("q", search.trim());

      const { data, error } = await safeFetchJson<{ conversations: CsConversationRow[] }>(
        `/api/admin/support/conversations?${params}`,
        undefined,
        { label: "加载会话", timeoutMs: 8000, retries: 1 }
      );
      if (error && !silent) {
        setFailed(true);
        setList([]);
      } else if (data) {
        setList(data.conversations ?? []);
        setFailed(false);
      }
      if (!silent) setLoading(false);
    },
    [roleFilter, statusFilter, search]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void load(false);
    }, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 15000);
    return () => clearInterval(t);
  }, [load]);

  const active = list.find((c) => c.id === activeId) ?? null;
  const showMobileChat = Boolean(active?.chat_id && user);

  const loadContext = useCallback(async (convId: string) => {
    setCtxLoading(true);
    const { data, error } = await safeFetchJson<{
      conversation: CsContextPayload["conversation"];
      request: CsContextPayload["request"];
      order: CsContextPayload["order"];
      tutor: { id: string } | null;
      profile: {
        email?: string | null;
        phone?: string | null;
        wechat?: string | null;
        qq?: string | null;
        display_name?: string | null;
      } | null;
    }>(`/api/admin/support/conversations/${convId}/context`, undefined, {
      label: "加载会话详情",
      timeoutMs: 8000,
    });
    if (!error && data) {
      setCtx({
        conversation: data.conversation,
        request: data.request,
        order: data.order,
      });
      setTutorProfileId(data.tutor?.id ?? null);
      const p = data.profile;
      setUserContact(
        p
          ? {
              email: p.email,
              phone: p.phone,
              wechat: p.wechat,
              qq: p.qq,
              displayName: p.display_name,
            }
          : null
      );
    } else {
      setCtx(null);
      setTutorProfileId(null);
      setUserContact(null);
    }
    setCtxLoading(false);
  }, []);

  useEffect(() => {
    if (!activeId) {
      setCtx(null);
      setTutorProfileId(null);
      setUserContact(null);
      return;
    }
    void loadContext(activeId);
  }, [activeId, loadContext]);

  const setStatus = async (id: string, csStatus: CsQueueStatus) => {
    await fetch(`/api/admin/support/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csStatus }),
    });
    void load(true);
    if (activeId === id) void loadContext(id);
  };

  const onConversationRead = useCallback(() => {
    void load(true);
    void refreshUnread();
  }, [load, refreshUnread]);

  const activeProfile = active?.profiles ?? null;
  const requestId = active?.related_request_id ?? null;

  const mobileContextSummary = useMemo(() => {
    if (!ctx) return null;
    const parts: string[] = [];
    if (ctx.request) {
      const g = ctx.request.child_gender ? ` · ${ctx.request.child_gender}` : "";
      parts.push(`${ctx.request.subject} · ${ctx.request.grade}${g}`);
    }
    if (ctx.order?.status) {
      parts.push(`订单：${ORDER_STATUS_LABEL[ctx.order.status] ?? ctx.order.status}`);
    }
    return parts.length > 0 ? parts.join(" · ") : "需求与订单信息";
  }, [ctx]);

  const mobileContextBlocks = ctx ? (
    <>
      <CsUserContactCard contact={userContact} className="border-0 shadow-none" />
      <CsOrderContextCard ctx={ctx} loading={ctxLoading} />
      {isMembershipUpgradeConversation(ctx.conversation) && active && (
        <CsMembershipActions
          conversationId={active.id}
          paymentStatus={ctx.conversation.payment_status}
          onConfirmed={() => {
            void load(true);
            void loadContext(active.id);
          }}
        />
      )}
      {!isMembershipUpgradeConversation(ctx.conversation) &&
        ctx.conversation.intent !== "general" &&
        active && (
          <CsDeskCollectStrip
            ticketId={active.id}
            paymentStatus={ctx.conversation.payment_status}
            matchAmount={ctx.conversation.match_amount}
            canOperate={Boolean(active.related_tutor_id || tutorProfileId)}
            onDone={() => {
              void load(true);
              void loadContext(active.id);
            }}
          />
        )}
    </>
  ) : ctxLoading ? (
    <CsOrderContextCard ctx={null} loading />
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
        hideHeader
        fixedComposer
        onRead={onConversationRead}
        selfParticipant={adminSelfParticipant(user.id)}
        peerParticipant={profileToParticipant(activeProfile as Profile | null)}
      />
    ) : null;

  const headerProps = active
    ? {
        profile: activeProfile as Profile | null,
        csStatus: active.cs_status,
        unreadAdmin: active.unread_count_admin ?? 0,
        paymentStatus:
          ctx?.conversation.payment_status ?? active.payment_status ?? undefined,
        requestId,
        tutorProfileId,
        onMarkReplied: () => void setStatus(active.id, "replied"),
        onMarkCompleted: () => void setStatus(active.id, "completed"),
      }
    : null;

  const chatColumn =
    active?.chat_id && user && headerProps ? (
      <Box className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#f5f6f8]">
        <CsChatHeader {...headerProps} className="hidden md:block" />
        {ctx?.conversation && (
          <CsDeskCollectStrip
            ticketId={active.id}
            paymentStatus={ctx.conversation.payment_status}
            matchAmount={ctx.conversation.match_amount}
            canOperate={Boolean(active.related_tutor_id || tutorProfileId)}
            onDone={() => {
              void load(true);
              void loadContext(active.id);
            }}
          />
        )}
        <CsUserContactCard contact={userContact} className="hidden md:block" />
        <CsOrderContextCard ctx={ctx} loading={ctxLoading} />
        {ctx && isMembershipUpgradeConversation(ctx.conversation) && active && (
          <CsMembershipActions
            conversationId={active.id}
            paymentStatus={ctx.conversation.payment_status}
            onConfirmed={() => {
              void load(true);
              void loadContext(active.id);
            }}
          />
        )}
        {ctx &&
          active &&
          !isMembershipUpgradeConversation(ctx.conversation) &&
          ctx.conversation.intent !== "general" && (
            <CsDeskCollectStrip
              ticketId={active.id}
              paymentStatus={ctx.conversation.payment_status}
              matchAmount={ctx.conversation.match_amount}
              canOperate={Boolean(active.related_tutor_id || tutorProfileId)}
              onDone={() => {
                void load(true);
                void loadContext(active.id);
              }}
            />
          )}
        <Box className="flex min-h-0 flex-1 flex-col">{chatPanel}</Box>
      </Box>
    ) : (
      <Box className="hidden min-h-0 flex-1 flex-col items-center justify-center bg-[#f5f6f8] text-sm text-gray-400 md:flex">
        <p>选择左侧会话开始处理</p>
        <p className="mt-1 text-xs text-gray-300">支持搜姓名、手机、学校，或点「联系用户」主动发消息</p>
      </Box>
    );

  return (
    <Box className="flex h-dvh min-h-0 flex-col overflow-hidden bg-[#f0f1f3]">
      <CsUserPicker
        open={userPickerOpen}
        onOpenChange={setUserPickerOpen}
        onConversationReady={(conversationId) => {
          setActiveId(conversationId);
          void load(true);
        }}
      />
      <CsStatsBar />

      <Box className="flex min-h-0 flex-1 overflow-hidden">
        <PullToRefresh
          onRefresh={() => load(true)}
          className={cn(
            "flex min-h-0 w-full flex-col border-r bg-white md:w-80 lg:w-96",
            showMobileChat && "hidden md:flex"
          )}
          scrollClassName="flex min-h-0 flex-1 flex-col"
        >
          <CsConversationList
            list={list}
            loading={loading}
            failed={failed}
            activeId={activeId}
            search={search}
            roleFilter={roleFilter}
            statusFilter={statusFilter}
            onSearchChange={setSearch}
            onRoleFilter={setRoleFilter}
            onStatusFilter={setStatusFilter}
            onSelect={setActiveId}
            onRetry={() => void load(false)}
            onNewChat={() => setUserPickerOpen(true)}
            className="flex min-h-0 flex-1 flex-col border-0 w-full"
          />
        </PullToRefresh>

        <Box className="hidden min-h-0 min-w-0 flex-1 md:flex">{chatColumn}</Box>

        {showMobileChat && active && headerProps && (
          <Box className="fixed inset-0 z-50 flex min-h-0 flex-col bg-[#f5f6f8] md:hidden">
            <MobileTopBar
              title={activeProfile?.display_name || "用户咨询"}
              subtitle={active.intent}
              onBack={() => setActiveId(null)}
            />
            <CsChatHeader {...headerProps} className="md:hidden" />
            <CsMobileContextPanel summary={mobileContextSummary}>
              {mobileContextBlocks}
            </CsMobileContextPanel>
            <Box className="flex min-h-0 flex-1 flex-col">{chatPanel}</Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}
