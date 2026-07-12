"use client";

import { memo, useState } from "react";
import { Headphones } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface TutorCardContactProps {
  tutorUserId: string;
  tutorName: string;
  isVip?: boolean;
  contactQuota?: number;
  replacementContactBonus?: number;
  proactiveContactFrozen?: boolean;
  /** 本月已联系的学生 ID（额度用完后仅可继续该会话） */
  lockedContactTutorId?: string | null;
  disabled?: boolean;
  disabledReason?: string;
}

function canParentContactTutor(
  isVip: boolean,
  contactQuota: number,
  replacementContactBonus: number,
  proactiveContactFrozen: boolean,
  lockedContactTutorId: string | null | undefined,
  tutorUserId: string
): boolean {
  if (isVip) return true;
  if (replacementContactBonus > 0) return true;
  if (proactiveContactFrozen) return lockedContactTutorId === tutorUserId;
  if (contactQuota > 0) return true;
  return lockedContactTutorId === tutorUserId;
}

function TutorCardContactComponent({
  tutorUserId,
  tutorName,
  isVip = false,
  contactQuota = 1,
  replacementContactBonus = 0,
  proactiveContactFrozen = false,
  lockedContactTutorId = null,
  disabled = false,
  disabledReason,
}: TutorCardContactProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const canContact = canParentContactTutor(
    isVip,
    contactQuota,
    replacementContactBonus,
    proactiveContactFrozen,
    lockedContactTutorId,
    tutorUserId
  );

  const handleContact = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || loading || !canContact) {
      if (!isVip && !canContact) router.push("/membership");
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
      if (data.code === "PROACTIVE_FROZEN") {
        alert(data.error ?? "当前不可主动联系，请等待学生投递简历");
        return;
      }
      alert(data.error ?? "联系客服失败，请稍后重试");
      return;
    } catch {
      alert("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  const label = loading
    ? "接入中…"
    : !canContact
      ? proactiveContactFrozen
        ? "等待投递"
        : "本月额度已用完"
      : replacementContactBonus > 0
        ? "免费联系"
        : !isVip && contactQuota <= 0
          ? "继续联系"
          : "联系 TA";

  return (
    <div className="mt-3 w-full sm:mt-0">
      <Button
        type="button"
        variant="boss"
        size="sm"
        className="h-10 w-full text-sm font-semibold sm:w-auto sm:min-w-[100px]"
        onClick={handleContact}
        disabled={disabled || loading || !canContact}
      >
        <Headphones className="mr-1.5 h-4 w-4" />
        {label}
      </Button>
      {!isVip && !disabled && (
        <p className="mt-1 text-[10px] text-gray-500">
          {replacementContactBonus > 0
            ? `换人赠送免费联系 ${replacementContactBonus} 次 · 经客服审核`
            : proactiveContactFrozen
              ? "试课退出后仅可等待学生投递，或升级 VIP"
              : contactQuota > 0
                ? `本月还可主动联系 ${contactQuota} 位 · 经客服审核`
                : canContact
                  ? "本月额度已用于该学生，可继续客服会话"
                  : "本月已联系过其他学生，升级 VIP 可联系更多"}
        </p>
      )}
    </div>
  );
}

export const TutorCardContact = memo(TutorCardContactComponent);
