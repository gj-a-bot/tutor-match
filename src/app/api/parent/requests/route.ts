import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { hasEnhancedParentAccess, isOrgVerifiedParent } from "@/lib/platform/membership";
import {
  checkParentCanPublishRequest,
  VIP_REQUEST_FEATURED_PRIORITY,
} from "@/lib/platform/parent-limits";
import {
  calcRequestPricingFromWeeks,
  endDateFromStartAndWeeks,
} from "@/lib/platform/request-pricing";
import {
  isParentRequestFormComplete,
  REQUIRED_FIELD_MESSAGE,
  TRIAL_FEE_POLICY_ACK_REQUIRED,
  validateParentRequestDurationWeeks,
  validateParentRequestStartDate,
  type ParentRequestFormValues,
} from "@/lib/parent/validate-request-form";
import {
  validateOrgRequestForm,
  ORG_REQUEST_REQUIRED_MESSAGE,
} from "@/lib/parent/validate-org-request-form";
import { parseOrgRequestAudience } from "@/lib/parent/org-request";
import type { TeachingMode } from "@/types/database";
import { notifyNewDemandPublished } from "@/lib/wechat/subscribe-message";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

const MY_REQUEST_SELECT =
  "id,subject,grade,region,status,lifecycle_status,teaching_mode,hourly_rate,schedule,description,detailed_address,applicant_count,view_count,created_at,is_org_request,org_audience";

