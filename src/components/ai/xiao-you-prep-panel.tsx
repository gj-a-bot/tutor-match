"use client";

import { useEffect, useState } from "react";
import { Sparkles, BookOpenCheck } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/contexts/toast-context";
import {
  PREP_ASSISTANT_DISCLAIMER,
  XIAO_YOU_PREP_TAGLINE,
  XIAO_YOU_TITLE,
} from "@/lib/constants/ai";
import {
  PrepAssistantForm,
  type PrepAssistantFormValues,
} from "@/components/ai/prep-assistant-form";
import {
  PrepAssistantLoginPrompt,
  PrepAssistantResultView,
} from "@/components/ai/prep-assistant-result";
import {
  XiaoYouPrepActiveBanner,
  XiaoYouPrepBlocked,
} from "@/components/ai/xiao-you-prep-blocked";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import type { PrepAssistantResult } from "@/types/ai";
import type {
  TutorPrepAccessContext,
  TutorPrepAccessReason,
} from "@/lib/ai/tutor-prep-access";

/** 大学生在「小优」页使用的备课助手（须已接单且未结算） */
export function XiaoYouPrepPanel() {
  const { user, profile, authLoading, profileLoading } = useUser();
  const { error: toastError } = useToast();
  const [loading, setLoading] = useState(false);
  const [accessLoading, setAccessLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [blockReason, setBlockReason] = useState<TutorPrepAccessReason | undefined>();
  const [blockMessage, setBlockMessage] = useState<string | undefined>();
  const [orderContext, setOrderContext] = useState<TutorPrepAccessContext | undefined>();
  const [result, setResult] = useState<PrepAssistantResult | null>(null);
  const [formDefaults, setFormDefaults] = useState<Partial<PrepAssistantFormValues>>({});

  const showSkeleton = authLoading || (user && profileLoading && !profile);

  useEffect(() => {
    if (!user || profile?.role !== "tutor") {
      setAccessLoading(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      setAccessLoading(true);
      try {
        const res = await fetch("/api/ai/tutor/prep/access", { credentials: "include" });
        const data = (await res.json().catch(() => ({}))) as {
          allowed?: boolean;
          reason?: TutorPrepAccessReason;
          message?: string;
          context?: TutorPrepAccessContext;
          error?: string;
        };

        if (cancelled) return;

        if (!res.ok) {
          setAllowed(false);
          setBlockMessage(data.error ?? "暂时无法使用小优");
          return;
        }

        setAllowed(Boolean(data.allowed));
        setBlockReason(data.reason);
        setBlockMessage(data.message);
        setOrderContext(data.context);

        if (data.allowed && data.context) {
          setFormDefaults({
            grade: data.context.grade ?? "",
            subject: data.context.subject ?? "",
          });
        }
      } catch {
        if (!cancelled) {
          setAllowed(false);
          setBlockMessage("加载订单状态失败，请刷新重试");
        }
      } finally {
        if (!cancelled) setAccessLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, profile?.role]);

  const handleGenerate = async (values: PrepAssistantFormValues) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/ai/tutor/prep/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        result?: PrepAssistantResult;
        reason?: TutorPrepAccessReason;
      };
      if (!res.ok) {
        if (data.reason) {
          setAllowed(false);
          setBlockReason(data.reason);
          setBlockMessage(data.error);
        }
        toastError(data.error || "生成失败，请稍后重试");
        return;
      }
      if (data.result) {
        setResult(data.result);
      }
    } catch {
      toastError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  if (showSkeleton || accessLoading) {
    return (
      <div className="page-container px-4 py-8">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page-container mx-auto max-w-lg px-4 pb-32 pt-4">
        <XiaoYouPrepHero displayName={null} />
        <PrepAssistantLoginPrompt redirect="/ai" />
      </div>
    );
  }

  return (
    <div className="page-container mx-auto max-w-lg px-4 pb-32 pt-4">
      <XiaoYouPrepHero displayName={profile?.display_name} />

      {!allowed ? (
        <XiaoYouPrepBlocked reason={blockReason} message={blockMessage} />
      ) : result ? (
        <PrepAssistantResultView result={result} onReset={() => setResult(null)} />
      ) : (
        <>
          <XiaoYouPrepActiveBanner
            subject={orderContext?.subject}
            grade={orderContext?.grade}
          />
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <PrepAssistantForm
              loading={loading}
              defaultValues={formDefaults}
              onSubmit={(values) => void handleGenerate(values)}
            />
          </div>
          <p className="mt-4 text-center text-xs text-gray-400">{PREP_ASSISTANT_DISCLAIMER}</p>
        </>
      )}
    </div>
  );
}

function XiaoYouPrepHero({ displayName }: { displayName?: string | null }) {
  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-[#00BE6E]/15 bg-gradient-to-br from-[#E8FFF3] via-white to-[#FFF8E1] p-5 shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#00BE6E] text-lg font-bold text-white shadow-sm">
          优
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-gray-900">{XIAO_YOU_TITLE}</h1>
          <p className="mt-1 text-sm text-gray-600">
            你好{displayName ? `，${displayName}` : ""}！{XIAO_YOU_PREP_TAGLINE}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/80 bg-white/70 p-3">
          <BookOpenCheck className="mb-1 h-4 w-4 text-[#00BE6E]" />
          <p className="text-xs font-medium text-gray-800">教案框架</p>
          <p className="mt-0.5 text-[11px] text-gray-500">目标、步骤、练习</p>
        </div>
        <div className="rounded-xl border border-white/80 bg-white/70 p-3">
          <Sparkles className="mb-1 h-4 w-4 text-[#F9A825]" />
          <p className="text-xs font-medium text-gray-800">资源推荐</p>
          <p className="mt-0.5 text-[11px] text-gray-500">课件网站与关键词</p>
        </div>
      </div>
    </div>
  );
}
