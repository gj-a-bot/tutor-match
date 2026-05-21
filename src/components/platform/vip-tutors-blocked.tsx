import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Box } from "@/components/ui/box";
import type { TutorsAccessResult } from "@/lib/platform/tutors-access";

export function VipTutorsBlocked({
  reason,
  parentHub = false,
}: {
  reason: Exclude<TutorsAccessResult, { allowed: true }>["reason"];
  /** 从家长整合页进入时的文案 */
  parentHub?: boolean;
}) {
  const tutorsRedirect = parentHub ? "/parent" : "/tutors";
  if (reason === "guest") {
    return (
      <Box className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-boss-dark">找学长学姐</h1>
        <p className="mt-3 text-gray-600">登录并开通 VIP 会员后，可主动搜索学习伙伴。</p>
        <Link href={`/auth/login?redirect=${encodeURIComponent(tutorsRedirect)}`} className="mt-6 inline-block">
          <Button variant="boss">登录</Button>
        </Link>
      </Box>
    );
  }

  if (reason === "tutor") {
    return (
      <Box className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-boss-dark">学生端</h1>
        <p className="mt-3 text-gray-600">
          请先完善简历并通过管理员审核，再在「找需求」中向家长投递。
        </p>
        <Link href="/tutor/edit" className="mt-6 inline-block">
          <Button variant="boss">填写我的简历</Button>
        </Link>
        <Link href="/requests" className="mt-3 block text-sm text-[#00A35C] hover:underline">
          浏览学习需求 →
        </Link>
      </Box>
    );
  }

  if (reason === "not_vip") {
    return (
      <Box className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-boss-dark">VIP 专属</h1>
        <p className="mt-3 text-gray-600">
          「找学长」仅 VIP 会员可用。普通家长可发布需求，等待学习伙伴主动投递简历。
        </p>
        <Link href="/membership" className="mt-6 inline-block">
          <Button variant="boss">开通 VIP</Button>
        </Link>
        <Link href="/requests/new" className="mt-3 block text-sm text-[#00A35C] hover:underline">
          发布学习需求 →
        </Link>
      </Box>
    );
  }

  return (
    <Box className="mx-auto max-w-lg px-4 py-16 text-center text-gray-500">
      暂无权限访问
    </Box>
  );
}
