"use client";

import Link from "next/link";
import { Building2 } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { Badge } from "@/components/ui/badge";
import { ParentOrgCertForm } from "@/components/parent/parent-org-cert-form";
import { isOrgVerifiedParent } from "@/lib/platform/membership";

export default function ParentOrgCertPage() {
  const { user, profile, authLoading, profileLoading, refreshProfile } = useUser();

  if (authLoading || profileLoading) {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-12">
        <h1 className="text-2xl font-bold text-boss-dark mb-8">机构认证</h1>
        <ProfileFormSkeleton />
      </Box>
    );
  }

  if (!user || profile?.role !== "parent") {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 text-center text-gray-500 lg:px-8 lg:py-8 lg:pb-12">
        请以家长身份登录后提交机构认证
      </Box>
    );
  }

  const verified = isOrgVerifiedParent(profile);
  const pending = profile.org_cert_status === "pending";
  const rejected = profile.org_cert_status === "rejected";

  return (
    <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-12">
      <Box className="mb-6 flex flex-wrap items-center gap-3">
        <Building2 className="h-7 w-7 text-[#1a56db]" />
        <h1 className="text-2xl font-bold text-boss-dark">机构认证</h1>
        {verified ? (
          <Badge className="bg-[#1a56db] hover:bg-[#1a56db]">已通过</Badge>
        ) : pending ? (
          <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
            审核中
          </Badge>
        ) : rejected ? (
          <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
            未通过，可重新提交
          </Badge>
        ) : null}
      </Box>

      {verified ? (
        <Box className="rounded-xl border bg-white p-6 shadow-card space-y-3">
          <p className="text-sm text-gray-600">
            您已通过机构认证
            {profile.org_name ? `（${profile.org_name}）` : ""}。可在「找学长/招聘」发布大学生招聘，也可面向家长发布机构服务。
          </p>
          <Link href="/parent" className="inline-block text-sm font-medium text-[#00A35C] hover:underline">
            去发布招聘 →
          </Link>
          <Link href="/requests/new?audience=parent" className="ml-4 inline-block text-sm font-medium text-[#1a56db] hover:underline">
            面向家长发布 →
          </Link>
        </Box>
      ) : pending ? (
        <Box className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          您的机构认证材料正在审核中，通常 1–3 个工作日完成。审核通过后将开通机构发布权限并显示专属标识。
        </Box>
      ) : (
        <>
          <p className="text-gray-500 mb-6 text-sm">
            {rejected
              ? "上次审核未通过，请核对材料后重新上传。需提交营业执照与按模板打印盖章的授权委托书。"
              : "教育机构可在此补传认证材料。审核通过后可使用机构专属发布方式，并显示「机构认证」标识。"}
          </p>
          <Box className="rounded-xl border bg-white p-6 shadow-card">
            <ParentOrgCertForm
              profile={profile}
              onSuccess={() => void refreshProfile()}
            />
          </Box>
        </>
      )}

      <p className="mt-6 text-center text-sm text-gray-500">
        <Link href="/profile" className="text-[#00A35C] hover:underline">
          返回个人中心
        </Link>
      </p>
    </Box>
  );
}
