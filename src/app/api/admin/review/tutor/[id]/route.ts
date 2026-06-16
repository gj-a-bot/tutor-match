import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  resolveCertificateUrls,
  resolveStudentIdPreview,
  signedStorageUrl,
} from "@/lib/admin/review-detail";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const { id } = await params;
  const db = createAdminClient();

  const { data: tutor, error } = await db
    .from("tutor_profiles")
    .select(
      "id,user_id,name,school,major,grade,gender,subjects,experience,bio,hourly_rate,available_times,regions,teaching_mode,tags,avatar_url,certificate_urls,status,student_id_url,student_id_number,school_verified,created_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !tutor) {
    return NextResponse.json({ error: "资料不存在" }, { status: 404 });
  }

  const { data: profile } = await db
    .from("profiles")
    .select("id,email,phone,wechat,qq,display_name,role")
    .eq("id", tutor.user_id)
    .maybeSingle();

  let avatarUrl = tutor.avatar_url;
  if (avatarUrl && !avatarUrl.startsWith("http")) {
    avatarUrl = (await signedStorageUrl("avatars", avatarUrl)) ?? avatarUrl;
  }

  const [studentIdPreviewUrl, certificatePreviewUrls] = await Promise.all([
    resolveStudentIdPreview(tutor.student_id_url),
    resolveCertificateUrls(tutor.certificate_urls),
  ]);

  return NextResponse.json({
    tutor: { ...tutor, avatar_url: avatarUrl },
    contact: profile
      ? {
          email: profile.email,
          phone: profile.phone,
          wechat: profile.wechat,
          qq: profile.qq,
          displayName: profile.display_name,
        }
      : null,
    studentIdPreviewUrl,
    certificatePreviewUrls,
  });
}
