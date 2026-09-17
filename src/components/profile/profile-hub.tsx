"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  MessageCircle,
  FileText,
  GraduationCap,
  Crown,
  Shield,
  ClipboardList,
  ChevronRight,
  Settings,
  Search,
  Users,
  Package,
  Building2,
  Sparkles,
  Briefcase,
} from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useTutorResumeStatus } from "@/hooks/use-tutor-resume-status";
import { TutorResumeReviewBadge } from "@/components/tutor/tutor-resume-review-status";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { UnreadBadge } from "@/components/common/unread-badge";
import { isVipParent, isOrgVerifiedParent, isOrgAccountParent, getMembershipLabel, getProfileDisplayName } from "@/lib/platform/membership";
import { NetworkFallback } from "@/components/common/network-fallback";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { EmergencyCallButton } from "@/components/safety/emergency-call-button";
import { cn } from "@/lib/utils";
import { normalizeUnreadCount } from "@/lib/unread/normalize-count";
import { CUSTOMER_SERVICE_PHONE_LINES } from "@/lib/constants/customer-service";
import { XIAO_YOU_NAME } from "@/lib/constants/ai";
import type { LucideIcon } from "lucide-react";

type MenuItem = {
  href: string;
  label: string;
  desc?: string;
  icon: LucideIcon;
  highlight?: boolean;
};

