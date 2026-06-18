"use client";

import Link from "next/link";
import { ContactSupportButton } from "@/components/platform/contact-support-button";
import { VipBadge } from "@/components/platform/vip-badge";
import { TUTOR_STATUS_UI } from "@/lib/platform/tutor-status";
import type { TutorCurrentStatus } from "@/types/platform";

interface TutorDetailActionsProps {
  tutorUserId: string;
  tutorName: string;
  isParent: boolean;
  isVip: boolean;
  contactQuota?: number;
  replacementContactBonus?: number;
  proactiveContactFrozen?: boolean;
  lockedContactTutorId?: string | null;
  contactDisabled?: boolean;
  tutorStatus?: TutorCurrentStatus | string | null;
}

export function TutorDetailActions({
  tutorUserId,
  tutorName,
  isParent,
  isVip,
  contactQuota = 1,
  replacementContactBonus = 0,
  proactiveContactFrozen = false,
  lockedContactTutorId = null,
  contactDisabled = false,
  tutorStatus,
}: TutorDetailActionsProps) {
  const statusUi =
    TUTOR_STATUS_UI[(tutorStatus ?? "available") as TutorCurrentStatus] ??
    TUTOR_STATUS_UI.available;

  const canContact =
    isVip ||
    replacementContactBonus > 0 ||
    (!proactiveContactFrozen && contactQuota > 0) ||
    lockedContactTutorId === tutorUserId;

  const quotaBlocked = isParent && !isVip && !canContact;

  if (!isParent) {
    return (
      <p className="text-sm text-gray-500">
        您当前为学习伙伴身份，可在「需求市场」中浏览并投递简历。
      </p>
    );
  }

  return (
    <div className="w-full space-y-3">
      {isVip && <VipBadge />}
      <ContactSupportButton
        intent="contact_tutor"
        relatedTutorId={tutorUserId}
        summary={`家长希望联系学习伙伴：${tutorName}`}
        label={
          quotaBlocked
            ? proactiveContactFrozen
              ? "等待学生投递"
              : "本月额度已用完"
            : replacementContactBonus > 0
              ? "免费联系客服"
              : !isVip && contactQuota <= 0
                ? "继续联系客服"
                : "联系平台客服撮合"
        }
        className="w-full"
        disabled={contactDisabled || quotaBlocked}
        disabledReason={
          contactDisabled
            ? `${statusUi.dot} ${statusUi.label}：当前无法联系，请选择其他伙伴`
            : quotaBlocked
              ? proactiveContactFrozen
                ? "试课退出后仅可等待学生投递简历，或升级 VIP"
                : "本月已联系过其他学生，升级 VIP 后可联系更多"
              : undefined
        }
      />
      {!isVip && (
        <div className="rounded-2xl border border-[#FFE082] bg-[#FFF8E1] p-3.5 text-sm text-[#5c4d00]">
          <p className="font-semibold">普通家长说明</p>
          <p className="mt-1 text-xs leading-relaxed">
            {replacementContactBonus > 0
              ? `您有 ${replacementContactBonus} 次换人赠送的免费主动联系（经客服审核）。`
              : proactiveContactFrozen
                ? "试课退出后不可再主动联系，请等待学生向您的需求投递简历。"
                : contactQuota > 0
                  ? `每月可主动联系 1 位学生（剩余 ${contactQuota} 次），经平台客服审核撮合。`
                  : canContact
                    ? "本月额度已用于该学生，可继续通过客服沟通；无法再联系其他学生。"
                    : "本月已用完主动联系额度，无法再向其他学生发起联系。"}
          </p>
          <Link
            href="/membership"
            className="mt-2 inline-block text-xs font-semibold underline"
          >
            升级 VIP 可联系更多学生 →
          </Link>
        </div>
      )}
    </div>
  );
}
