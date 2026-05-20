"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FileText, MessageCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { UnreadBadge } from "@/components/common/unread-badge";
import { useUnreadMessages } from "@/hooks/use-unread-messages";

type TabItem = {
  href: string;
  label: string;
  icon: typeof Home;
  match: (p: string) => boolean;
  showUnread?: boolean;
};

const TABS: TabItem[] = [
  { href: "/", label: "首页", icon: Home, match: (p) => p === "/" },
  {
    href: "/requests",
    label: "需求",
    icon: FileText,
    match: (p) => p.startsWith("/requests"),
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
      p.startsWith("/membership"),
  },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const { totalUnread } = useUnreadMessages();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-white/95 backdrop-blur-md md:hidden safe-area-pb"
      aria-label="主导航"
    >
      <div className="mx-auto flex h-14 max-w-lg items-stretch justify-around px-1">
        {TABS.map((tab) => {
          const active = tab.match(pathname ?? "");
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 active:bg-gray-100",
                active ? "text-[#00A35C]" : "text-gray-500"
              )}
            >
              <span className="relative">
                <Icon className={cn("h-6 w-6", active && "stroke-[2.5]")} />
                {tab.showUnread && totalUnread > 0 && (
                  <UnreadBadge
                    count={totalUnread}
                    className="-right-1 -top-1"
                    dotOnly={totalUnread > 99}
                  />
                )}
              </span>
              <span className={cn("text-[10px] font-medium", active && "font-semibold")}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