function MenuCard({
  item,
  badge,
  trailing,
}: {
  item: MenuItem;
  badge?: number;
  trailing?: ReactNode;
}) {
  const Icon = item.icon;
  const badgeCount = normalizeUnreadCount(badge);

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-white p-4 shadow-card active:bg-gray-50",
        item.highlight && "border-[#00BE6E]/30 bg-[#E8FFF3]/30"
      )}
    >
      <div
        className={cn(
          "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          item.highlight ? "bg-[#00BE6E] text-white" : "bg-gray-100 text-gray-600"
        )}
      >
        <Icon className="h-5 w-5" />
        {badgeCount > 0 && (
          <UnreadBadge count={badgeCount} className="-right-0.5 -top-0.5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-boss-dark">{item.label}</p>
          {trailing}
        </div>
        {item.desc && <p className="mt-0.5 text-xs text-gray-500">{item.desc}</p>}
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
    </Link>
  );
}

export function ProfileHub() {
  const { user, profile, authLoading, profileLoading, profileError, refreshProfile } =
    useUser();
  const { tutorProfile, reviewLabel } = useTutorResumeStatus();
  const {
    parentApplicationsUnread: parentApplicationsUnreadRaw,
    refreshUnread,
  } = useUnreadMessages();
  const parentApplicationsUnread = normalizeUnreadCount(
    parentApplicationsUnreadRaw
  );
  const [pendingReviewCount, setPendingReviewCount] = useState(0);

  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    if (!user || profile?.role !== "parent" || !isVipParent(profile)) {
      setPendingReviewCount(0);
      return;
    }
    void fetch("/api/parent/orders", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setPendingReviewCount(d.pendingReviewCount ?? 0))
      .catch(() => setPendingReviewCount(0));
  }, [user, profile]);

  if (authLoading || profileLoading) {
    return (
      <div className="page-container">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (user && profileError && !profile) {
    return (
      <div className="page-container py-8">
        <NetworkFallback
          description={profileError}
          onRetry={() => void refreshProfile()}
        />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="page-container py-16 text-center text-gray-500">
        <Link href="/auth/login" className="text-[#00BE6E] font-medium">
          登录后查看个人中心
        </Link>
      </div>
    );
  }

  const isVip = isVipParent(profile);
  const isOrgVerified = isOrgVerifiedParent(profile);
  const isOrgAccount = isOrgAccountParent(profile);
  const orgPending = profile.org_cert_status === "pending";
  const orgRejected = profile.org_cert_status === "rejected";
  const displayName = getProfileDisplayName(profile);

  const serviceItems: MenuItem[] = [
    {
      href: "/messages",
      label: "我的消息",
      desc: "平台客服 · 撮合沟通",
      icon: MessageCircle,
      highlight: true,
    },
  ];

  if (profile.role === "parent" && isOrgAccount) {
    serviceItems.push(
      {
        href: "/parent",
        label: "机构工作台",
        desc: isOrgVerified
          ? "发布招聘与面向家长的服务"
          : orgPending
            ? "认证审核中，通过后可发布"
            : "完善认证后可发布信息",
        icon: Briefcase,
        highlight: true,
      },
      ...(isOrgVerified
        ? [
            {
              href: "/requests/new?audience=parent",
              label: "面向家长发布",
              desc: "班课/托管等，家长可在「找机构」看到",
              icon: Building2,
            },
          ]
        : orgRejected
          ? [
              {
                href: "/parent/org-cert",
                label: "重新提交认证",
                desc: "上次未通过，可重新上传材料",
                icon: Building2,
                highlight: true,
              },
            ]
          : []),
      {
        href: "/my-requests",
        label: "我发布的信息",
        desc: "查看审核状态与收到的投递",
        icon: ClipboardList,
        highlight: parentApplicationsUnread > 0,
      }
    );
  } else if (profile.role === "parent") {
    serviceItems.push(
      {
        href: "/requests/new",
        label: "发布需求",
        desc: "发布学习需求等待投递",
        icon: FileText,
      },
      {
        href: "/my-requests",
        label: "我的需求",
        desc: "查看已发布的需求与收到的简历",
        icon: ClipboardList,
        highlight: parentApplicationsUnread > 0,
      },
      {
        href: "/membership",
        label: isVip ? "VIP 会员" : "升级 VIP",
        desc: getMembershipLabel(profile.parent_membership),
        icon: Crown,
        highlight: !isVip,
      },
      {
        href: "/parent/org-cert",
        label: "机构认证",
        desc: orgPending
          ? "材料审核中"
          : profile.org_cert_status === "rejected"
            ? "审核未通过，可重新提交"
            : "上传营业执照与授权书",
        icon: Building2,
        highlight: profile.org_cert_status === "rejected",
      },
      ...(isVip
        ? [
            {
              href: "/my-orders",
              label: "我的订单",
              desc: "结课后为学习伙伴评分",
              icon: Package,
              highlight: pendingReviewCount > 0,
            },
          ]
        : [])
    );
    serviceItems.push({
      href: "/tutors",
      label: "辅导",
      desc: "找大学生或找机构",
      icon: Search,
    });
    if (!isVip) {
      serviceItems.push({
        href: "/my-interested-tutors",
        label: "对我感兴趣",
        desc: "查看互动过的大学生",
        icon: Users,
      });
    }
  }

  if (profile.role === "tutor") {
    serviceItems.push(
      {
        href: "/ai",
        label: XIAO_YOU_NAME,
        desc: "接单后可生成教案，结课结算后暂停",
        icon: Sparkles,
        highlight: true,
      },
      {
        href: "/tutor/edit",
        label: "我的简历",
        desc: tutorProfile
          ? `当前状态：${reviewLabel}`
          : "查看审核状态并编辑资料",
        icon: GraduationCap,
      },
      {
        href: "/tutor/verify",
        label: "学生认证",
        icon: Shield,
      },
      {
        href: "/requests",
        label: "找需求投递",
        desc: "浏览家长发布的需求",
        icon: Search,
      }
    );
  }

  if (profile.role === "admin") {
    serviceItems.push({
      href: "/admin",
      label: "管理后台",
      icon: Settings,
      highlight: true,
    });
  }

  const helpItems: MenuItem[] = [
    {
      href: "/policies/safety-notice",
      label: "安全须知",
      desc: "违规处理与举报",
      icon: Shield,
    },
    {
      href: "/profile/settings",
      label: "账号设置",
      desc: "昵称、联系方式",
      icon: Settings,
    },
  ];

  return (
    <div className="page-container mx-auto max-w-lg pb-8 md:max-w-2xl">
      <div className="mb-6 flex items-center gap-4 rounded-2xl border bg-gradient-to-br from-[#E8FFF3] to-white p-5 shadow-card">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#E8FFF3] shadow-sm">
          {profile.avatar_url ? (
            <Image src={profile.avatar_url} alt="" fill className="object-cover" sizes="64px" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-xl font-bold text-[#00A35C]">
              {displayName.slice(0, 1)}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-boss-dark">{displayName}</p>
          <p className="text-sm text-gray-500">
            {isOrgAccount
              ? isOrgVerified
                ? "认证机构"
                : orgPending
                  ? "机构认证审核中"
                  : orgRejected
                    ? "机构认证未通过"
                    : "机构账号"
              : profile.role === "parent"
                ? getMembershipLabel(profile.parent_membership)
                : profile.role === "tutor"
                  ? "学习伙伴"
                  : "管理员"}
          </p>
          {profile.role === "parent" && (
            <div className="mt-1 flex flex-wrap gap-1">
              {isVip && !isOrgAccount && (
                <span className="inline-block rounded-full bg-[#00BE6E] px-2 py-0.5 text-[10px] font-medium text-white">
                  VIP
                </span>
              )}
              {isOrgVerified && (
                <span className="inline-block rounded-full bg-[#1a56db] px-2 py-0.5 text-[10px] font-medium text-white">
                  机构认证
                </span>
              )}
              {orgPending && !isOrgVerified && (
                <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                  机构认证审核中
                </span>
              )}
              {orgRejected && !isOrgVerified && (
                <span className="inline-block rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700">
                  认证未通过
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="mb-2 text-xs font-medium text-gray-400 px-1">常用服务</p>
      <div className="space-y-2.5 mb-6">
        {serviceItems.map((item) => (
          <MenuCard
            key={item.href + item.label}
            item={item}
            badge={
              item.href === "/my-requests"
                ? parentApplicationsUnread
                : item.href === "/my-orders"
                  ? pendingReviewCount
                  : undefined
            }
            trailing={
              item.href === "/tutor/edit" ? (
                <TutorResumeReviewBadge profile={tutorProfile} />
              ) : undefined
            }
          />
        ))}
      </div>

      {profile.role === "tutor" && (
        <>
          <p className="mb-2 text-xs font-medium text-gray-400 px-1">安全</p>
          <div className="mb-6 rounded-xl border border-red-100 bg-red-50/40 p-4">
            <EmergencyCallButton />
          </div>
        </>
      )}

      <p className="mb-2 text-xs font-medium text-gray-400 px-1">更多</p>
      <div className="space-y-2.5">
        {helpItems.map((item) => (
          <MenuCard key={item.href} item={item} />
        ))}
      </div>

      <footer className="mt-8 px-1 pb-2 md:hidden">
        {CUSTOMER_SERVICE_PHONE_LINES.map((line) => (
          <p key={line} className="text-[11px] leading-relaxed text-gray-400">
            {line}
          </p>
        ))}
      </footer>
    </div>
  );
}
