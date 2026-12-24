import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import { MapPin, GraduationCap, Clock } from "lucide-react";
import { Box } from "@/components/ui/box";
import { TutorStats } from "@/components/platform/tutor-stats";
import { TutorDetailActions } from "@/components/tutor/tutor-detail-actions";
import { TutorReputationPanel } from "@/components/tutor/tutor-reputation-panel";
import { MobileBackLink } from "@/components/layout/mobile-top-bar";
import { isVipParent } from "@/lib/platform/membership";
import { getParentBrowseContext } from "@/lib/platform/parent-browse-context";
import { isContactDisabledForTutor } from "@/lib/platform/tutor-status";
import { isValidHourlyRate } from "@/lib/tutor/hourly-rate-display";
import { TutorHourlyRate } from "@/components/tutor/tutor-hourly-rate";
import type { Profile, TutorProfile } from "@/types/database";

export const revalidate = 60;

interface PageProps {
  params: { id: string };
}

export default async function TutorDetailPage({ params }: PageProps) {
  const { id } = params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: tutorRow } = await supabase
    .from("tutor_profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (!tutorRow || tutorRow.status !== "approved" || tutorRow.admin_withdrawn_at) {
    notFound();
  }

  // RLS 只做行级过滤：非本人读 approved 行时整行仍会回到服务端，其中包含
  // 学号(023)、学生证路径(002)与证书路径(schema)。认证材料只应由本人查看，
  // 后台审核另有 service_role 接口，故在渲染前剥离。
  const isTutorOwner = user?.id === tutorRow.user_id;
  const tutor = isTutorOwner
    ? tutorRow
    : {
        ...tutorRow,
        student_id_number: null,
        student_id_url: null,
        certificate_urls: null,
      };

  let viewerProfile: Profile | null = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select(
        "id,role,parent_membership,parent_contact_quota,parent_quota_period,vip_expires_at,is_banned,ban_until,replacement_contact_bonus,proactive_contact_frozen"
      )
      .eq("id", user.id)
      .maybeSingle();
    viewerProfile = (data as Profile) ?? null;
  }

  const isParent = viewerProfile?.role === "parent";
  let isVip = isVipParent(viewerProfile);
  let contactQuota = 1;
  let replacementContactBonus = 0;
  let proactiveContactFrozen = false;
  let lockedContactTutorId: string | null = null;
  if (viewerProfile && isParent) {
    const ctx = await getParentBrowseContext(supabase, viewerProfile);
    isVip = ctx.isVip;
    contactQuota = ctx.contactQuota;
    replacementContactBonus = ctx.replacementContactBonus;
    proactiveContactFrozen = ctx.proactiveContactFrozen;
    lockedContactTutorId = ctx.lockedContactTutorId;
  }
  const showFullDetail = true;
  const contactDisabled = isContactDisabledForTutor(tutor as TutorProfile);

  await supabase
    .from("tutor_profiles")
    .update({ view_count: (tutor.view_count || 0) + 1 })
    .eq("id", id);

  const t = tutor as TutorProfile;

  return (
    <Box className="page-container">
      <MobileBackLink href="/tutors" label="返回列表" />
      <Box className="card-mobile">
        <Box className="flex flex-col gap-4 sm:flex-row sm:gap-6">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-[#E8FFF3] bg-[#E8FFF3]">
            {tutor.avatar_url ? (
              <Image
                src={tutor.avatar_url}
                alt={tutor.name}
                width={96}
                height={96}
                className="object-cover"
                priority
                sizes="96px"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-2xl font-semibold text-[#00A35C]">
                {tutor.name.slice(0, 1)}
              </span>
            )}
          </div>
          <Box className="flex-1">
            <h1 className="text-xl font-bold text-boss-dark sm:text-2xl break-words">{tutor.name}</h1>
            <Box className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <GraduationCap className="h-4 w-4" />
                {showFullDetail ? (
                  <>
                    {tutor.school}
                    {tutor.major && ` · ${tutor.major}`}
                  </>
                ) : (
                  tutor.school
                )}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {tutor.regions?.join("、") || "全省/线上"}
              </span>
            </Box>
            <TutorStats tutor={t} />
            <Box className="mt-4 flex flex-wrap gap-2">
              {tutor.subjects.map((s: string) => (
                <Badge key={s} variant="green">
                  {s}
                </Badge>
              ))}
              <Badge variant="gray">{TEACHING_MODE_LABELS[t.teaching_mode]}</Badge>
            </Box>
          </Box>
          <Box className="text-left sm:text-right shrink-0">
            <TutorHourlyRate rate={tutor.hourly_rate} size="lg" className="block" />
            {isValidHourlyRate(tutor.hourly_rate) && (
              <p className="text-sm text-gray-400">/ 小时</p>
            )}
          </Box>
        </Box>

        {showFullDetail && tutor.bio && (
          <Box className="mt-8">
            <h2 className="font-semibold text-boss-dark mb-2">个人简介</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{tutor.bio}</p>
          </Box>
        )}

        {showFullDetail && tutor.experience && (
          <Box className="mt-6">
            <h2 className="font-semibold text-boss-dark mb-2">学习/分享经验</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{tutor.experience}</p>
          </Box>
        )}

        <TutorReputationPanel
          tutor={tutor as TutorProfile}
          viewerProfile={viewerProfile}
          viewerUserId={user?.id ?? null}
        />

        <Box className="mt-6 flex flex-col gap-3 border-t pt-6 sm:mt-8 sm:pt-8">
          <TutorDetailActions
            tutorUserId={tutor.user_id}
            tutorName={tutor.name}
            isParent={isParent}
            isVip={isVip}
            contactQuota={contactQuota}
            replacementContactBonus={replacementContactBonus}
            proactiveContactFrozen={proactiveContactFrozen}
            lockedContactTutorId={lockedContactTutorId}
            contactDisabled={contactDisabled}
            tutorStatus={tutor.current_status}
          />
        </Box>
      </Box>
    </Box>
  );
}
