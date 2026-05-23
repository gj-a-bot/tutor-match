import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isStudentIdStoragePath } from "@/lib/tutor/student-id-image";

export const runtime = "nodejs";

/** 获取当前用户学生证预览（签名 URL） */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ url: null }, { status: 401 });
    }

    const db = createAdminClient();
    const { data: tutor } = await db
      .from("tutor_profiles")
      .select("student_id_url")
      .eq("user_id", user.id)
      .maybeSingle();

    const stored = tutor?.student_id_url;
    if (!stored) {
      return NextResponse.json({ url: null });
    }

    if (!isStudentIdStoragePath(stored)) {
      return NextResponse.json({ url: stored });
    }

    const { data, error } = await db.storage
      .from("student-ids")
      .createSignedUrl(stored, 3600);

    if (error) {
      return NextResponse.json({ url: null, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ url: data?.signedUrl ?? null });
  } catch (err) {
    console.error("GET /api/tutor/student-id/preview:", err);
    return NextResponse.json({ url: null }, { status: 500 });
  }
}
