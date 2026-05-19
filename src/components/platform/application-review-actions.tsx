"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
  const [loading, setLoading] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState("");

  if (currentStatus === "accepted" || currentStatus === "rejected") {
    return (
      <p className="text-sm text-gray-500">
        {currentStatus === "accepted" ? "已接收该伙伴" : "已拒绝"}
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
        return;
      }
      onUpdated?.(action);
    } catch {
      setError("网络错误");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="boss"
          disabled={!!loading}
          onClick={() => update("accepted")}
        >
          {loading === "accept" ? "处理中…" : "接收"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!!loading}
          onClick={() => update("rejected")}
        >
          {loading === "reject" ? "处理中…" : "拒绝"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
