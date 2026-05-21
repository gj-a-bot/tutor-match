"use client";

import Link from "next/link";
import { FilePlus, ClipboardList } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { isVipParent } from "@/lib/platform/membership";
import { Button } from "@/components/ui/button";

/** 移动端首页：简洁快捷入口，无大块角色展示框 */
export function MobileHomeBrief() {
  const { user, profile } = useUser();
  const isParent = profile?.role === "parent" || profile?.role === "admin";
  const isTutor = profile?.role === "tutor";
  const isVip = isVipParent(profile);

  if (!user) {
    return (
      <div className="mt-4 flex flex-wrap gap-2 md:hidden">
        <Link href="/auth/login" className="flex-1 min-w-[140px]">
          <Button variant="boss" className="w-full">
            登录 / 注册
          </Button>
        </Link>
        <Link href="/requests" className="flex-1 min-w-[140px]">
          <Button variant="outline" className="w-full">
            浏览需求
          </Button>
        </Link>
      </div>
    );
  }

  if (isParent) {
    return (
      <div className="mt-4 flex flex-wrap gap-2 md:hidden">
        <Link href="/requests/new" className="flex-1 min-w-[140px]">
          <Button variant="boss" className="w-full">
            <FilePlus className="mr-2 h-4 w-4" />
            发布需求
          </Button>
        </Link>
        <Link
          href={isVip ? "/tutors" : "/my-interested-tutors"}
          className="flex-1 min-w-[140px]"
        >
          <Button variant="outline" className="w-full">
            辅导
          </Button>
        </Link>
      </div>
    );
  }

  if (isTutor) {
    return (
      <div className="mt-4 flex flex-wrap gap-2 md:hidden">
        <Link href="/requests" className="flex-1 min-w-[140px]">
          <Button variant="boss" className="w-full">
            <ClipboardList className="mr-2 h-4 w-4" />
            需求市场
          </Button>
        </Link>
        <Link href="/tutor/edit" className="flex-1 min-w-[140px]">
          <Button variant="outline" className="w-full">
            我的简历
          </Button>
        </Link>
      </div>
    );
  }

  return null;
}
