import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeStudentIdNumber,
  validateStudentIdNumber,
} from "@/lib/tutor/student-id-number";
import {
  parseStudentIdFormFile,
  signedStudentIdUrl,
  uploadStudentIdWithFallback,
} from "@/lib/tutor/student-id-upload-server";

export const runtime = "nodejs";

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

/** 服务端上传学生证（使用登录会话 + Storage 策略，不依赖 service role） */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileErr) {
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }

    if (profile?.role !== "tutor") {
      return NextResponse.json({ error: "请使用大学生账号" }, { status: 403 });
    }

    const formData = await request.formData();
    const parsedFile = parseStudentIdFormFile(formData);
    const school = String(formData.get("school") ?? "").trim();
    const studentIdNumberRaw = String(formData.get("studentIdNumber") ?? "").trim();

    if (!school) {
      return NextResponse.json({ error: "请填写学校名称" }, { status: 400 });
    }

    const studentIdNumberError = validateStudentIdNumber(studentIdNumberRaw);
    if (studentIdNumberError) {
      return NextResponse.json({ error: studentIdNumberError }, { status: 400 });
    }
    const studentIdNumber = normalizeStudentIdNumber(studentIdNumberRaw);

    const { data: existing, error: existingErr } = await supabase
      .from("tutor_profiles")
      .select("id,student_id_url")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingErr) {
      return NextResponse.json({ error: existingErr.message }, { status: 500 });
    }

    if (!parsedFile) {
      if (!existing?.id) {
        return NextResponse.json(
          { error: "请先上传学生证照片" },
          { status: 400 }
        );
      }
      const { error: schoolErr } = await supabase
        .from("tutor_profiles")
        .update({ school, student_id_number: studentIdNumber })
        .eq("id", existing.id);
      if (schoolErr) {
        return NextResponse.json({ error: schoolErr.message }, { status: 500 });
      }

      let previewUrl: string | null = null;
      if (existing.student_id_url) {
        previewUrl = await signedStudentIdUrl(supabase, existing.student_id_url);
      }

      return NextResponse.json({
        success: true,
        schoolOnly: true,
        previewUrl,
      });
    }

    const { path, error: uploadError } = await uploadStudentIdWithFallback(
      supabase,
      user.id,
      parsedFile.blob,
      parsedFile.fileName
    );

    if (uploadError || !path) {
      return NextResponse.json(
        { error: uploadError ?? "上传失败，请稍后重试" },
        { status: 500 }
      );
    }

    const payload = {
      school,
      student_id_number: studentIdNumber,
      student_id_url: path,
      school_verified: false,
    };

    if (existing?.id) {
      const { error: updateError } = await supabase
        .from("tutor_profiles")
        .update(payload)
        .eq("id", existing.id);
      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }
    } else {
      const { error: insertError } = await supabase.from("tutor_profiles").insert({
        user_id: user.id,
        name: school,
        subjects: [],
        hourly_rate: 0,
        ...payload,
      });
      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
    }

    const previewUrl = await signedStudentIdUrl(supabase, path);

    return NextResponse.json({
      success: true,
      path,
      previewUrl,
    });
  } catch (err) {
    console.error("POST /api/tutor/student-id:", err);
    const message =
      err instanceof Error ? err.message : "上传失败，请稍后重试";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
