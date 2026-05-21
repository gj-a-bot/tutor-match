"use client";

import Link from "next/link";
import { ContactSupportButton } from "@/components/platform/contact-support-button";
import { VipBadge } from "@/components/platform/vip-badge";
import { Button } from "@/components/ui/button";
import { TUTOR_STATUS_UI } from "@/lib/platform/tutor-status";
import type { TutorCurrentStatus } from "@/types/platform";

interface TutorDetailActionsProps {
  tutorUserId: string;
  tutorProfileId: string;
  tutorName: string;
  isParent: boolean;
  isVip: boolean;
  contactDisabled?: boolean;
  tutorStatus?: TutorCurrentStatus | string | null;
}

export function TutorDetailActions({
  tutorUserId,
  tutorProfileId,
  tutorName,
  isParent,
  isVip,
  contactDisabled = false,
  tutorStatus,
}: TutorDetailActionsProps) {
  const statusUi =
    TUTOR_STATUS_UI[(tutorStatus ?? "available") as TutorCurrentStatus] ??
    TUTOR_STATUS_UI.available;
  if (!isParent) {
    return (
      <p className="text-sm text-gray-500">
        您当前为学习伙伴身份，可在「找需求」中浏览并投递简历。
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
        label={isVip ? "通过平台客服联系 TA" : "升级会员后联系"}
        className="w-full"
        disabled={contactDisabled}
        disabledReason={
          contactDisabled
            ? `${statusUi.dot} ${statusUi.label}：当前无法联系，请选择其他伙伴或由客服推荐`
            : undefined
        }
      />
      {!isVip && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">普通会员说明</p>
          <p className="mt-1 text-amber-800">
            您可发布需求并查看主动投递的伙伴；主动联系全部伙伴需升级 VIP，由平台客服审核撮合。
          </p>
          <Link href="/membership" className="mt-3 block">
            <Button variant="outline" className="w-full sm:w-auto">
              了解 VIP 会员
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
