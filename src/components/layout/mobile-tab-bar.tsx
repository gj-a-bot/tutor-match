"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FileText, MessageCircle, User, GraduationCap, Sparkles, Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";
import { UnreadBadge } from "@/components/common/unread-badge";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { useUser } from "@/hooks/use-user";
import { readProfileSessionCache } from "@/lib/profile/session-cache";
import { normalizeUnreadCount } from "@/lib/unread/normalize-count";
import { isOrgAccountParent } from "@/lib/platform/membership";
import type { UserRole } from "@/types/database";

type TabItem = {
  href: string;
  label: string;
  icon: typeof Home;
  match: (p: string) => boolean;
  showUnread?: boolean;
};

const TUTOR_TABS: TabItem[] = [
  { href: "/", label: "首页", icon: Home, match: (p) => p === "/" },
  {
    href: "/requests",
    label: "需求",
    icon: FileText,
    match: (p) => p.startsWith("/requests"),
  },
  {
    href: "/ai",
    label: "小优",
    icon: Sparkles,
    match: (p) => p.startsWith("/ai"),
  },
  {
    href: "/messages",
    label: "消息",
    icon: MessageCircle,
    match: (p) => p.startsWith("/messages"),
    showUnread: true,
  },
  {
    href: "/profile",
    label: "我的",
    icon: User,
    match: (p) =>
      p.startsWith("/profile") ||
      p.startsWith("/tutor/edit") ||
      p.startsWith("/tutor/verify") ||
      p.startsWith("/my-applications"),
  },
];

function getParentTabs(isOrg: boolean): TabItem[] {
  if (isOrg) {
    return [
      { href: "/", label: "首页", icon: Home, match: (p) => p === "/" },
      {
        href: "/parent",
        label: "招聘",
        icon: Briefcase,
        match: (p) =>
          p.startsWith("/parent") ||
          p.startsWith("/tutors") ||
          p.startsWith("/institutions"),
      },
      {
        href: "/requests/new?audience=parent",
        label: "发布",
        icon: FileText,
        match: (p) => p.startsWith("/requests/new") || p.startsWith("/my-requests"),
      },
      {
        href: "/messages",
        label: "消息",
        icon: MessageCircle,
        match: (p) => p.startsWith("/messages"),
        showUnread: true,
      },
      {
        href: "/profile",
        label: "我的",
        icon: User,
        match: (p) => p.startsWith("/profile"),
      },
    ];
  }

  return [
    { href: "/", label: "首页", icon: Home, match: (p) => p === "/" },
    {
      href: "/tutors",
      label: "辅导",
      icon: GraduationCap,
      match: (p) =>
        p.startsWith("/my-interested-tutors") ||
        p.startsWith("/tutors") ||
        p.startsWith("/parent") ||
        p.startsWith("/institutions"),
    },
    {
      href: "/ai",
      label: "小优",
      icon: Sparkles,
      match: (p) => p.startsWith("/ai"),
    },
    {
      href: "/messages",
      label: "消息",
      icon: MessageCircle,
      match: (p) => p.startsWith("/messages"),
      showUnread: true,
    },
    {
      href: "/profile",
      label: "我的",
      icon: User,
      match: (p) =>
        p.startsWith("/profile") ||
        p.startsWith("/membership") ||
        p.startsWith("/requests/new") ||
        p.startsWith("/my-requests"),
    },
  ];
}

const GUEST_TABS: TabItem[] = [
  { href: "/", label: "首页", icon: Home, match: (p) => p === "/" },
  {
    href: "/auth/login",
    label: "需求",
    icon: FileText,
    match: (p) => p.startsWith("/requests"),
  },
  {
    href: "/auth/login",
    label: "消息",
    icon: MessageCircle,
    match: (p) => p.startsWith("/messages"),
  },
  {
    href: "/auth/login",
    label: "我的",
    icon: User,
    match: (p) => p.startsWith("/profile") || p.startsWith("/auth"),
  },
];

function resolveTabs(
  role: UserRole | null | undefined,
  hasUser: boolean,
  isOrg: boolean
) {
  if (!hasUser) return GUEST_TABS;
  if (role === "tutor") return TUTOR_TABS;
  if (role === "parent" || role === "admin") return getParentTabs(isOrg);
  return getParentTabs(false);
}

export function MobileTabBar() {
  const pathname = usePathname();
  const { totalUnread: totalUnreadRaw } = useUnreadMessages();
  const totalUnread = normalizeUnreadCount(totalUnreadRaw);
  const { user, profile } = useUser();

  const cachedRole = user ? readProfileSessionCache(user.id)?.role : null;
  const metaRole = user?.user_metadata?.role as UserRole | undefined;
  const role = profile?.role ?? cachedRole ?? metaRole;
  const isOrg =
    isOrgAccountParent(profile) ||
    user?.user_metadata?.account_type === "org" ||
    Boolean(
      user &&
        readProfileSessionCache(user.id)?.org_name?.trim()
    );
  const tabs = resolveTabs(role, Boolean(user), isOrg);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#f0f0f0] bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.06)] md:hidden safe-area-pb"
      aria-label="主导航"
    >
      <div className="mx-auto flex h-[3.75rem] max-w-lg items-stretch justify-around px-1 pt-1">
        {tabs.map((tab) => {
          const active = tab.match(pathname ?? "");
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href + tab.label}
              href={tab.href}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 transition-colors active:scale-95",
                active ? "text-[#1a1a1a]" : "text-gray-400"
              )}
            >
              {active && (
                <span className="absolute inset-x-1 inset-y-0.5 rounded-2xl bg-[#FFF8E1]" />
              )}
              <span className="relative z-10 flex flex-col items-center gap-0.5">
                <span className="relative">
                  <Icon
                    className={cn("h-7 w-7", active && "stroke-[2.5] text-[#F9A825]")}
                  />
                  {tab.showUnread && totalUnread > 0 && (
                    <UnreadBadge
                      count={totalUnread}
                      className="-right-1.5 -top-1"
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    active && "font-bold text-[#1a1a1a]"
                  )}
                >
                  {tab.label}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
