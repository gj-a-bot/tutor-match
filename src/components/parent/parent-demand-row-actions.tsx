"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TutorCardContact } from "@/components/tutor/tutor-card-contact";
import type { InterestedTutorRow } from "@/lib/platform/request-views";

type Props = {
  row: InterestedTutorRow;
  isVip: boolean;
  contactQuota: number;
  replacementContactBonus?: number;
  proactiveContactFrozen?: boolean;
  lockedContactTutorId?: string | null;
};

export function ParentDemandRowActions({
  row,
  isVip,
  contactQuota,
  replacementContactBonus = 0,
  proactiveContactFrozen = false,
  lockedContactTutorId = null,
}: Props) {
  const 已投递 = row.sources.includes("applied");
  const requestId = row.requestIds[0];

  if (已投递 && requestId) {
    return (
      <div className="mt-3">
        <Link href={`/requests/${requestId}/applications`}>
          <Button variant="boss" size="sm" className="h-10 w-full text-sm font-semibold">
            <FileText className="mr-1.5 h-4 w-4" />
            处理投递
          </Button>
        </Link>
        <p className="mt-1 text-[10px] text-gray-500">不占主动联系次数</p>
      </div>
    );
  }

  if (isVip || contactQuota > 0 || replacementContactBonus > 0) {
    return (
      <TutorCardContact
        tutorUserId={row.tutorUserId}
        tutorName={row.tutorProfile.name}
        isVip={isVip}
        contactQuota={contactQuota}
        replacementContactBonus={replacementContactBonus}
        proactiveContactFrozen={proactiveContactFrozen}
        lockedContactTutorId={lockedContactTutorId}
      />
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-2.5 text-center text-xs text-gray-600">
      {proactiveContactFrozen
        ? "试课退出后不可再主动联系，请等待学生投递或"
        : "本月主动联系已用完，等学生投递或"}
      <Link href="/membership" className="mx-0.5 font-medium text-amber-800 underline">
        开 VIP
      </Link>
    </div>
  );
}
