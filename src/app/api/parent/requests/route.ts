import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { isVipParent } from "@/lib/platform/membership";
import {
  checkParentCanPublishRequest,
  VIP_REQUEST_FEATURED_PRIORITY,
} from "@/lib/platform/parent-limits";
import { calcRequestPricingFromPeriod } from "@/lib/platform/request-pricing";
import {
  isParentRequestFormComplete,
  REQUIRED_FIELD_MESSAGE,
  validateParentRequestDates,
  type ParentRequestFormValues,
} from "@/lib/parent/validate-request-form";
import type { TeachingMode } from "@/types/database";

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
      profile && isVipParent(profile) ? VIP_REQUEST_FEATURED_PRIORITY : 0;

    const body = (await request.json()) as ParentRequestFormValues & {
      teaching_mode?: TeachingMode;
      schedule?: string;
    };

    const form: ParentRequestFormValues = {
      subject: body.subject ?? "",
      grade: body.grade ?? "",
      region: body.region ?? "",
      hourly_rate: String(body.hourly_rate ?? ""),
      weekly_hours: Number(body.weekly_hours) || 0,
      start_date: body.start_date ?? "",
      end_date: body.end_date ?? "",
      detailed_address: body.detailed_address ?? "",
      description: body.description ?? "",
    };

    if (!isParentRequestFormComplete(form)) {
      const dateErr = validateParentRequestDates(
        form.start_date,
        form.end_date
      );
      return NextResponse.json(
        { error: dateErr ?? REQUIRED_FIELD_MESSAGE },
        { status: 400 }
      );
    }

    const hourlyRate = parseInt(form.hourly_rate, 10);
    const pricing = calcRequestPricingFromPeriod({
      hourlyRate,
      weeklyHours: form.weekly_hours,
      startDate: form.start_date,
      endDate: form.end_date,
    });

    if (!pricing) {
      return NextResponse.json(
        { error: "结束日期必须晚于开始日期" },
        { status: 400 }
      );
    }

    const teachingMode = (body.teaching_mode ?? "both") as TeachingMode;
    const durationWeeks = Math.max(1, Math.round(pricing.totalWeeks));

    const { data, error } = await supabase
      .from("parent_requests")
      .insert({
        user_id: user.id,
        subject: form.subject.trim(),
        grade: form.grade.trim(),
        region: form.region.trim(),
        teaching_mode: teachingMode,
        budget_min: hourlyRate,
        budget_max: hourlyRate,
        hourly_rate: hourlyRate,
        lesson_hours: form.weekly_hours,
        duration_weeks: durationWeeks,
        start_date: form.start_date,
        end_date: form.end_date,
        detailed_address: form.detailed_address.trim(),
        estimated_total_price: pricing.estimatedTotalPrice,
        platform_service_fee: pricing.platformServiceFee,
        tutor_expected_income: pricing.tutorExpectedIncome,
        schedule: body.schedule?.trim() || null,
        description: form.description.trim(),
        status: "pending",
        featured_priority: featuredPriority,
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

    return NextResponse.json({ id: data.id, success: true });
  } catch (err) {
    console.error("POST /api/parent/requests:", err);
    return NextResponse.json(
      { error: "网络异常，请检查网络后重试" },
      { status: 500 }
    );
  }
}
