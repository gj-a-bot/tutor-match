import Link from "next/link";
import { Briefcase, FilePlus, ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** 机构认证账号：找学长 = 发布招聘/兼职枢纽 */
export function OrgRecruitmentHub() {
  return (
    <div className="page-container mx-auto max-w-2xl pb-10">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">发布招聘</h1>
        <p className="mt-1 text-sm text-gray-500">
          机构账号可在此发布招聘、兼职、助教合作信息，供大学生在「找需求」中投递
        </p>
      </div>

      <Link
        href="/requests/new?audience=tutor"
        className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#1a56db]/30 bg-gradient-to-r from-blue-50 to-white p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1a56db] text-white">
            <Briefcase className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-boss-dark">发布招聘 / 兼职</p>
            <p className="text-xs text-gray-500 sm:text-sm">
              面向大学生，审核后进入找需求市场
            </p>
          </div>
        </div>
        <Button variant="boss" size="sm" className="shrink-0 pointer-events-none bg-[#1a56db] hover:bg-[#1e40af]">
          去发布
          <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </Link>

      <Link
        href="/requests/new?audience=parent"
        className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#00BE6E]/30 bg-gradient-to-r from-[#E8FFF3] to-white p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#00BE6E] text-white">
            <Building2 className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-boss-dark">面向家长发布</p>
            <p className="text-xs text-gray-500 sm:text-sm">
              班课、托管等服务，家长可在「找机构」中看到
            </p>
          </div>
        </div>
        <Button variant="boss" size="sm" className="shrink-0 pointer-events-none">
          去发布
          <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </Link>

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
