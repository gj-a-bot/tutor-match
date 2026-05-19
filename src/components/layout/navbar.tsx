"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { memo, useState } from "react";
import { MessageSquare, User, Menu, X, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnreadBadge } from "@/components/common/unread-badge";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { isVipParent } from "@/lib/platform/membership";
import type { Profile } from "@/types/database";

function buildNavItems(profile: Profile | null | undefined) {
  const items: { href: string; label: string; showUnread?: boolean }[] = [
    { href: "/", label: "首页" },
  ];

  if (profile?.role === "tutor") {
    items.push({ href: "/tutor/edit", label: "我的简历" });
  } else if (profile?.role === "admin" || isVipParent(profile)) {
    items.push({ href: "/tutors", label: "找学长" });
  }

  items.push(
    { href: "/requests", label: "找需求" },
    { href: "/messages", label: "客服", showUnread: true },
    { href: "/profile", label: "我的" }
  );

  return items;
}

function NavbarComponent() {
  const pathname = usePathname();
  const { user, profile, authLoading, profileLoading } = useUser();
  const { totalUnread } = useUnreadMessages();
  const [mobileOpen, setMobileOpen] = useState(false);

  const showAuthActions = !authLoading;
  const showUserMenu = showAuthActions && !!user;
  const showGuestMenu = showAuthActions && !user;
  const navItems = buildNavItems(profile);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-nav">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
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
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-lg px-3 lg:px-4 py-2 text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-[#E8FFF3] text-[#00A35C]"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              {item.label}
              {item.showUnread && totalUnread > 0 && (
                <UnreadBadge count={totalUnread} className="-top-0.5 -right-0.5" dotOnly />
              )}
            </Link>
          ))}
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
                <UnreadBadge count={totalUnread} dotOnly />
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

        <button
          type="button"
          className="md:hidden p-2 -mr-2"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t bg-white px-4 py-4 md:hidden max-h-[70vh] overflow-y-auto">
          {profile?.role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-4 py-3 text-sm font-medium text-[#00A35C] hover:bg-gray-50"
            >
              管理后台
            </Link>
          )}
          {profile?.role === "parent" && (
            <Link
              href="/membership"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-4 py-3 text-sm font-medium text-amber-800 hover:bg-gray-50"
            >
              会员
            </Link>
          )}
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium hover:bg-gray-50"
            >
              <span>{item.label}</span>
              {item.showUnread && totalUnread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] text-white">
                  {totalUnread > 99 ? "99+" : totalUnread}
                </span>
              )}
            </Link>
          ))}
          {showGuestMenu && (
            <div className="mt-4 flex gap-2">
              <Link href="/auth/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full">登录</Button>
              </Link>
              <Link href="/auth/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button variant="boss" className="w-full">注册</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export const Navbar = memo(NavbarComponent);
