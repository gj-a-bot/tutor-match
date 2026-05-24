import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  inferStudentIdMime,
  studentIdStoragePath,
  validateStudentIdImage,
} from "@/lib/tutor/student-id-image";

export const runtime = "nodejs";

/** 服务端上传学生证（避免浏览器直连 Storage 失败） */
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

    const db = createAdminClient();
    const { data: profile } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role !== "tutor") {
      return NextResponse.json({ error: "请使用大学生账号" }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const school = String(formData.get("school") ?? "").trim();
    const hasFile = file instanceof File && file.size > 0;

    if (!school) {
      return NextResponse.json({ error: "请填写学校名称" }, { status: 400 });
    }

    const { data: existing } = await db
      .from("tutor_profiles")
      .select("id,student_id_url")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!hasFile) {
      if (!existing?.id) {
        return NextResponse.json(
          { error: "请先上传学生证照片" },
          { status: 400 }
        );
      }
      const { error: schoolErr } = await db
        .from("tutor_profiles")
        .update({ school })
        .eq("id", existing.id);
      if (schoolErr) {
        return NextResponse.json({ error: schoolErr.message }, { status: 500 });
      }

      let previewUrl: string | null = null;
      if (existing.student_id_url) {
        const { data: signed } = await db.storage
          .from("student-ids")
          .createSignedUrl(existing.student_id_url, 3600);
        previewUrl = signed?.signedUrl ?? null;
      }

      return NextResponse.json({
        success: true,
        schoolOnly: true,
        previewUrl,
      });
    }

    const validationError = validateStudentIdImage(file);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const contentType = inferStudentIdMime(file) ?? "image/jpeg";
    const uploadMime =
      contentType === "image/heic" ||
      contentType === "image/heif" ||
      contentType === "image/webp"
        ? "image/jpeg"
        : contentType;

    const path = studentIdStoragePath(user.id, uploadMime);
    const bytes = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await db.storage.from("student-ids").upload(path, bytes, {
      upsert: true,
      contentType: uploadMime,
      cacheControl: "3600",
    });

    if (uploadError) {
      console.error("student-id upload:", uploadError);
      return NextResponse.json(
        { error: uploadError.message || "上传失败，请稍后重试" },
        { status: 500 }
      );
    }

    const payload = {
      school,
      student_id_url: path,
      school_verified: false,
    };

    if (existing?.id) {
      const { error: updateError } = await db
        .from("tutor_profiles")
        .update(payload)
        .eq("id", existing.id);
      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }
    } else {
      const { error: insertError } = await db.from("tutor_profiles").insert({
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

    const { data: signed } = await db.storage
      .from("student-ids")
      .createSignedUrl(path, 3600);

    return NextResponse.json({
      success: true,
      path,
      previewUrl: signed?.signedUrl ?? null,
    });
  } catch (err) {
    console.error("POST /api/tutor/student-id:", err);
    return NextResponse.json({ error: "上传失败，请稍后重试" }, { status: 500 });
  }
}
