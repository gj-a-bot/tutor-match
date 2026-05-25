"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@/hooks/use-user";

/** 大学生进入需求详情时自动记录浏览 */
export function RequestViewTracker({ requestId }: { requestId: string }) {
  const { user, profile } = useUser();
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    if (!user || profile?.role !== "tutor") return;
    sent.current = true;

    void fetch(`/api/requests/${requestId}/track-view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
  }, [requestId, user, profile?.role]);

  return null;
}
