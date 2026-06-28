"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown } from "lucide-react";
import { isVipParent, isOrgVerifiedParent } from "@/lib/platform/membership";
import { useUser } from "@/hooks/use-user";
import { Box } from "@/components/ui/box";

type LimitsPayload = {
  limits: {
    isVip: boolean;
    isOrgVerified?: boolean;
    hasEnhancedAccess?: boolean;
    requestsUsedThisMonth: number;
    requestsLimit: number | null;
    requestsRemaining: number | null;
    contactQuota: number;
  };
};

export function ParentPublishLimitsHint() {
  const { profile } = useUser();
  const [limits, setLimits] = useState<LimitsPayload["limits"] | null>(null);

  useEffect(() => {
    if (!profile || profile.role !== "parent") return;
    let cancelled = false;
    void fetch("/api/parent/limits")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LimitsPayload | null) => {
        if (!cancelled && data?.limits) setLimits(data.limits);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [profile?.id, profile?.role]);

  if (!profile || profile.role !== "parent" || !limits) return null;

  if (isVipParent(profile) || limits.isVip) {
    return (
      <Box className="mb-4 rounded-xl border border-[#00BE6E]/30 bg-[#E8FFF3]/50 px-4 py-3 text-sm text-[#006B3D]">
        <span className="font-medium">VIP 家长</span>
        ：无限发布需求，您的需求将优先展示在首页。
      </Box>
    );
  }

  if (isOrgVerifiedParent(profile) || limits.isOrgVerified) {
    return (
      <Box className="mb-4 rounded-xl border border-[#1a56db]/30 bg-blue-50/50 px-4 py-3 text-sm text-[#1e40af]">
        <span className="font-medium">机构认证</span>
        ：使用机构专属发布方式，无限发布需求并优先展示。
      </Box>
    );
  }

  if (profile.org_cert_status === "pending") {
    return (
      <Box className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        机构认证审核中，通过后将享有无限发布与联系权益。
      </Box>
    );
  }

  const remaining = limits.requestsRemaining ?? 0;
  const atLimit = remaining <= 0;

  return (
    <Box
      className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
        atLimit
          ? "border-amber-200 bg-amber-50 text-amber-900"
          : "border-gray-200 bg-gray-50 text-gray-700"
      }`}
    >
      <p>
        普通家长本月还可发布{" "}
        <span className="font-bold">{remaining}</span> / {limits.requestsLimit ?? 3}{" "}
        次需求；主动联系学生剩余{" "}
        <span className="font-bold">{limits.contactQuota}</span> 次（经客服审核）。
      </p>
      {atLimit && (
        <Link
          href="/membership"
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 underline"
        >
          <Crown className="h-3.5 w-3.5" />
          升级 VIP 无限发布并首页优先展示
        </Link>
      )}
    </Box>
  );
}
