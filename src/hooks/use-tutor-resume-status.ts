"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { getResumeReviewDisplayKey, RESUME_REVIEW_UI } from "@/lib/tutor/resume-review-status";
import {
  TUTOR_RESUME_STATUS_SELECT,
  type TutorResumeStatusRow,
} from "@/lib/tutor/resume";

export function useTutorResumeStatus() {
  const { user, profile, supabase } = useUser();
  const [tutorProfile, setTutorProfile] = useState<TutorResumeStatusRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || profile?.role !== "tutor") {
      setTutorProfile(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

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

  const displayKey = getResumeReviewDisplayKey(tutorProfile);
  const reviewLabel = RESUME_REVIEW_UI[displayKey].label;

  return { tutorProfile, loading, displayKey, reviewLabel };
}
