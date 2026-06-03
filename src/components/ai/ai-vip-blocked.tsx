import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Box } from "@/components/ui/box";
import { VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";
import { XIAO_YOU_NAME } from "@/lib/constants/ai";
import type { AiAccessDeniedReason } from "@/lib/ai/access";

export function AiVipBlocked({ reason }: { reason: AiAccessDeniedReason }) {
  if (reason === "guest") {
    return (
      <Box className="mx-auto max-w-lg px-4 py-16 text-center">
        <Sparkles className="mx-auto h-12 w-12 text-[#00BE6E]" />
        <h1 className="mt-4 text-2xl font-bold text-boss-dark">{XIAO_YOU_NAME}学习助手</h1>
        <p className="mt-3 text-gray-600">登录 VIP 家长账号后即可向{XIAO_YOU_NAME}提问。</p>
        <Link href={`/auth/login?redirect=${encodeURIComponent("/ai")}`} className="mt-6 inline-block">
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
          {XIAO_YOU_NAME}面向家长 VIP 会员，大学生请使用「找需求」投递简历。
        </p>
        <Link href="/requests" className="mt-6 inline-block">
          <Button variant="boss">浏览学习需求</Button>
        </Link>
      </Box>
    );
  }

  return (
    <Box className="mx-auto max-w-lg px-4 py-16 text-center">
      <Sparkles className="mx-auto h-12 w-12 text-amber-500" />
      <h1 className="mt-4 text-2xl font-bold text-boss-dark">VIP 专属 · {XIAO_YOU_NAME}</h1>
      <p className="mt-3 text-gray-600">
        {XIAO_YOU_NAME} AI 答疑、能力画像与智能匹配仅对 VIP 家长开放。普通家长可继续发布需求、处理投递。
      </p>
      <p className="mt-2 text-sm text-[#00A35C] font-medium">
        开通 VIP ¥{VIP_MEMBERSHIP_PRICE}/年
      </p>
      <Link href="/membership" className="mt-6 inline-block">
        <Button variant="boss">开通 VIP 会员</Button>
      </Link>
      <Link href="/requests/new" className="mt-3 block text-sm text-[#00A35C] hover:underline">
        发布学习需求 →
      </Link>
    </Box>
  );
}
