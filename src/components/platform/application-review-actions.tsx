"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/contexts/toast-context";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import type { ApplicationStatus } from "@/types/platform";

interface ApplicationReviewActionsProps {
  applicationId: string;
  currentStatus: ApplicationStatus;
  onUpdated?: (status: ApplicationStatus) => void;
}

export function ApplicationReviewActions({
  applicationId,
  currentStatus,
  onUpdated,
}: ApplicationReviewActionsProps) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const { refreshUnread } = useUnreadMessages();
  const [loading, setLoading] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState("");

  if (currentStatus === "accepted" || currentStatus === "rejected") {
    return (
      <p className="text-sm text-gray-500">
        {currentStatus === "accepted" ? "已接受 · 可前往客服沟通" : "已拒绝"}
      </p>
    );
  }

  const update = async (action: "accepted" | "rejected") => {
    setLoading(action === "accepted" ? "accept" : "reject");
    setError("");
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "操作失败");
        toastError(data.error || "操作失败");
        return;
      }
      onUpdated?.(action);
      void refreshUnread();
      if (action === "accepted") {
        success("已接受申请，正在进入客服会话");
        router.push(data.redirect ?? "/messages");
      } else {
        success("已拒绝该申请");
      }
    } catch {
      setError("网络错误");
      toastError("网络错误");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex w-full flex-col gap-2 sm:items-end">
      <div className="flex w-full gap-2 sm:w-auto">
        <Button
          size="sm"
          variant="boss"
          className="min-h-[44px] flex-1 rounded-xl sm:min-h-0 sm:flex-none"
          disabled={!!loading}
          onClick={() => void update("accepted")}
        >
          {loading === "accept" ? "处理中…" : "接受"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="min-h-[44px] flex-1 rounded-xl sm:min-h-0 sm:flex-none"
          disabled={!!loading}
          onClick={() => void update("rejected")}
        >
          {loading === "reject" ? "处理中…" : "拒绝"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
