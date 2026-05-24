"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { getResumeReviewDisplayKey, RESUME_REVIEW_UI } from "@/lib/tutor/resume-review-status";
import type { TutorProfile } from "@/types/database";

const TUTOR_RESUME_STATUS_SELECT =
  "id,user_id,name,school,major,grade,subjects,hourly_rate,bio,experience,available_times,status,is_suspended";

export function useTutorResumeStatus() {
  const { user, profile, supabase } = useUser();
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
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
        if (!cancelled) setTutorProfile(data);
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
