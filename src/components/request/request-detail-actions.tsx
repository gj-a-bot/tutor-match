"use client";

import Link from "next/link";
import { useUser } from "@/hooks/use-user";
import { ApplyRequestButton } from "@/components/application/apply-request-button";
import { RequestInterestButton } from "@/components/request/request-interest-button";
import { ContactSupportButton } from "@/components/platform/contact-support-button";
import {
  TutorResumeGate,
  TutorResumeRequiredPrompt,
} from "@/components/tutor/tutor-resume-gate";
import { Button } from "@/components/ui/button";
import { canContactForRequest } from "@/lib/platform/request-lifecycle";

interface RequestDetailActionsProps {
  requestId: string;
  parentUserId: string;
  isOwner: boolean;
  lifecycleStatus?: string | null;
  canApply?: boolean;
}

export function RequestDetailActions({
  requestId,
  parentUserId,
  isOwner,
  lifecycleStatus = "open",
  canApply = true,
}: RequestDetailActionsProps) {
  const { user, profile } = useUser();

  if (!user) {
    return (
      <Link href={`/auth/login?redirect=${encodeURIComponent(`/requests/${requestId}`)}`} className="block">
        <Button variant="boss" size="lg" className="w-full sm:w-auto">
          登录后投递
        </Button>
      </Link>
    );
  }

  if (profile?.role === "tutor") {
    if (!canApply || lifecycleStatus !== "open") {
      return (
        <p className="text-sm text-amber-700">
          {lifecycleStatus === "open"
            ? "当前暂不可投递"
            : "该需求已匹配老师，不再接受投递"}
        </p>
      );
    }
    return (
      <TutorResumeGate>
        {({ tutorProfile, canApply: resumeOk, loading }) => {
          if (loading) {
            return <p className="text-sm text-gray-500">检查简历状态…</p>;
          }
          if (!resumeOk || !tutorProfile?.id) {
            return <TutorResumeRequiredPrompt tutorProfile={tutorProfile} />;
          }
          return (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ApplyRequestButton
                requestId={requestId}
                lifecycle={lifecycleStatus}
                className="sm:max-w-xs"
              />
              <RequestInterestButton requestId={requestId} />
            </div>
          );
        }}
      </TutorResumeGate>
    );
  }

  if (profile?.role === "parent" && isOwner) {
    return (
      <div className="space-y-3">
        <Link href={`/requests/${requestId}/applications`} className="block">
          <Button variant="boss" size="lg" className="w-full sm:w-auto">
            查看收到的简历
          </Button>
        </Link>
        <p className="text-xs text-gray-500">
          学习伙伴投递后，您可在此查看完整简历并选择接收或拒绝。
        </p>
      </div>
    );
  }

  if (profile?.role === "parent") {
    const canContact = canContactForRequest(lifecycleStatus);
    return (
      <ContactSupportButton
        intent="match_request"
        relatedRequestId={requestId}
        summary="家长咨询需求撮合"
        label="联系平台客服"
        className="w-full"
        disabled={!canContact}
        disabledReason={
          !canContact ? "该需求已匹配老师或已关闭，无法发起新的联系" : undefined
        }
      />
    );
  }

  return null;
}
