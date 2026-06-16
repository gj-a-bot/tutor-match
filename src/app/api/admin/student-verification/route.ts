import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;
  const { user } = auth;

  const body = await request.json();
  const { id, action } = body as {
    id: string;
    action: "approved" | "rejected";
  };

  if (!id || !action || !["approved", "rejected"].includes(action)) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: tutor, error: fetchErr } = await admin
    .from("tutor_profiles")
    .select("id,student_id_url,school_verified")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !tutor) {
    return NextResponse.json({ error: "资料不存在" }, { status: 404 });
  }

  if (!tutor.student_id_url) {
    return NextResponse.json({ error: "该学生尚未上传学生证" }, { status: 400 });
  }

  const patch =
    action === "approved"
      ? { school_verified: true }
      : { school_verified: false, student_id_url: null };

  const { error } = await admin.from("tutor_profiles").update(patch).eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from("admin_logs").insert({
    admin_id: user.id,
    action: `student_verification_${action}`,
    target_type: "tutor_profiles",
    target_id: id,
    details: { action },
  });

  return NextResponse.json({ success: true });
}
