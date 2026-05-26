"use client";

import { memo, useState } from "react";
import { Headphones } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface TutorCardContactProps {
  tutorUserId: string;
  tutorName: string;
  /** 是否 VIP（影响提示，不阻止联系） */
  isVip?: boolean;
  /** 本月剩余主动联系次数（普通家长） */
  contactQuota?: number;
  disabled?: boolean;
  disabledReason?: string;
}

function TutorCardContactComponent({
  tutorUserId,
  tutorName,
  isVip = false,
  contactQuota = 1,
  disabled = false,
  disabledReason,
}: TutorCardContactProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleContact = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || loading) return;

    if (!isVip && contactQuota <= 0) {
      router.push("/membership");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/platform/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: "contact_tutor",
          relatedTutorId: tutorUserId,
          summary: `家长希望联系学习伙伴：${tutorName}`,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(data.redirect ?? "/messages");
        return;
      }
      if (data.code === "QUOTA_EXCEEDED" || data.code === "VIP_REQUIRED") {
        router.push("/membership");
        return;
      }
      router.push("/messages");
    } catch {
      router.push("/messages");
    } finally {
      setLoading(false);
    }
  };

  const label = loading
    ? "接入中…"
    : !isVip && contactQuota <= 0
      ? "本月额度已用完"
      : "联系 TA";

  return (
    <div className="mt-3 w-full sm:mt-0">
      <Button
        type="button"
        variant="boss"
        size="sm"
        className="h-10 w-full text-sm font-semibold sm:w-auto sm:min-w-[100px]"
        onClick={handleContact}
        disabled={disabled || loading || (!isVip && contactQuota <= 0)}
      >
        <Headphones className="mr-1.5 h-4 w-4" />
        {label}
      </Button>
      {!isVip && !disabled && (
        <p className="mt-1 text-[10px] text-gray-500">
          本月还可主动联系 {Math.max(0, contactQuota)} 位 · 经客服审核
        </p>
      )}
    </div>
  );
}

export const TutorCardContact = memo(TutorCardContactComponent);
