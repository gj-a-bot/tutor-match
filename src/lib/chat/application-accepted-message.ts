import type { SupabaseClient } from "@supabase/supabase-js";
import { formatCurrency, formatDateRange, formatWeeklyHours } from "@/lib/platform/request-pricing";
import {
  formatTutorHourlyRate,
  formatTutorHourlyRateApprox,
  isValidHourlyRate,
} from "@/lib/tutor/hourly-rate-display";
import { getProfileDisplayName } from "@/lib/platform/membership";

export interface ApplicationAcceptedMessageInput {
  parentId: string;
  tutorUserId: string;
  requestId: string;
  applicationId: string;
}

/** 家长接受投递后发给客服的完整简历 + 试课意向 */
export async function buildApplicationAcceptedResumeMessage(
  supabase: SupabaseClient,
  input: ApplicationAcceptedMessageInput
) {
  const [
    { data: parent },
    { data: app },
    { data: request },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,display_name,email,role,org_name,org_verified,org_cert_status")
      .eq("id", input.parentId)
      .single(),
    supabase
      .from("applications")
      .select(
        "id,cover_message,tutor_profiles(id,user_id,name,school,major,grade,subjects,hourly_rate,bio,experience,available_times,teaching_mode,regions,tags)"
      )
      .eq("id", input.applicationId)
      .single(),
    supabase
      .from("parent_requests")
      .select(
        "id,subject,grade,region,teaching_mode,detailed_address,hourly_rate,lesson_hours,start_date,end_date,estimated_total_price,platform_service_fee,tutor_expected_income,description,schedule"
      )
      .eq("id", input.requestId)
      .single(),
  ]);

  const tp = app?.tutor_profiles as {
    id?: string;
    user_id?: string;
    name?: string;
    school?: string;
    major?: string | null;
    grade?: string | null;
    subjects?: string[];
    hourly_rate?: number;
    bio?: string | null;
    experience?: string | null;
    available_times?: string | null;
    teaching_mode?: string;
    regions?: string[];
    tags?: string[];
  } | null;

  const parentName = getProfileDisplayName(parent, parent?.email || "家长");
  const tutorName = tp?.name ?? "学习伙伴";
  const subjects = (tp?.subjects ?? []).join("、") || "—";
  const tags = (tp?.tags ?? []).slice(0, 8).join("、");
  const weekly = request?.lesson_hours
    ? formatWeeklyHours(Number(request.lesson_hours))
    : "";
  const period = request
    ? formatDateRange(request.start_date, request.end_date)
    : "";
  const budget =
    request?.estimated_total_price != null
      ? `预计总费用 ${formatCurrency(Number(request.estimated_total_price))}（老师到手 ${formatCurrency(Number(request.tutor_expected_income ?? 0))}）`
      : isValidHourlyRate(tp?.hourly_rate)
        ? formatTutorHourlyRateApprox(tp!.hourly_rate)
        : "薪资面议";

  const lines = [
    "【家长已接受投递 · 愿意试课】",
    "",
    `家长：${parentName}`,
    `意向：已与 ${tutorName} 匹配，请协助沟通试课并安排收款`,
    "",
    "—— 学生简历 ——",
    `姓名：${tutorName}`,
    `学校：${tp?.school ?? "—"}${tp?.major ? ` · ${tp.major}` : ""}${tp?.grade ? ` · ${tp.grade}` : ""}`,
    `科目：${subjects}`,
    `时薪：${formatTutorHourlyRate(tp?.hourly_rate)}`,
    tp?.available_times ? `可配合时间：${tp.available_times}` : "",
    tp?.bio ? `简介：${tp.bio}` : "",
    tp?.experience ? `经验：${tp.experience}` : "",
    tags ? `标签：${tags}` : "",
    app?.cover_message ? `投递附言：${app.cover_message}` : "",
    "",
    "—— 关联需求 ——",
    request
      ? `需求：${request.subject} · ${request.grade} · ${request.region}`
      : "",
    request?.detailed_address ? `地点：${request.detailed_address}` : "",
    weekly,
    period,
    request?.schedule ? `上课时间：${request.schedule}` : "",
    `费用：${budget}`,
    request?.description
      ? `说明：${request.description.slice(0, 300)}`
      : "",
  ].filter(Boolean);

  return {
    content: lines.join("\n"),
    messageType: "application_accepted",
    metadata: {
      type: "application_accepted",
      parentId: input.parentId,
      tutorUserId: input.tutorUserId,
      tutorProfileId: tp?.id ?? null,
      requestId: input.requestId,
      applicationId: input.applicationId,
      intent: "trial_lesson",
    },
  };
}
