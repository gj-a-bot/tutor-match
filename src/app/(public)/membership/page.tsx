"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Check } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import {
  isVipParent,
  isOrgAccountParent,
  VIP_BENEFITS,
  FREE_PARENT_BENEFITS,
} from "@/lib/platform/membership";
import { VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";
import { VipBadge } from "@/components/platform/vip-badge";
import { Button } from "@/components/ui/button";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export default function MembershipPage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading, refreshProfile } = useUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const vip = isVipParent(profile);

  const upgrade = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/membership/start-upgrade", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "开通失败");
        setLoading(false);
        return;
      }
      if (data.redirect) {
        router.push(data.redirect);
        return;
      }
      await refreshProfile();
      router.refresh();
    } catch {
      setError("网络错误");
    }
    setLoading(false);
  };

  if (authLoading || profileLoading) {
    return (
      <Box className="mx-auto max-w-3xl px-4 py-8">
        <ProfileFormSkeleton />
      </Box>
    );
  }

  if (!user || profile?.role !== "parent") {
    return (
      <Box className="mx-auto max-w-lg px-4 py-16 text-center text-gray-600">
        仅发布学习需求的账号可开通会员
      </Box>
    );
  }

  if (isOrgAccountParent(profile)) {
    return (
      <Box className="mx-auto max-w-lg px-4 py-16 text-center text-gray-600">
        <p>机构账号无需开通家长会员</p>
        <button
          type="button"
          className="mt-4 text-sm font-medium text-[#00A35C]"
          onClick={() => router.push("/parent")}
        >
          返回机构工作台
        </button>
      </Box>
    );
  }

  return (
    <Box className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
      <Box className="mb-8 text-center">
        <Crown className="mx-auto h-12 w-12 text-amber-500" />
        <h1 className="mt-4 text-2xl font-bold text-boss-dark">会员服务</h1>
        <p className="mt-2 text-gray-600">
          平台担保 · 客服撮合 · 防私下交易 · 学习互助更安心
        </p>
        {vip && (
          <Box className="mt-3 flex justify-center">
            <VipBadge />
          </Box>
        )}
      </Box>

      <Box className="grid gap-6 md:grid-cols-2">
        <Box className="rounded-xl border bg-white p-6 shadow-card">
          <h2 className="font-semibold text-boss-dark">普通家长（免费）</h2>
          <p className="mt-2 text-3xl font-bold">免费</p>
          <ul className="mt-4 space-y-2.5 text-sm text-gray-700">
            {FREE_PARENT_BENEFITS.map((item) => (
              <li key={item} className="flex gap-2 leading-relaxed">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                {item}
              </li>
            ))}
          </ul>
        </Box>

        <Box className="rounded-xl border-2 border-[#00BE6E] bg-[#E8FFF3]/30 p-6 shadow-card">
          <h2 className="font-semibold text-[#00A35C]">VIP 家长（会员）</h2>
          <p className="mt-2 text-3xl font-bold text-[#00BE6E]">
            ¥{VIP_MEMBERSHIP_PRICE}
            <span className="text-base font-normal text-gray-500">/年</span>
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-gray-700">
            {VIP_BENEFITS.map((item) => (
              <li key={item} className="flex gap-2 leading-relaxed">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00BE6E]" />
                {item}
              </li>
            ))}
          </ul>
          {!vip ? (
            <Button className="mt-6 w-full" variant="boss" onClick={upgrade} disabled={loading}>
              {loading ? "跳转客服中…" : "立即开通"}
            </Button>
          ) : (
            <p className="mt-6 text-center text-sm text-[#00A35C]">您已是 VIP 会员</p>
          )}
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </Box>
      </Box>

      <Box className="mt-8 rounded-lg bg-boss-light p-4 text-sm text-gray-600 leading-relaxed">
        第一节课可免费试听，试课不满意可通过客服选择：① 换人——信息费不退还，可免费再联系 1 位学生；
        ② 退出——信息费 50% 补偿平台、50% 退还家长，普通家长此后仅可等待学生投递（VIP 不受限）。
        所有联系与结算须通过平台客服与托管订单完成。
      </Box>
    </Box>
  );
}
