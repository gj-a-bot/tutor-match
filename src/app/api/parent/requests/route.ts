import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PLATFORM_FEE_RATE } from "@/lib/platform/request-pricing";
import {
  isParentRequestFormComplete,
  REQUIRED_FIELD_MESSAGE,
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

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role !== "parent" && profile?.role !== "admin") {
      return NextResponse.json({ error: "仅家长可发布需求" }, { status: 403 });
    }

    const body = (await request.json()) as ParentRequestFormValues & {
      teaching_mode?: TeachingMode;
      estimated_total?: string;
      schedule?: string;
    };

    const form: ParentRequestFormValues = {
      subject: body.subject ?? "",
      grade: body.grade ?? "",
      region: body.region ?? "",
      hourly_rate: String(body.hourly_rate ?? ""),
      lesson_frequency_text: body.lesson_frequency_text ?? "",
      expected_duration_text: body.expected_duration_text ?? "",
      detailed_address: body.detailed_address ?? "",
      description: body.description ?? "",
    };

    if (!isParentRequestFormComplete(form)) {
      return NextResponse.json({ error: REQUIRED_FIELD_MESSAGE }, { status: 400 });
    }

    const hourlyRate = parseInt(form.hourly_rate, 10);
    const estimatedTotal = body.estimated_total
      ? parseInt(String(body.estimated_total), 10)
      : null;

    const split =
      estimatedTotal && estimatedTotal > 0
        ? {
            estimatedTotalPrice: estimatedTotal,
            platformServiceFee: Math.round(estimatedTotal * PLATFORM_FEE_RATE),
            tutorExpectedIncome:
              estimatedTotal - Math.round(estimatedTotal * PLATFORM_FEE_RATE),
          }
        : null;

    const teachingMode = (body.teaching_mode ?? "both") as TeachingMode;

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
        lesson_frequency_text: form.lesson_frequency_text.trim(),
        expected_duration_text: form.expected_duration_text.trim(),
        detailed_address: form.detailed_address.trim(),
        estimated_total_price: split?.estimatedTotalPrice ?? null,
        platform_service_fee: split?.platformServiceFee ?? null,
        tutor_expected_income: split?.tutorExpectedIncome ?? null,
        schedule: body.schedule?.trim() || null,
        description: form.description.trim(),
        status: "pending",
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
