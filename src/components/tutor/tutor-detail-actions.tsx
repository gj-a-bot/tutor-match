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
  contactDisabled?: boolean;
  tutorStatus?: TutorCurrentStatus | string | null;
}

export function TutorDetailActions({
  tutorUserId,
  tutorName,
  isParent,
  isVip,
  contactQuota = 1,
  contactDisabled = false,
  tutorStatus,
}: TutorDetailActionsProps) {
  const statusUi =
    TUTOR_STATUS_UI[(tutorStatus ?? "available") as TutorCurrentStatus] ??
    TUTOR_STATUS_UI.available;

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
        label="联系平台客服撮合"
        className="w-full"
        disabled={contactDisabled}
        disabledReason={
          contactDisabled
            ? `${statusUi.dot} ${statusUi.label}：当前无法联系，请选择其他伙伴`
            : undefined
        }
      />
      {!isVip && (
        <div className="rounded-2xl border border-[#FFE082] bg-[#FFF8E1] p-3.5 text-sm text-[#5c4d00]">
          <p className="font-semibold">普通家长说明</p>
          <p className="mt-1 text-xs leading-relaxed">
            可浏览全部大学生资料。主动联系客服剩余{" "}
            <span className="font-bold">{Math.max(0, contactQuota)}</span> 次；
            若该同学已投递您的需求，联系不扣次数。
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
