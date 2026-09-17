"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  FilePlus,
  GraduationCap,
  ClipboardList,
  Sparkles,
  Briefcase,
  Building2,
} from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { isOrgAccountParent, isOrgVerifiedParent, isVipParent } from "@/lib/platform/membership";
import { isTutorResumeComplete } from "@/lib/tutor/resume";
import { HomeEntryCard } from "@/components/home/home-entry-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { XIAO_YOU_NAME } from "@/lib/constants/ai";
import type { UserRole } from "@/types/database";

interface HomeRoleEntriesProps {
  role: UserRole | null;
}

export function HomeRoleEntries({ role }: HomeRoleEntriesProps) {
  const router = useRouter();
  const { user, profile, profileLoading, supabase } = useUser();
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);
  const [resumeComplete, setResumeComplete] = useState<boolean | null>(null);

  const isVip = isVipParent(profile);
  const metaAccountType =
    typeof user?.user_metadata?.account_type === "string"
      ? user.user_metadata.account_type
      : null;
  const isOrg =
    isOrgAccountParent(profile) ||
    (role === "parent" && metaAccountType === "org");
  const isOrgVerified = isOrgVerifiedParent(profile);
  const isParent = (role === "parent" || role === "admin") && !isOrg;
  const isTutor = role === "tutor";

  const publishHref = "/requests/new";
  const resumeHref = "/tutor/edit";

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

  const handleMarketClick = useCallback(() => {
    if (isTutor && resumeComplete === false) {
      setResumeDialogOpen(true);
      return;
    }
    router.push("/requests");
  }, [isTutor, resumeComplete, router]);

  const loading = isTutor && profileLoading && resumeComplete === null;

  if (isOrg) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#1a56db]/25 bg-white p-3 shadow-local sm:p-4"
      >
        <h2 className="mb-3 text-base font-bold text-[#1a1a1a]">机构功能区</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <HomeEntryCard
            icon={Briefcase}
            title="机构工作台"
            description={
              isOrgVerified ? "发布招聘与机构服务" : "审核中，通过后可发布"
            }
            href="/parent"
            highlight
          />
          <HomeEntryCard
            icon={Building2}
            title="我发布的"
            description="查看审核与投递"
            href="/my-requests"
          />
        </div>
        {!isOrgVerified && (
          <p className="mt-2.5 text-center text-[11px] text-gray-500">
            材料审核通过后即可发布招聘与面向家长的服务信息
          </p>
        )}
      </motion.section>
    );
  }

  if (isParent) {
    return (
      <>
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#FFD54F]/40 bg-white p-3 shadow-local sm:p-4"
        >
          <h2 className="mb-3 text-base font-bold text-[#1a1a1a]">家长功能区</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <HomeEntryCard
              icon={FilePlus}
              title="发布需求"
              description="发布需求，等学生投递"
              href={publishHref}
              highlight
            />
            <HomeEntryCard
              icon={Search}
              title="辅导"
              description="浏览大学生学习伙伴"
              href="/tutors"
            />
          </div>
          {!isVip && (
            <p className="mt-2.5 text-center text-[11px] text-gray-500">
              普通家长每月发布 3 次需求、主动联系 1 位；学生仍可投递，用完后仅能处理简历，
              <Link href="/membership" className="mx-0.5 font-medium text-amber-800 underline">
                升级 VIP
              </Link>
              享无限发布与优先展示
            </p>
          )}
        </motion.section>
      </>
    );
  }

  if (isTutor) {
    return (
      <>
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-gray-200 bg-white p-3 shadow-local sm:p-4"
        >
          <h2 className="mb-3 text-base font-bold text-[#1a1a1a]">大学生功能区</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <HomeEntryCard
              icon={Sparkles}
              title={XIAO_YOU_NAME}
              description="接单后可备课，结课结算后暂停"
              href="/ai"
              highlight
            />
            <HomeEntryCard
              icon={GraduationCap}
              title={resumeComplete ? "编辑简历" : "完善简历"}
              description={
                resumeComplete === false
                  ? "先完善才能投递"
                  : "展示学校与擅长方向"
              }
              href={loading ? undefined : resumeHref}
              badge={resumeComplete === false ? "待完善" : undefined}
              highlight={resumeComplete === false}
            />
            {resumeComplete === false && !loading ? (
              <HomeEntryCard
                icon={ClipboardList}
                title="需求市场"
                description="浏览家长需求并投递"
                disabled
                onDisabledClick={handleMarketClick}
              />
            ) : (
              <HomeEntryCard
                icon={ClipboardList}
                title="需求市场"
                description="浏览家长需求并投递"
                href="/requests"
              />
            )}
          </div>
        </motion.section>

        <Dialog open={resumeDialogOpen} onOpenChange={setResumeDialogOpen}>
          <DialogContent sheet className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>先完善简历</DialogTitle>
              <DialogDescription>
                投递前请补全简历必填项，通过审核后家长才能看到完整资料。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col gap-2 sm:flex-col">
              <Link href="/tutor/edit" className="w-full" onClick={() => setResumeDialogOpen(false)}>
                <Button variant="brand" className="w-full h-11">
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

  return null;
}
