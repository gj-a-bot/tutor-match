"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  FilePlus,
  GraduationCap,
  ClipboardList,
  Crown,
  Users,
} from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { isVipParent } from "@/lib/platform/membership";
import { isTutorResumeComplete } from "@/lib/tutor/resume";
import { HomeEntryCard } from "@/components/home/home-entry-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type HomeRoleTab = "parent" | "tutor";

export function HomeRoleEntries() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading, supabase } = useUser();
  const [activeTab, setActiveTab] = useState<HomeRoleTab>("parent");
  const [vipDialogOpen, setVipDialogOpen] = useState(false);
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);
  const [resumeComplete, setResumeComplete] = useState<boolean | null>(null);
  const initialTabSynced = useRef(false);

  const isVip = isVipParent(profile);
  const isParent = profile?.role === "parent" || profile?.role === "admin";
  const isTutor = profile?.role === "tutor";
  const canFindTutors = isVip || profile?.role === "admin";

  const publishHref = useMemo(() => {
    if (!user) {
      return `/auth/login?redirect=${encodeURIComponent("/requests/new")}`;
    }
    if (isParent || profile?.role === "admin") {
      return "/requests/new";
    }
    return `/auth/login?redirect=${encodeURIComponent("/requests/new")}`;
  }, [user, isParent, profile?.role]);

  const resumeHref = useMemo(() => {
    if (!user) return "/auth/register";
    if (isTutor) return "/tutor/edit";
    return "/auth/register";
  }, [user, isTutor]);

  useEffect(() => {
    if (initialTabSynced.current || authLoading || profileLoading) return;
    if (profile?.role === "tutor") {
      setActiveTab("tutor");
      initialTabSynced.current = true;
    } else if (profile?.role === "parent" || profile?.role === "admin") {
      setActiveTab("parent");
      initialTabSynced.current = true;
    } else if (!user) {
      initialTabSynced.current = true;
    }
  }, [profile?.role, authLoading, profileLoading, user]);

  useEffect(() => {
    if (!user || !isTutor) {
      setResumeComplete(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const { data } = await supabase
        .from("tutor_profiles")
        .select("name,school,subjects,hourly_rate,bio,experience,available_times")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setResumeComplete(isTutorResumeComplete(data));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, isTutor, supabase]);

  const openVipDialog = useCallback(() => setVipDialogOpen(true), []);

  const handleMarketClick = useCallback(() => {
    if (isTutor && resumeComplete === false) {
      setResumeDialogOpen(true);
      return;
    }
    router.push("/requests");
  }, [isTutor, resumeComplete, router]);

  const loading = authLoading || (isTutor && profileLoading);

  return (
    <>
<<<<<<< HEAD
      <div className="mt-4 space-y-3 sm:mt-6">
        {/* 家长端 */}
        <section className="rounded-2xl border border-[#00BE6E]/15 bg-white/90 p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8FFF3] text-[#00A35C]">
              <Users className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-boss-dark">我是家长</h2>
              <p className="text-[11px] text-gray-500">发布需求 · 寻找大学生学习伙伴</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <HomeEntryCard
              icon={Search}
              title={canFindTutors ? "找学长学姐" : "辅导"}
              description={
                canFindTutors
                  ? "浏览全平台大学生，VIP 可主动联系撮合"
                  : "查看对您需求感兴趣的大学生"
              }
              href={canFindTutors ? "/tutors" : "/my-interested-tutors"}
              highlight
              badge={isVip ? "VIP" : undefined}
            />
            <HomeEntryCard
              icon={FilePlus}
              title="发布需求"
              description="免费发布，等待学习伙伴投递简历"
              href={publishHref}
              highlight={!canFindTutors}
            />
          </div>
        </section>

        {/* 大学生端 */}
        <section className="rounded-2xl border border-gray-200 bg-white/90 p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <GraduationCap className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-boss-dark">我是大学生</h2>
              <p className="text-[11px] text-gray-500">完善简历 · 接单赚钱</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <HomeEntryCard
              icon={GraduationCap}
              title={
                !user
                  ? "完善简历"
                  : isTutor && resumeComplete
                    ? "编辑简历"
                    : "完善简历"
              }
              description={
                isTutor && resumeComplete === false
                  ? "请先完善简历才能投递接单"
                  : "填写学校与擅长方向，通过审核后即可投递"
              }
              href={loading ? undefined : resumeHref}
              badge={
                isTutor && resumeComplete === false ? "待完善" : undefined
              }
              highlight={isTutor && resumeComplete === false}
            />
            {isTutor && resumeComplete === false && !loading ? (
              <HomeEntryCard
                icon={ClipboardList}
                title="需求市场"
                description="浏览家长发布的学习需求并投递"
                disabled
                onDisabledClick={handleMarketClick}
              />
            ) : (
              <HomeEntryCard
                icon={ClipboardList}
                title="需求市场"
                description="浏览家长发布的学习需求并投递"
                href="/requests"
              />
=======
      <div className="mt-4 sm:mt-6">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as HomeRoleTab)}
          className="w-full"
        >
          <TabsList
            className={cn(
              "grid h-12 w-full grid-cols-2 gap-1 rounded-xl border border-[#00BE6E]/15 bg-white/90 p-1 shadow-sm",
              "text-gray-600"
>>>>>>> 4ffc4c5a86e64887a9e3869c4bafe6b4e1fb1140
            )}
          >
            <TabsTrigger
              value="parent"
              className={cn(
                "flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all",
                "data-[state=active]:bg-[#E8FFF3] data-[state=active]:text-[#00A35C] data-[state=active]:shadow-sm",
                "data-[state=inactive]:text-gray-600"
              )}
            >
              <Users className="h-4 w-4 shrink-0" />
              我是家长
            </TabsTrigger>
            <TabsTrigger
              value="tutor"
              className={cn(
                "flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all",
                "data-[state=active]:bg-violet-50 data-[state=active]:text-violet-700 data-[state=active]:shadow-sm",
                "data-[state=inactive]:text-gray-600"
              )}
            >
              <GraduationCap className="h-4 w-4 shrink-0" />
              我是大学生
            </TabsTrigger>
          </TabsList>

          <TabsContent value="parent" className="mt-3 focus-visible:outline-none sm:mt-4">
            <section className="rounded-2xl border border-[#00BE6E]/15 bg-white/90 p-3 shadow-sm sm:p-4">
              <p className="mb-3 text-[11px] text-gray-500 sm:text-xs">
                发布需求 · 寻找大学生学习伙伴
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <HomeEntryCard
                  icon={Search}
                  title="找学长学姐"
                  description="浏览已认证大学生，VIP 可主动联系撮合"
                  href={canFindTutors ? "/parent" : undefined}
                  disabled={!canFindTutors}
                  locked={!canFindTutors}
                  highlight={canFindTutors}
                  badge={isVip ? "VIP" : "会员"}
                  onDisabledClick={openVipDialog}
                />
                <HomeEntryCard
                  icon={FilePlus}
                  title="发布需求"
                  description="免费发布，等待学习伙伴投递简历"
                  href={publishHref}
                  highlight={!canFindTutors}
                />
              </div>
            </section>
          </TabsContent>

          <TabsContent value="tutor" className="mt-3 focus-visible:outline-none sm:mt-4">
            <section className="rounded-2xl border border-gray-200 bg-white/90 p-3 shadow-sm sm:p-4">
              <p className="mb-3 text-[11px] text-gray-500 sm:text-xs">
                完善简历 · 接单赚钱
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <HomeEntryCard
                  icon={GraduationCap}
                  title={
                    !user
                      ? "完善简历"
                      : isTutor && resumeComplete
                        ? "编辑简历"
                        : "完善简历"
                  }
                  description={
                    isTutor && resumeComplete === false
                      ? "请先完善简历才能投递接单"
                      : "填写学校与擅长方向，通过审核后即可投递"
                  }
                  href={loading ? undefined : resumeHref}
                  badge={
                    isTutor && resumeComplete === false ? "待完善" : undefined
                  }
                  highlight={isTutor && resumeComplete === false}
                />
                {isTutor && resumeComplete === false && !loading ? (
                  <HomeEntryCard
                    icon={ClipboardList}
                    title="需求市场"
                    description="浏览家长发布的学习需求并投递"
                    disabled
                    onDisabledClick={handleMarketClick}
                  />
                ) : (
                  <HomeEntryCard
                    icon={ClipboardList}
                    title="需求市场"
                    description="浏览家长发布的学习需求并投递"
                    href="/requests"
                  />
                )}
              </div>
              {isTutor && resumeComplete === false && !loading && (
                <p className="mt-2 text-center text-[11px] text-amber-700">
                  建议先
                  <Link href="/tutor/edit" className="mx-0.5 font-medium underline">
                    完善简历
                  </Link>
                  再浏览需求市场投递
                </p>
              )}
            </section>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={vipDialogOpen} onOpenChange={setVipDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-500" />
              VIP 专属功能
            </DialogTitle>
            <DialogDescription>
              开通会员后可使用「找学长学姐」功能，主动搜索并联系已认证大学生，由平台客服安全撮合。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Link href="/membership" className="w-full" onClick={() => setVipDialogOpen(false)}>
              <Button variant="boss" className="w-full">
                了解 VIP 会员
              </Button>
            </Link>
            {!user && (
              <Link
                href={`/auth/login?redirect=${encodeURIComponent("/parent")}`}
                className="w-full"
                onClick={() => setVipDialogOpen(false)}
              >
                <Button variant="outline" className="w-full">
                  登录后开通
                </Button>
              </Link>
            )}
            <Button variant="ghost" className="w-full" onClick={() => setVipDialogOpen(false)}>
              暂不升级
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resumeDialogOpen} onOpenChange={setResumeDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>先完善简历</DialogTitle>
            <DialogDescription>
              投递需求前请补全简历必填项，通过审核后家长才能看到您的完整资料。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Link href="/tutor/edit" className="w-full" onClick={() => setResumeDialogOpen(false)}>
              <Button variant="boss" className="w-full">
                去完善简历
              </Button>
            </Link>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setResumeDialogOpen(false);
                router.push("/requests");
              }}
            >
              仍要浏览需求
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
