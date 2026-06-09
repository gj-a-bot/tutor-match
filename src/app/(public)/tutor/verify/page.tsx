"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/use-user";
import { StudentVerificationForm } from "@/components/tutor/student-verification-form";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { Badge } from "@/components/ui/badge";
import type { TutorProfile } from "@/types/database";

export default function TutorVerifyPage() {
  const searchParams = useSearchParams();
  const required = searchParams.get("required") === "1";
  const { user, profile, authLoading, profileLoading } = useUser();
  const supabase = createClient();
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("tutor_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    setTutorProfile(data);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (authLoading || profileLoading || loading) {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-12">
        <h1 className="text-2xl font-bold text-boss-dark mb-8">学生认证</h1>
        <ProfileFormSkeleton />
      </Box>
    );
  }

  if (!user || profile?.role !== "tutor") {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 text-center text-gray-500 lg:px-8 lg:py-8 lg:pb-12">
        请以大学生身份登录后提交学生认证
      </Box>
    );
  }

  return (
    <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-12">
      <Box className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-boss-dark">学生认证</h1>
        {tutorProfile?.school_verified ? (
          <Badge className="bg-[#E8FFF3] text-[#00A35C] hover:bg-[#E8FFF3]">
            已通过
          </Badge>
        ) : tutorProfile?.student_id_url ? (
          <Badge variant="outline" className="text-amber-700 border-amber-200 bg-amber-50">
            审核中
          </Badge>
        ) : null}
      </Box>
      <p className="text-gray-500 mb-6 text-sm">
        {required
          ? "请先填写学号并上传学生证，完成后方可使用平台；客服审核通过后将显示「学校已认证」标识。"
          : "提交学号、学生证与学校信息，审核通过后将显示「学校已认证」标识，提升家长信任度。"}
      </p>

      <Box className="rounded-xl border bg-white p-6 shadow-card">
        <StudentVerificationForm
          tutorProfile={tutorProfile}
          onSuccess={() => void loadProfile()}
        />
      </Box>

      <p className="mt-6 text-center text-sm text-gray-500">
        <Link href="/tutor/edit" className="text-[#00A35C] hover:underline">
          返回编辑简历
        </Link>
      </p>
    </Box>
  );
}
