"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Sparkles,
  Brain,
  Target,
  BarChart3,
  Crown,
  Check,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";
import {
  XIAO_YOU_FEATURES,
  XIAO_YOU_NAME,
  XIAO_YOU_SCOPE_HINT,
  XIAO_YOU_TAGLINE,
  XIAO_YOU_TITLE,
  XIAO_YOU_VIP_BENEFITS,
  XIAO_YOU_VIP_INTRO,
  XIAO_YOU_VIP_STEPS,
} from "@/lib/constants/ai";
import type { AiAccessDeniedReason } from "@/lib/ai/access";

const FEATURE_ICONS = {
  qa: Sparkles,
  profile: Brain,
  match: Target,
  track: BarChart3,
} as const;

const FEATURE_COLORS = {
  qa: { color: "text-[#00BE6E]", bg: "bg-[#00BE6E]/10" },
  profile: { color: "text-[#7C3AED]", bg: "bg-[#7C3AED]/10" },
  match: { color: "text-[#F9A825]", bg: "bg-[#F9A825]/10" },
  track: { color: "text-[#3B82F6]", bg: "bg-[#3B82F6]/10" },
} as const;

function XiaoYouIntroHero({ badge }: { badge: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#E8FFF3] via-white to-[#FFF8E1] p-5 shadow-card border border-[#00BE6E]/15">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#00BE6E]/10" />
      <div className="relative flex items-start gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#00BE6E] text-lg font-bold text-white shadow-sm">
          优
        </div>
        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
            {badge}
          </span>
          <h1 className="mt-2 text-xl font-bold text-gray-900">{XIAO_YOU_TITLE}</h1>
          <p className="mt-1 text-sm text-gray-600">{XIAO_YOU_TAGLINE}</p>
        </div>
      </div>
      <p className="relative mt-4 text-sm leading-relaxed text-gray-700">{XIAO_YOU_VIP_INTRO}</p>
      <p className="relative mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-amber-700">
        {XIAO_YOU_SCOPE_HINT}
      </p>
    </div>
  );
}

function XiaoYouFeatureGrid() {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-gray-800">{XIAO_YOU_NAME}能帮您做什么</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {XIAO_YOU_FEATURES.map((f) => {
          const Icon = FEATURE_ICONS[f.key];
          const style = FEATURE_COLORS[f.key];
          return (
            <div
              key={f.key}
              className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm"
            >
              <div className={cn("mb-2 inline-flex rounded-lg p-2", style.bg)}>
                <Icon className={cn("h-4 w-4", style.color)} />
              </div>
              <p className="text-sm font-medium text-gray-800">{f.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function XiaoYouSteps() {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold text-gray-800">开通后怎么用</h2>
      <ol className="space-y-3">
        {XIAO_YOU_VIP_STEPS.map((item) => (
          <li key={item.step} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8FFF3] text-xs font-bold text-[#00A35C]">
              {item.step}
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800">{item.title}</p>
              <p className="text-xs text-gray-500">{item.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function VipUpgradeCard({
  onUpgrade,
  loading,
  error,
}: {
  onUpgrade?: () => void;
  loading?: boolean;
  error?: string;
}) {
  return (
    <div className="rounded-2xl border-2 border-[#00BE6E] bg-gradient-to-b from-[#E8FFF3]/60 to-white p-5 shadow-card">
      <div className="flex items-center gap-2">
        <Crown className="h-5 w-5 text-amber-500" />
        <h2 className="text-base font-bold text-[#00A35C]">VIP 家长专属</h2>
      </div>
      <p className="mt-2 text-3xl font-black text-[#00BE6E]">
        ¥{VIP_MEMBERSHIP_PRICE}
        <span className="text-base font-normal text-gray-500">/年</span>
      </p>
      <ul className="mt-4 space-y-2">
        {XIAO_YOU_VIP_BENEFITS.map((item) => (
          <li key={item} className="flex gap-2 text-sm text-gray-700">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00BE6E]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {onUpgrade ? (
        <Button
          className="mt-5 min-h-[48px] w-full rounded-xl text-base font-semibold"
          variant="boss"
          disabled={loading}
          onClick={onUpgrade}
        >
          {loading ? "跳转客服中…" : "立即开通 VIP"}
        </Button>
      ) : (
        <Link href="/membership" className="mt-5 block">
          <Button className="min-h-[48px] w-full rounded-xl text-base font-semibold" variant="boss">
            了解会员并开通
          </Button>
        </Link>
      )}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      <Link
        href="/membership"
        className="mt-3 flex items-center justify-center gap-0.5 text-sm text-[#00A35C]"
      >
        查看完整会员权益
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function ParentNotVipView() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const startUpgrade = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/membership/start-upgrade", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "开通失败，请稍后重试");
        setLoading(false);
        return;
      }
      if (data.redirect) {
        router.push(data.redirect);
        return;
      }
      router.push("/membership");
    } catch {
      setError("网络错误，请稍后重试");
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-32 pt-4">
      <XiaoYouIntroHero badge="VIP 家长专属" />
      <XiaoYouFeatureGrid />
      <XiaoYouSteps />
      <VipUpgradeCard onUpgrade={() => void startUpgrade()} loading={loading} error={error} />
      <p className="text-center text-xs text-gray-400">
        普通家长仍可免费发布需求、处理投递简历
      </p>
      <Link href="/requests/new" className="block text-center text-sm text-[#00A35C]">
        先发布学习需求 →
      </Link>
    </div>
  );
}

function GuestView() {
  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-32 pt-4">
      <XiaoYouIntroHero badge="登录后开通 VIP 可用" />
      <XiaoYouFeatureGrid />
      <XiaoYouSteps />
      <VipUpgradeCard />
      <Link
        href={`/auth/login?redirect=${encodeURIComponent("/ai")}`}
        className="block"
      >
        <Button className="min-h-[48px] w-full rounded-xl text-base" variant="boss">
          登录 / 注册
        </Button>
      </Link>
      <p className="text-center text-xs text-gray-400">
        已是 VIP 家长？登录后即可向{XIAO_YOU_NAME}提问
      </p>
    </div>
  );
}

function OrgBlockedView() {
  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-32 pt-4">
      <div className="rounded-2xl border border-[#1a56db]/20 bg-blue-50/50 p-5 shadow-card">
        <h1 className="text-xl font-bold text-gray-900">{XIAO_YOU_NAME}暂不可用</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          机构认证账号专注于招聘发布与面向家长的服务展示，不提供{XIAO_YOU_NAME}学习助手。
        </p>
      </div>
      <Link href="/parent" className="block">
        <Button className="min-h-[48px] w-full rounded-xl text-base font-semibold" variant="boss">
          去发布招聘
        </Button>
      </Link>
      <Link
        href="/requests/new?audience=parent"
        className="block text-center text-sm text-[#00A35C]"
      >
        面向家长发布服务信息 →
      </Link>
    </div>
  );
}

export function AiVipBlocked({ reason }: { reason: AiAccessDeniedReason }) {
  if (reason === "guest") return <GuestView />;
  if (reason === "org") return <OrgBlockedView />;
  return <ParentNotVipView />;
}
