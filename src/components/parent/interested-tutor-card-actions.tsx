"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TutorCardContact } from "@/components/tutor/tutor-card-contact";
import type { InterestedTutorRow } from "@/lib/platform/request-views";

interface InterestedTutorCardActionsProps {
  row: InterestedTutorRow;
  isVip: boolean;
  contactQuota: number;
  lockedContactTutorId?: string | null;
}

/** 感兴趣列表：已投递走简历审核，未投递仅 VIP/有额度可主动联系 */
export function InterestedTutorCardActions({
  row,
  isVip,
  contactQuota,
  lockedContactTutorId = null,
}: InterestedTutorCardActionsProps) {
  const hasApplied = row.sources.includes("applied");
  const requestId = row.requestIds[0];
  const canProactiveContact = isVip || contactQuota > 0;

  if (hasApplied && requestId) {
    return (
      <div className="mt-3">
        <Link href={`/requests/${requestId}/applications`}>
          <Button variant="boss" size="sm" className="h-10 w-full text-sm font-semibold">
            <FileText className="mr-1.5 h-4 w-4" />
            查看投递 / 接受简历
          </Button>
        </Link>
        <p className="mt-1 text-[10px] text-gray-500">
          学生已投递，请在此处理简历（不占用主动联系额度）
        </p>
      </div>
    );
  }

  if (canProactiveContact) {
    return (
      <TutorCardContact
        tutorUserId={row.tutorUserId}
        tutorName={row.tutorProfile.name}
        isVip={isVip}
        contactQuota={contactQuota}
        lockedContactTutorId={lockedContactTutorId}
      />
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-2.5 text-center">
      <p className="text-xs text-gray-600 leading-relaxed">
        本月主动联系额度已用完，请等待学生投递简历，或
        <Link href="/membership" className="mx-0.5 font-medium text-amber-800 underline">
          升级 VIP
        </Link>
      </p>
    </div>
  );
}
