"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Brain, Target, BarChart3 } from "lucide-react";
import {
  AI_POPULAR_SUBJECTS,
  XIAO_YOU_FEATURES,
  XIAO_YOU_NAME,
  XIAO_YOU_SCOPE_HINT,
  XIAO_YOU_TITLE,
} from "@/lib/constants/ai";
import { Button } from "@/components/ui/button";
import { useAiSessions } from "@/hooks/use-ai-sessions";
import { AiSessionList } from "@/components/ai/ai-session-list";
import { AiNewSessionDialog } from "@/components/ai/ai-new-session-dialog";
import { AiVipBlocked } from "@/components/ai/ai-vip-blocked";
import { XiaoYouPrepPanel } from "@/components/ai/xiao-you-prep-panel";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/contexts/toast-context";
import { getAiAccessDeniedReason } from "@/lib/ai/access";
import { cn } from "@/lib/utils";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";

export default function AiPartnerPage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const { success, error: toastError } = useToast();
  const { sessions, quota, loading, createSession, deleteSession } =
    useAiSessions();
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);

  const accessDenied = getAiAccessDeniedReason(user, profile);
  const isTutor = profile?.role === "tutor";

  const featureIcons = {
    qa: Sparkles,
    profile: Brain,
    match: Target,
    track: BarChart3,
  } as const;
  const featureColors = {
    qa: { color: "text-[#00BE6E]", bg: "bg-[#00BE6E]/10" },
    profile: { color: "text-[#7C3AED]", bg: "bg-[#7C3AED]/10" },
    match: { color: "text-[#F9A825]", bg: "bg-[#F9A825]/10" },
    track: { color: "text-[#3B82F6]", bg: "bg-[#3B82F6]/10" },
  } as const;

  const handleCreate = async (subject: string, grade?: string) => {
    setCreating(subject);
    const { session, error: createError } = await createSession({ subject, grade });
    setCreating(null);
    if (session) {
      setShowNew(false);
      success(`已开启${subject}对话`);
      router.push(`/ai/chat/${session.id}`);
    } else {
      toastError(createError || "创建对话失败，请稍后重试");
    }
  };

  const features = XIAO_YOU_FEATURES.map((f) => ({
    ...f,
    icon: featureIcons[f.key],
    ...featureColors[f.key],
  }));

  if (authLoading || profileLoading) {
    return (
      <div className="page-container px-4 py-8">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (isTutor) {
    return <XiaoYouPrepPanel />;
  }

  if (!user) {
    return <XiaoYouPrepPanel />;
  }

  if (accessDenied) {
    return <AiVipBlocked reason={accessDenied} />;
  }

  return (
    <div className="min-h-0 pb-28">
      <div className="px-4 pt-4 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{XIAO_YOU_TITLE}</h1>
            <p className="mt-1 text-sm text-gray-500">
              你好{profile?.display_name ? `，${profile.display_name}` : ""}！
              选学科即可开聊，{XIAO_YOU_NAME}来帮你
            </p>
          </div>
          {quota && (
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                quota.remaining > 0
                  ? "bg-[#E8FFF3] text-[#00A35C]"
                  : "bg-red-50 text-red-600"
              )}
            >
              今日剩余 {quota.remaining}/{quota.limit} 轮
            </span>
          )}
        </div>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          {XIAO_YOU_SCOPE_HINT}
        </p>
      </div>

      <div className="mx-4 mb-4 grid grid-cols-2 gap-2.5">
        {features.map((f) => (
          <div
            key={f.key}
            className="rounded-xl border border-gray-100 bg-white p-3.5"
          >
            <div className={`mb-2 inline-flex rounded-lg p-2 ${f.bg}`}>
              <f.icon className={`h-4 w-4 ${f.color}`} />
            </div>
            <p className="text-sm font-medium text-gray-800">{f.title}</p>
            <p className="mt-0.5 text-xs text-gray-400">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="px-4 mb-4">
        <p className="mb-2 text-xs font-medium text-gray-500">热门学科 · 一键开聊</p>
        <div className="flex flex-wrap gap-2">
          {AI_POPULAR_SUBJECTS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={Boolean(creating) || quota?.allowed === false}
              onClick={() => void handleCreate(s)}
              className="min-h-[40px] rounded-full border border-[#00BE6E]/30 bg-[#00BE6E]/5 px-4 py-2 text-sm font-medium text-[#00A35C] touch-manipulation active:bg-[#00BE6E]/15 disabled:opacity-50"
            >
              {creating === s ? "创建中…" : s}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 mb-5">
        <Button
          className="min-h-[48px] w-full rounded-xl bg-[#00BE6E] text-base font-semibold hover:bg-[#00A35C]"
          disabled={quota?.allowed === false}
          onClick={() => setShowNew(true)}
        >
          <Sparkles className="mr-2 h-5 w-5" />
          选择更多学科
        </Button>
      </div>

      <div className="px-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">历史对话</h2>
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl bg-gray-100"
              />
            ))}
          </div>
        ) : (
          <AiSessionList
            sessions={sessions}
            onOpen={(id) => router.push(`/ai/chat/${id}`)}
            onDelete={deleteSession}
          />
        )}
      </div>

      {showNew && (
        <AiNewSessionDialog
          onConfirm={(subject, grade) => void handleCreate(subject, grade)}
          onCancel={() => setShowNew(false)}
        />
      )}
    </div>
  );
}