/** 家长「我的需求」列表（小程序 / Web 共用，支持 Bearer） */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (profile?.role !== "parent" && profile?.role !== "admin") {
      return NextResponse.json({ error: "仅家长可查看我的需求" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("parent_requests")
      .select(MY_REQUEST_SELECT)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("GET /api/parent/requests:", error);
      return NextResponse.json({ error: "加载失败" }, { status: 500 });
    }

    return NextResponse.json({ requests: data ?? [] });
  } catch (err) {
    console.error("GET /api/parent/requests:", err);
    return NextResponse.json({ error: "网络异常" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);

    if (profile?.role !== "parent" && profile?.role !== "admin") {
      return NextResponse.json({ error: "仅家长可发布需求" }, { status: 403 });
    }

    if (profile?.role === "parent") {
      const publishCheck = await checkParentCanPublishRequest(supabase, profile);
      if (!publishCheck.ok) {
        return NextResponse.json(
          {
            error: publishCheck.message,
            code: publishCheck.code,
            used: publishCheck.used,
            limit: publishCheck.limit,
          },
          { status: 403 }
        );
      }
    }

    const featuredPriority =
      profile && hasEnhancedParentAccess(profile) ? VIP_REQUEST_FEATURED_PRIORITY : 0;

    const body = (await request.json()) as ParentRequestFormValues & {
      teaching_mode?: TeachingMode;
      schedule?: string;
      ackTrialFeePolicy?: boolean;
      is_org_request?: boolean;
      title?: string;
      org_audience?: string;
    };

    if (body.is_org_request === true) {
      if (!isOrgVerifiedParent(profile)) {
        return NextResponse.json(
          { error: "仅机构认证通过的家长可使用机构发布" },
          { status: 403 }
        );
      }

      const title = String(body.title ?? "").trim();
      const description = String(body.description ?? "").trim();
      const orgErr = validateOrgRequestForm({ title, description });
      if (orgErr) {
        return NextResponse.json({ error: orgErr }, { status: 400 });
      }

      const audience = parseOrgRequestAudience(body.org_audience) ?? "tutor";
      const region = profile?.city?.trim() || "全国";
      const { data, error } = await supabase
        .from("parent_requests")
        .insert({
          user_id: user.id,
          subject: title,
          grade: audience === "parent" ? "机构服务" : "机构招聘",
          region,
          teaching_mode: "both" as TeachingMode,
          description,
          status: "pending",
          featured_priority: featuredPriority,
          is_org_request: true,
          org_audience: audience,
        })
        .select("id")
        .single();

      if (error) {
        console.error("POST /api/parent/requests (org):", error);
        return NextResponse.json(
          { error: ORG_REQUEST_REQUIRED_MESSAGE },
          { status: error.code === "23502" ? 400 : 500 }
        );
      }

      if (audience === "tutor") {
        void notifyNewDemandPublished({
          requestId: data.id,
          subject: title,
          grade: "机构招聘",
        });
      }

      return NextResponse.json({ id: data.id, success: true });
    }

    const form: ParentRequestFormValues = {
      subject: body.subject ?? "",
      grade: body.grade ?? "",
      child_gender: body.child_gender ?? "",
      region: body.region ?? "",
      hourly_rate: String(body.hourly_rate ?? ""),
      weekly_hours: Number(body.weekly_hours) || 0,
      start_date: body.start_date ?? "",
      duration_weeks: Math.floor(Number(body.duration_weeks) || 0),
      detailed_address: body.detailed_address ?? "",
      description: body.description ?? "",
    };

    const startErr = validateParentRequestStartDate(form.start_date);
    const weeksErr = validateParentRequestDurationWeeks(form.duration_weeks);
    if (startErr || weeksErr) {
      return NextResponse.json({ error: startErr ?? weeksErr }, { status: 400 });
    }

    if (!isParentRequestFormComplete(form)) {
      return NextResponse.json({ error: REQUIRED_FIELD_MESSAGE }, { status: 400 });
    }

    if (profile?.role === "parent" && body.ackTrialFeePolicy !== true) {
      return NextResponse.json(
        { error: TRIAL_FEE_POLICY_ACK_REQUIRED, code: "TRIAL_FEE_POLICY_ACK_REQUIRED" },
        { status: 400 }
      );
    }

    const hourlyRate = parseInt(form.hourly_rate, 10);
    const durationWeeks = form.duration_weeks;
    const endDate = endDateFromStartAndWeeks(form.start_date, durationWeeks);

    if (!endDate) {
      return NextResponse.json({ error: "开始日期或上课周数无效" }, { status: 400 });
    }

    const pricing = calcRequestPricingFromWeeks({
      hourlyRate,
      weeklyHours: form.weekly_hours,
      durationWeeks,
    });

    if (!pricing) {
      return NextResponse.json({ error: REQUIRED_FIELD_MESSAGE }, { status: 400 });
    }

    const teachingMode = (body.teaching_mode ?? "both") as TeachingMode;

    const { data, error } = await supabase
      .from("parent_requests")
      .insert({
        user_id: user.id,
        subject: form.subject.trim(),
        grade: form.grade.trim(),
        child_gender: form.child_gender.trim(),
        region: form.region.trim(),
        teaching_mode: teachingMode,
        budget_min: hourlyRate,
        budget_max: hourlyRate,
        hourly_rate: hourlyRate,
        lesson_hours: form.weekly_hours,
        duration_weeks: durationWeeks,
        expected_duration_text: `${durationWeeks} 周`,
        start_date: form.start_date,
        end_date: endDate,
        detailed_address: form.detailed_address.trim(),
        estimated_total_price: pricing.estimatedTotalPrice,
        platform_service_fee: pricing.platformServiceFee,
        tutor_expected_income: pricing.tutorExpectedIncome,
        schedule: body.schedule?.trim() || null,
        description: form.description.trim(),
        status: "pending",
        featured_priority: featuredPriority,
        ...(body.ackTrialFeePolicy || profile?.role === "parent"
          ? { trial_fee_policy_ack_at: new Date().toISOString() }
          : {}),
      })
      .select("id")
      .single();

    if (error) {
      console.error("POST /api/parent/requests:", error);
      const msg = error.message?.toLowerCase() ?? "";
      if (
        error.code === "23502" ||
        msg.includes("null value") ||
        msg.includes("not-null")
      ) {
        return NextResponse.json({ error: REQUIRED_FIELD_MESSAGE }, { status: 400 });
      }
      return NextResponse.json(
        { error: "提交失败，请稍后重试" },
        { status: 500 }
      );
    }

    void notifyNewDemandPublished({
      requestId: data.id,
      subject: form.subject.trim(),
      grade: form.grade.trim(),
    }).then((r) => {
      if (r.sent > 0) {
        console.info("[subscribe] new demand notified tutors:", r.sent);
      }
    });

    return NextResponse.json({ id: data.id, success: true });
  } catch (err) {
    console.error("POST /api/parent/requests:", err);
    return NextResponse.json(
      { error: "网络异常，请检查网络后重试" },
      { status: 500 }
    );
  }
}
