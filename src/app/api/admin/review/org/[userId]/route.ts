import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { signedOrgCertUrl } from "@/lib/org/org-cert-upload-server";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const { userId } = await params;
  if (!userId) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: profile, error } = await admin
    .from("profiles")
    .select(
      "id,display_name,email,phone,wechat,qq,org_name,org_cert_status,org_verified,org_license_path,org_authorization_path,org_cert_submitted_at,created_at"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !profile) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  if (profile.org_cert_status !== "pending") {
    return NextResponse.json({ error: "该申请不在待审状态" }, { status: 400 });
  }

  const [licensePreviewUrl, authorizationPreviewUrl] = await Promise.all([
    profile.org_license_path
      ? signedOrgCertUrl(admin, profile.org_license_path)
      : Promise.resolve(null),
    profile.org_authorization_path
      ? signedOrgCertUrl(admin, profile.org_authorization_path)
      : Promise.resolve(null),
  ]);

  return NextResponse.json({
    profile,
    contact: {
      email: profile.email,
      phone: profile.phone,
      wechat: profile.wechat,
      qq: profile.qq,
      displayName: profile.display_name,
    },
    licensePreviewUrl,
    authorizationPreviewUrl,
    licenseIsPdf: profile.org_license_path?.toLowerCase().endsWith(".pdf") ?? false,
    authorizationIsPdf:
      profile.org_authorization_path?.toLowerCase().endsWith(".pdf") ?? false,
  });
}
