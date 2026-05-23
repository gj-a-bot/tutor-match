"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/contexts/toast-context";
import { useLoginRequired } from "@/components/auth/login-required-dialog";
import { useUser } from "@/hooks/use-user";
import { cn } from "@/lib/utils";
import { isRequestOpenForApplications } from "@/lib/platform/request-lifecycle";
import { getTutorApplicationDisplay } from "@/lib/platform/application-status";
import type { RequestLifecycleStatus } from "@/types/platform";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";

interface ApplyRequestButtonProps {
  requestId: string;
  requestTitle?: string;
  lifecycle?: RequestLifecycleStatus | string | null;
  className?: string;
  size?: "default" | "compact";
  initialApplied?: boolean;
  initialApplication?: MineApplicationItem | null;
  showBadge?: boolean;
}

const TONE_BUTTON_CLASS: Record<string, string> = {
  waiting: "bg-amber-50 text-amber-800 border border-amber-200",
  pending: "bg-sky-50 text-sky-800 border border-sky-200",
  accepted: "bg-[#E8FFF3] text-[#009A59] border border-[#B8E6D0]",
  rejected: "bg-gray-100 text-gray-500 border border-gray-200",
};

export function ApplyRequestButton({
  requestId,
  requestTitle,
  lifecycle = "open",
  className,
  size = "default",
  initialApplied = false,
  initialApplication = null,
  showBadge = false,
}: ApplyRequestButtonProps) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const { openLogin } = useLoginRequired();
  const { user, profile, authLoading } = useUser();

  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState(initialApplied);
  const [application, setApplication] = useState<MineApplicationItem | null>(
    initialApplication
  );
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tutorProfileId, setTutorProfileId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const canApply = isRequestOpenForApplications(
    (lifecycle as RequestLifecycleStatus) ?? "open"
  );

  const loadState = useCallback(async () => {
    if (!user || profile?.role !== "tutor") {
      setChecking(false);
      return;
    }
    setChecking(true);
    try {
      const [briefRes, mineRes] = await Promise.all([
        fetch("/api/tutor/profile-brief", { cache: "no-store" }),
        fetch(`/api/applications/mine?requestIds=${requestId}`, {
          cache: "no-store",
        }),
      ]);
      const brief = await briefRes.json();
      if (briefRes.ok && brief.tutorProfileId) {
        setTutorProfileId(brief.tutorProfileId);
      }
      const mine = await mineRes.json();
      const app = mine.applications?.[requestId] as MineApplicationItem | undefined;
      if (mineRes.ok && app) {
        setApplied(true);
        setApplication(app);
      } else {
        setApplied(false);
        setApplication(null);
      }
    } catch {
      /* ignore */
    }
    setChecking(false);
  }, [user, profile?.role, requestId]);

  useEffect(() => {
    if (!authLoading) void loadState();
  }, [authLoading, loadState]);

  useEffect(() => {
    if (!applied || !user) return;
    const shouldPoll =
      application?.tone === "waiting" || application?.tone === "pending";
    if (!shouldPoll) return;

    const t = setInterval(() => {
      if (document.visibilityState === "visible") void loadState();
    }, 20000);
    return () => clearInterval(t);
  }, [applied, application?.tone, user, loadState]);

  const onOpenConfirm = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (applied || !canApply) return;
    if (!user) {
      openLogin("/requests");
      return;
    }
    if (profile?.role !== "tutor") {
      toastError("请使用大学生账号接单");
      return;
    }
    if (!tutorProfileId) {
      router.push("/tutor/edit");
      return;
    }
    setError("");
    setOpen(true);
  };

  const submit = async () => {
    if (!tutorProfileId || loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, tutorProfileId }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "投递失败";
        if (msg.includes("已投递")) {
          setApplied(true);
          setOpen(false);
          void loadState();
          success("您已投递过该需求");
        } else {
          setError(msg);
          if (data.redirect) router.push(data.redirect);
        }
        setLoading(false);
        return;
      }
      setApplied(true);
      const display = getTutorApplicationDisplay("pending", null);
      setApplication({
        id: data.id ?? "",
        status: "pending",
        parentViewedAt: null,
        label: display.label,
        tone: display.tone,
        createdAt: new Date().toISOString(),
      });
      setOpen(false);
      success("已成功投递，等待家长确认");
    } catch {
      setError("网络错误，请重试");
    }
    setLoading(false);
  };

  const btnClass =
    size === "compact"
      ? "h-10 rounded-xl text-sm font-bold"
      : "h-11 rounded-xl text-[15px] font-black";

  const statusLabel = application?.label ?? "已投递";
  const toneClass =
    TONE_BUTTON_CLASS[application?.tone ?? "waiting"] ??
    TONE_BUTTON_CLASS.waiting;

  if (checking && user) {
    return (
      <button
        type="button"
        disabled
        className={cn("w-full bg-gray-100 text-gray-400", btnClass, className)}
        onClick={(e) => e.stopPropagation()}
      >
        加载中…
      </button>
    );
  }

  if (applied && application) {
    return (
      <div className={cn("w-full space-y-1.5", className)} onClick={(e) => e.stopPropagation()}>
        {showBadge && (
          <div className="flex justify-end">
            <span
              className={cn(
                "rounded-lg border px-2 py-0.5 text-[10px] font-semibold",
                toneClass
              )}
            >
              {statusLabel}
            </span>
          </div>
        )}
        <button
          type="button"
          disabled
          className={cn("w-full cursor-not-allowed", btnClass, toneClass)}
        >
          {statusLabel}
        </button>
      </div>
    );
  }

  if (applied) {
    return (
      <button
        type="button"
        disabled
        className={cn(
          "w-full cursor-not-allowed bg-gray-200 text-gray-500",
          btnClass,
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        待查看
      </button>
    );
  }

  if (!canApply) {
    return (
      <button
        type="button"
        disabled
        className={cn(
          "w-full cursor-not-allowed bg-gray-100 text-gray-400",
          btnClass,
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        暂不可接单
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={onOpenConfirm}
        className={cn(
          "w-full bg-gradient-to-r from-[#FFD54F] to-[#FFC107] text-[#1a1a1a] shadow-md active:scale-[0.98]",
          btnClass,
          className
        )}
      >
        立即接单
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-lg">
              确认投递该家教订单？
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-gray-500">
              {requestTitle
                ? `将向家长投递您的简历：${requestTitle}`
                : "确认后将自动把您的简历发送给家长，等待家长确认。"}
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p className="text-center text-sm text-destructive">{error}</p>
          )}
          {(error.includes("简历") || error.includes("审核")) && (
            <p className="text-center">
              <Link href="/tutor/edit" className="text-sm text-[#00BE6E] underline">
                去完善简历
              </Link>
            </p>
          )}
          <DialogFooter className="flex-row gap-3 sm:justify-center">
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] flex-1 rounded-xl"
              disabled={loading}
              onClick={() => setOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="boss"
              className="min-h-[44px] flex-1 rounded-xl"
              disabled={loading}
              onClick={() => void submit()}
            >
              {loading ? "投递中…" : "确认投递"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
