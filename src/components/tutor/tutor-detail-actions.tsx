"use client";

import Link from "next/link";
import { ContactSupportButton } from "@/components/platform/contact-support-button";
import { VipBadge } from "@/components/platform/vip-badge";
import { Button } from "@/components/ui/button";

interface TutorDetailActionsProps {
  tutorUserId: string;
  tutorProfileId: string;
  tutorName: string;
  isParent: boolean;
  isVip: boolean;
}

export function TutorDetailActions({
  tutorUserId,
  tutorProfileId,
  tutorName,
  isParent,
  isVip,
}: TutorDetailActionsProps) {
  if (!isParent) {
    return (
      <p className="text-sm text-gray-500">
        您当前为学习伙伴身份，可在「找需求」中浏览并投递简历。
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {isVip && <VipBadge />}
      <ContactSupportButton
        intent="contact_tutor"
        relatedTutorId={tutorUserId}
        summary={`家长希望联系学习伙伴：${tutorName}`}
        label={isVip ? "通过平台客服联系 TA" : "升级会员后联系"}
      />
      {!isVip && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">普通会员说明</p>
          <p className="mt-1 text-amber-800">
            您可发布需求并查看主动投递的伙伴；主动联系全部伙伴需升级 VIP，由平台客服审核撮合。
          </p>
          <Link href="/membership" className="mt-3 inline-block">
            <Button variant="outline" size="sm">
              了解 VIP 会员
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
