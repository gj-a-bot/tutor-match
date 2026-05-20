"use client";

import Link from "next/link";
import { useUser } from "@/hooks/use-user";
import { ApplyButton } from "@/components/platform/apply-button";
import { ContactSupportButton } from "@/components/platform/contact-support-button";
import {
  TutorResumeGate,
  TutorResumeRequiredPrompt,
} from "@/components/tutor/tutor-resume-gate";
import { Button } from "@/components/ui/button";

interface RequestDetailActionsProps {
  requestId: string;
  parentUserId: string;
  isOwner: boolean;
}

export function RequestDetailActions({
  requestId,
  parentUserId,
  isOwner,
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
    return (
      <TutorResumeGate>
        {({ tutorProfile, canApply, loading }) => {
          if (loading) {
            return <p className="text-sm text-gray-500">检查简历状态…</p>;
          }
          if (!canApply || !tutorProfile?.id) {
            return <TutorResumeRequiredPrompt tutorProfile={tutorProfile} />;
          }
          return (
            <div className="space-y-3">
              <ApplyButton requestId={requestId} tutorProfileId={tutorProfile.id} />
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
    return (
      <ContactSupportButton
        intent="match_request"
        relatedRequestId={requestId}
        summary="家长咨询需求撮合"
        label="联系平台客服"
        className="w-full"
      />
    );
  }

  return null;
}
