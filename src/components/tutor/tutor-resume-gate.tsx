"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useUser } from "@/hooks/use-user";
import {
  canTutorApply,
  getResumeIncompleteMessage,
  getResumeMissingFields,
  getTutorApplyBlockMessage,
  getTutorApplyBlockReason,
  RESUME_FIELD_LABELS,
  TUTOR_RESUME_STATUS_SELECT,
  type TutorResumeStatusRow,
} from "@/lib/tutor/resume";
import { Button } from "@/components/ui/button";
import { Box } from "@/components/ui/box";

interface TutorResumeGateProps {
  children: (ctx: {
    tutorProfile: TutorResumeStatusRow | null;
    canApply: boolean;
    loading: boolean;
  }) => ReactNode;
}

/** 学生端：检查简历是否可投递 */
export function TutorResumeGate({ children }: TutorResumeGateProps) {
  const { user, profile, supabase } = useUser();
  const [tutorProfile, setTutorProfile] = useState<TutorResumeStatusRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || profile?.role !== "tutor") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from("tutor_profiles")
          .select(TUTOR_RESUME_STATUS_SELECT)
          .eq("user_id", user.id)
          .maybeSingle();
        if (!cancelled) setTutorProfile((data as TutorResumeStatusRow | null) ?? null);
      } catch {
        if (!cancelled) setTutorProfile(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, profile?.role, supabase]);

  return (
    <>
      {children({
        tutorProfile,
        canApply: canTutorApply(tutorProfile),
        loading,
      })}
    </>
  );
}

export function TutorResumeRequiredPrompt({
  tutorProfile,
}: {
  tutorProfile: TutorResumeStatusRow | null;
}) {
  const reason = getTutorApplyBlockReason(tutorProfile);
  const missing = getResumeMissingFields(tutorProfile);
  const blockMessage = getTutorApplyBlockMessage(reason);
  const incompleteMessage = getResumeIncompleteMessage(tutorProfile);

  const isPending = reason === "pending_review";
  const isRejected = reason === "rejected";
  const needsEdit = reason === "no_profile" || reason === "incomplete" || isRejected;

  return (
    <Box
      className={`rounded-xl border p-5 ${
        isPending
          ? "border-blue-200 bg-blue-50"
          : isRejected
            ? "border-red-200 bg-red-50"
            : "border-amber-200 bg-amber-50"
      }`}
    >
      <p
        className={`font-medium ${
          isPending ? "text-blue-900" : isRejected ? "text-red-900" : "text-amber-900"
        }`}
      >
        {isPending
          ? "简历审核中"
          : isRejected
            ? "简历未通过审核"
            : "请先完善学习伙伴简历"}
      </p>
      <p
        className={`mt-2 text-sm ${
          isPending ? "text-blue-800" : isRejected ? "text-red-800" : "text-amber-800"
        }`}
      >
        {reason === "incomplete"
          ? incompleteMessage || blockMessage
          : blockMessage || "填写完整简历并提交审核，通过后即可投递。"}
      </p>
      {missing.length > 0 && reason === "incomplete" && (
        <ul className="mt-2 list-inside list-disc text-sm text-amber-800">
          {missing.map((f) => (
            <li key={f}>{RESUME_FIELD_LABELS[f]}</li>
          ))}
        </ul>
      )}
      {needsEdit && (
        <Link href="/tutor/edit" className="mt-4 inline-block">
          <Button variant="boss">{isRejected ? "修改并重新提交" : "去填写简历"}</Button>
        </Link>
      )}
    </Box>
  );
}
