"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { memo } from "react";
import { MessageSquare, User, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnreadBadge } from "@/components/common/unread-badge";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { isVipParent } from "@/lib/platform/membership";
import { XIAO_YOU_NAME } from "@/lib/constants/ai";
import type { Profile } from "@/types/database";

function buildNavItems(profile: Profile | null | undefined) {
  const items: { href: string; label: string; showUnread?: boolean; matchPrefix?: string }[] = [
    { href: "/", label: "首页" },
  ];

  if (profile?.role === "tutor") {
    items.push({ href: "/tutor/edit", label: "我的简历" });
  } else if (profile?.role === "admin" || isVipParent(profile)) {
    items.push({ href: "/parent", label: "找学长" });
  }

  if (
    profile?.role === "parent" ||
    profile?.role === "tutor" ||
    profile?.role === "admin"
  ) {
    items.push({
      href: "/ai",
      label: XIAO_YOU_NAME,
      matchPrefix: "/ai",
    });
  }

  items.push(
    { href: "/requests", label: "找需求" },
    { href: "/messages", label: "客服", showUnread: true },
    { href: "/profile", label: "我的" }
  );

  return items;
}

function NavbarComponent({ immersive = false }: { immersive?: boolean }) {
  const pathname = usePathname();
  const { user, profile, authLoading, profileLoading } = useUser();
  const { totalUnread } = useUnreadMessages();
  const showAuthActions = !authLoading;
  const showUserMenu = showAuthActions && !!user;
  const showGuestMenu = showAuthActions && !user;
  const navItems = buildNavItems(profile);

  if (immersive) {
    return null;
  }

  /** 移动端首页使用专属品牌栏，避免与 HomePageView 顶栏重叠 */
  const hideOnMobileHome = pathname === "/";

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 glass-nav",
        hideOnMobileHome && "hidden md:block"
      )}
    >
      <div className="mx-auto flex h-12 sm:h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[#00BE6E] text-base sm:text-lg font-bold text-white">
            教
          </div>
          <span className="text-lg sm:text-xl font-bold text-boss-dark">
            优学<span className="text-[#00BE6E]">家教</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {profile?.role === "parent" && (
            <Link
              href="/membership"
              className={cn(
                "rounded-lg px-3 lg:px-4 py-2 text-sm font-medium transition-colors",
                pathname === "/membership"
                  ? "bg-amber-100 text-amber-800"
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              会员
            </Link>
          )}
          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "rounded-lg px-3 lg:px-4 py-2 text-sm font-medium transition-colors flex items-center gap-1.5",
                pathname.startsWith("/admin")
                  ? "bg-[#E8FFF3] text-[#00A35C]"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <Shield className="h-4 w-4" />
              管理后台
            </Link>
          )}
          {navItems.map((item) => {
            const active = item.matchPrefix
              ? pathname?.startsWith(item.matchPrefix)
              : pathname === item.href;
            return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-lg px-3 lg:px-4 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-[#E8FFF3] text-[#00A35C]"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              {item.label}
              {item.showUnread && totalUnread > 0 && (
                <UnreadBadge count={totalUnread} className="-top-0.5 -right-0.5" dotOnly />
              )}
            </Link>
          );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {authLoading && (
            <>
              <Skeleton className="h-9 w-9 rounded-md" />
              <Skeleton className="h-9 w-16 rounded-md" />
            </>
          )}
          {showUserMenu && (
            <>
              <Link href="/messages" className="relative">
                <Button variant="ghost" size="icon" aria-label="消息">
                  <MessageSquare className="h-5 w-5" />
                </Button>
                <UnreadBadge count={totalUnread} />
              </Link>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-gray-50 max-w-[120px]"
              >
                <User className="h-4 w-4 text-gray-500 shrink-0" />
                {profileLoading && !profile ? (
                  <Skeleton className="h-4 w-12" />
                ) : (
                  <span className="text-sm truncate">
                    {profile?.display_name || "我的"}
                  </span>
                )}
              </Link>
            </>
          )}
          {showGuestMenu && (
            <>
              <Link href="/auth/login">
                <Button variant="ghost" size="sm">登录</Button>
              </Link>
              <Link href="/auth/register">
                <Button variant="boss" size="sm">注册</Button>
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          {showUserMenu && (
            <Link href="/messages" className="relative touch-target flex items-center justify-center">
              <MessageSquare className="h-5 w-5 text-gray-600" />
              <UnreadBadge count={totalUnread} />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export const Navbar = memo(NavbarComponent);
