import type { SupabaseClient } from "@supabase/supabase-js";
import {
  formatTutorHourlyRateApprox,
  isValidHourlyRate,
} from "@/lib/tutor/hourly-rate-display";
import { getProfileDisplayName } from "@/lib/platform/membership";

export interface ContactTutorContext {
  parentId: string;
  tutorUserId: string;
  tutorProfileId?: string;
  requestId?: string;
  applicationId?: string;
}

/** 构建「家长想联系大学生」结构化消息 */
export async function buildContactTutorSystemMessage(
  supabase: SupabaseClient,
  ctx: ContactTutorContext
) {
  const [
    { data: parent },
    { data: tutorProfile },
    { data: request },
    { data: application },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,display_name,email,role,org_name,org_verified,org_cert_status")
      .eq("id", ctx.parentId)
      .single(),
    supabase
      .from("tutor_profiles")
      .select("id,user_id,name,school,subjects,hourly_rate,status")
      .eq("user_id", ctx.tutorUserId)
      .maybeSingle(),
    ctx.requestId
      ? supabase
          .from("parent_requests")
          .select("id,subject,grade,region,budget_min,budget_max,lesson_frequency,lesson_hours,expected_duration,estimated_total_price,tutor_expected_income,description")
          .eq("id", ctx.requestId)
          .single()
      : Promise.resolve({ data: null }),
    ctx.applicationId
      ? supabase
          .from("applications")
          .select("id,cover_message")
          .eq("id", ctx.applicationId)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const parentName =
    getProfileDisplayName(parent, parent?.email || ctx.parentId.slice(0, 8));
  const tutorName = tutorProfile?.name || "学习伙伴";
  const school = tutorProfile?.school || "—";
  const subjects = (tutorProfile?.subjects || []).join("、") || "—";
  const budget =
    request?.estimated_total_price != null
      ? `预计总费用 ¥${request.estimated_total_price}${
          request.tutor_expected_income != null
            ? `（大学生到手 ¥${request.tutor_expected_income}）`
            : ""
        }`
      : request?.budget_min != null && request?.budget_max != null
        ? `${request.budget_min}-${request.budget_max}/时`
        : request?.budget_min != null
          ? `${request.budget_min}/时起`
          : isValidHourlyRate(tutorProfile?.hourly_rate)
            ? formatTutorHourlyRateApprox(tutorProfile!.hourly_rate)
            : "薪资面议";

  const lines = [
    "【家长想联系学习伙伴】",
    "",
    `家长：${parentName}`,
    `目标伙伴：${tutorName}（${school}｜${subjects}）`,
    request
      ? `当前需求：${request.subject} · ${request.grade} · ${request.region}`
      : "当前需求：未关联具体需求",
    request?.description ? `需求说明：${request.description.slice(0, 200)}` : "",
    `预算：${budget}`,
    application?.cover_message ? `投递附言：${application.cover_message}` : "",
  ].filter(Boolean);

  const metadata = {
    type: "contact_intent",
    parent: {
      id: ctx.parentId,
      name: parentName,
    },
    tutor: tutorProfile
      ? {
          profileId: tutorProfile.id,
          userId: tutorProfile.user_id,
          name: tutorProfile.name,
          school: tutorProfile.school,
          subjects: tutorProfile.subjects,
          hourlyRate: tutorProfile.hourly_rate,
        }
      : { userId: ctx.tutorUserId },
    request: request
      ? {
          id: request.id,
          subject: request.subject,
          grade: request.grade,
          region: request.region,
          budgetMin: request.budget_min,
          budgetMax: request.budget_max,
          estimatedTotalPrice: request.estimated_total_price,
          tutorExpectedIncome: request.tutor_expected_income,
        }
      : null,
    applicationId: ctx.applicationId ?? null,
  };

  return {
    content: lines.join("\n"),
    messageType: "contact_intent",
    metadata,
  };
}
