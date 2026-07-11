"use client";

import Link from "next/link";
import {
  FileText,
  GraduationCap,
  CheckCircle2,
  ShoppingBag,
  Ban,
  MoreHorizontal,
} from "lucide-react";
import { CsRoleAvatar } from "@/components/support/cs-role-avatar";
import { getRoleBadgeStyle, getCsDisplayStatus } from "@/lib/support/cs-ui";
import { isVipParent } from "@/lib/platform/membership";
import { adminSearchPrimaryLabel } from "@/lib/admin/search-profiles";
import type { Profile } from "@/types/database";
import type { CsQueueStatus } from "@/types/platform";
import type { ManualPaymentStatus } from "@/types/platform";
import { cn } from "@/lib/utils";
import { PAYMENT_STATUS_LABEL } from "@/lib/support/cs-ui";

interface CsChatHeaderProps {
  profile: (Pick<
    Profile,
    "id" | "display_name" | "avatar_url" | "role" | "email" | "parent_membership" | "vip_expires_at" | "is_banned" | "phone"
  > & {
    tutor_name?: string | null;
    tutor_school?: string | null;
  }) | null;
  csStatus: CsQueueStatus;
  unreadAdmin: number;
  paymentStatus?: ManualPaymentStatus | string | null;
  requestId?: string | null;
  tutorProfileId?: string | null;
  onMarkCompleted?: () => void;
  onMarkReplied?: () => void;
  className?: string;
}

export function CsChatHeader({
  profile,
  csStatus,
  unreadAdmin,
  paymentStatus = "none",
  requestId,
  tutorProfileId,
  onMarkCompleted,
  onMarkReplied,
  className,
}: CsChatHeaderProps) {
  const name = profile
    ? adminSearchPrimaryLabel({
        id: profile.id,
        display_name: profile.display_name,
        email: profile.email,
        role: profile.role,
        avatar_url: profile.avatar_url,
        phone: profile.phone ?? null,
        tutor_name: profile.tutor_name,
        tutor_school: profile.tutor_school,
      })
    : "用户";
  const nameHint =
    profile?.tutor_name &&
    profile.display_name &&
    profile.tutor_name.trim() !== profile.display_name.trim()
      ? `账号昵称 ${profile.display_name}${profile.phone ? ` · ${profile.phone}` : ""}`
      : profile?.phone || null;
  const isVip = isVipParent(profile as Profile | null);
  const roleBadge = getRoleBadgeStyle(profile?.role ?? "parent", isVip);
  const statusLabel = getCsDisplayStatus(csStatus, unreadAdmin);
  const payLabel =
    PAYMENT_STATUS_LABEL[paymentStatus as ManualPaymentStatus] ??
    PAYMENT_STATUS_LABEL.none;

  const actions = [
    requestId && {
      icon: FileText,
      label: "需求",
      href: `/requests/${requestId}`,
    },
    tutorProfileId && {
      icon: GraduationCap,
      label: "学生",
      href: `/tutors/${tutorProfileId}`,
    },
  ].filter(Boolean) as { icon: typeof FileText; label: string; href: string }[];

  return (
    <header
      className={cn(
        "sticky top-0 z-10 flex shrink-0 flex-col border-b bg-white shadow-sm",
        className
      )}
    >
      <div className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
        <CsRoleAvatar
          role={profile?.role}
          src={profile?.avatar_url}
          alt={name}
          size={44}
          isVip={isVip}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate text-base font-bold text-[#1a1a1a]">{name}</h3>
            <span
              className={cn(
                "rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
                roleBadge.className
              )}
            >
              {roleBadge.label}
            </span>
            <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">
              {statusLabel}
            </span>
          </div>
          {nameHint && (
            <p className="mt-0.5 truncate text-[10px] text-gray-400">{nameHint}</p>
          )}
          <p className="mt-0.5 text-xs text-[#00BE6E]">{payLabel}</p>
          {profile?.is_banned && (
            <p className="text-[10px] text-red-500">已拉黑</p>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-t px-3 py-2 scrollbar-hide sm:px-4">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <Link
              key={a.href}
              href={a.href}
              target="_blank"
              className="flex shrink-0 items-center gap-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 active:bg-gray-100"
            >
              <Icon className="h-3.5 w-3.5 text-[#00BE6E]" />
              {a.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMarkReplied}
          className="flex shrink-0 items-center gap-1 rounded-xl border border-[#00BE6E]/30 bg-[#E8FFF3] px-3 py-1.5 text-xs font-medium text-[#009A59]"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          已跟进
        </button>
        <button
          type="button"
          onClick={onMarkCompleted}
          className="flex shrink-0 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          已完成
        </button>
        {requestId && (
          <Link
            href={`/admin?tab=orders`}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            订单
          </Link>
        )}
        <button
          type="button"
          title="拉黑需联系技术开通接口"
          className="flex shrink-0 items-center gap-1 rounded-xl border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 opacity-60"
          disabled
        >
          <Ban className="h-3.5 w-3.5" />
          拉黑
        </button>
        <span className="flex shrink-0 items-center px-1 text-gray-300">
          <MoreHorizontal className="h-4 w-4" />
        </span>
      </div>
    </header>
  );
}
