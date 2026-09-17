"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Briefcase, FilePlus, ArrowRight, Building2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 机构认证账号：找学长 = 发布招聘/兼职枢纽 */
export function OrgRecruitmentHub({
  verified = false,
  pending = false,
  rejected = false,
  orgName,
}: {
  verified?: boolean;
  pending?: boolean;
  rejected?: boolean;
  orgName?: string | null;
}) {
  const canPublish = verified;
  const name = orgName?.trim();

  return (
    <div className="page-container mx-auto max-w-2xl pb-10">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">
          {name ? name : "机构工作台"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          发布招聘/兼职给大学生，或面向家长展示机构服务
        </p>
      </div>

      {pending && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Clock className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">材料审核中</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800/90">
              通常 1–3 个工作日。通过后即可发布招聘与机构服务信息。
            </p>
          </div>
        </div>
      )}

      {rejected && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">认证未通过</p>
          <p className="mt-1 text-xs">
            请补充材料后重新提交。
            <Link href="/parent/org-cert" className="ml-1 font-medium underline">
              去重新认证
            </Link>
          </p>
        </div>
      )}

      {verified && (
        <div className="mb-4 rounded-2xl border border-[#1a56db]/20 bg-blue-50/60 px-4 py-2.5 text-sm text-[#1e40af]">
          已通过机构认证，可直接发布信息。
        </div>
      )}

      <PublishCard
        href={canPublish ? "/requests/new?audience=tutor" : undefined}
        icon={<Briefcase className="h-6 w-6" />}
        iconClass="bg-[#1a56db] text-white"
        borderClass="border-[#1a56db]/30 from-blue-50"
        title="发布招聘 / 兼职"
        desc={
          canPublish
            ? "面向大学生，审核后进入找需求市场"
            : "认证通过后可发布"
        }
        buttonClass="bg-[#1a56db] hover:bg-[#1e40af]"
        disabled={!canPublish}
      />

      <PublishCard
        href={canPublish ? "/requests/new?audience=parent" : undefined}
        icon={<Building2 className="h-6 w-6" />}
        iconClass="bg-[#00BE6E] text-white"
        borderClass="border-[#00BE6E]/30 from-[#E8FFF3]"
        title="面向家长发布"
        desc={
          canPublish
            ? "班课、托管等服务，家长可在「找机构」中看到"
            : "认证通过后可发布"
        }
        disabled={!canPublish}
      />

      <Link
        href="/my-requests"
        className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
            <FilePlus className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-boss-dark">我发布的信息</p>
            <p className="text-xs text-gray-500 sm:text-sm">查看审核状态与收到的投递</p>
          </div>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-gray-300" />
      </Link>
    </div>
  );
}

function PublishCard({
  href,
  icon,
  iconClass,
  borderClass,
  title,
  desc,
  buttonClass,
  disabled,
}: {
  href?: string;
  icon: ReactNode;
  iconClass: string;
  borderClass: string;
  title: string;
  desc: string;
  buttonClass?: string;
  disabled?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
            iconClass,
            disabled && "opacity-50"
          )}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className={cn("font-semibold text-boss-dark", disabled && "text-gray-500")}>
            {title}
          </p>
          <p className="text-xs text-gray-500 sm:text-sm">{desc}</p>
        </div>
      </div>
      <Button
        variant="boss"
        size="sm"
        className={cn(
          "shrink-0 pointer-events-none",
          buttonClass,
          disabled && "opacity-50"
        )}
        disabled={disabled}
      >
        {disabled ? "待开通" : "去发布"}
        {!disabled && <ArrowRight className="ml-1 h-4 w-4" />}
      </Button>
    </>
  );

  if (!href || disabled) {
    return (
      <div
        className={cn(
          "mb-4 flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-r to-white p-4 shadow-card sm:p-5",
          borderClass,
          disabled && "opacity-90"
        )}
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "mb-4 flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-r to-white p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5",
        borderClass
      )}
    >
      {body}
    </Link>
  );
}
