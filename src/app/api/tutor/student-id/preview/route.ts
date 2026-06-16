import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { isStudentIdStoragePath } from "@/lib/tutor/student-id-image";
import { signedStudentIdUrl } from "@/lib/tutor/student-id-upload-server";

export const runtime = "nodejs";

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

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

    const { data: tutor, error: tutorErr } = await supabase
      .from("tutor_profiles")
      .select("student_id_url")
      .eq("user_id", user.id)
      .maybeSingle();

    if (tutorErr) {
      return NextResponse.json({ url: null, error: tutorErr.message }, { status: 500 });
    }

    const stored = tutor?.student_id_url;
    if (!stored) {
      return NextResponse.json({ url: null });
    }

    if (!isStudentIdStoragePath(stored)) {
      return NextResponse.json({ url: stored });
    }

    let url = await signedStudentIdUrl(supabase, stored);
    if (!url) {
      const admin = tryCreateAdminClient();
      if (admin) {
        url = await signedStudentIdUrl(admin, stored);
      }
    }

    return NextResponse.json({ url });
  } catch (err) {
    console.error("GET /api/tutor/student-id/preview:", err);
    return NextResponse.json({ url: null }, { status: 500 });
  }
}
