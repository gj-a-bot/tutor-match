"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Box } from "@/components/ui/box";
import { cn } from "@/lib/utils";
import { useUnreadMessages } from "@/hooks/use-unread-messages";

const NAV = [
  { href: "/admin", label: "审核", badge: "review" as const },
  { href: "/admin/support", label: "客服", badge: "support" as const },
  { href: "/tutors", label: "伙伴" },
  { href: "/requests", label: "需求" },
  { href: "/", label: "前台" },
] as const;

export function AdminLayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { adminUnread } = useUnreadMessages();

  if (pathname?.startsWith("/admin/support")) {
    return <>{children}</>;
  }

  return (
    <Box className="min-h-dvh bg-boss-light">
      <Box className="sticky top-12 z-30 border-b bg-white md:top-16">
        <Box className="mx-auto max-w-7xl px-4 py-3 lg:px-8">
          <Link href="/admin" className="text-base font-bold text-boss-dark sm:text-lg">
            管理后台
          </Link>
          <nav
            className="mt-2 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            aria-label="管理导航"
          >
            {NAV.map((item) => {
              const badgeKey = "badge" in item ? item.badge : undefined;
              const badgeCount =
                badgeKey === "review"
                  ? adminUnread.reviewTotal
                  : badgeKey === "support"
                    ? adminUnread.supportMessages
                    : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium active:bg-gray-50 sm:text-sm",
                    pathname === item.href ||
                      (item.href !== "/" && pathname?.startsWith(item.href))
                      ? "border-[#00BE6E]/40 bg-[#E8FFF3] text-[#00A35C]"
                      : "border-gray-200 text-gray-600"
                  )}
                >
                  <span className="relative pr-1">
                    {item.label}
                    {badgeCount > 0 && (
                      <span
                        className="absolute -right-0.5 top-0 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"
                        aria-label={`${badgeCount} 条待处理`}
                      />
                    )}
                  </span>
                </Link>
              );
            })}
          </nav>
        </Box>
      </Box>
      <Box className="mx-auto max-w-7xl px-4 py-4 sm:py-6 lg:px-8">{children}</Box>
    </Box>
  );
}
