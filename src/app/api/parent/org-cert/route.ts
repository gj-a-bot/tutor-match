import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce, invalidateProfileCache } from "@/lib/profile/fetch-profile";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  parseParentOrgCertSubmitForm,
  saveParentOrgCertification,
} from "@/lib/auth/parent-org-register-server";
import { validateParentOrgRegistrationFields } from "@/lib/auth/parent-org-register-validation";
import { isSameOriginRequest } from "@/lib/security/origin-check";
import { rateLimitOrResponse } from "@/lib/security/rate-limit";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "非法请求来源" }, { status: 403 });
    }

    const limited = rateLimitOrResponse(request, {
      scope: "parent:org-cert",
      limit: 6,
      windowMs: 15 * 60 * 1000,
    });
    if (limited) return limited;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile || profile.role !== "parent") {
      return NextResponse.json({ error: "仅家长可提交机构认证" }, { status: 403 });
    }

    if (profile.org_verified === true || profile.org_cert_status === "approved") {
      return NextResponse.json({ error: "您已通过机构认证" }, { status: 400 });
    }

    if (profile.org_cert_status === "pending") {
      return NextResponse.json({ error: "材料审核中，请耐心等待" }, { status: 400 });
    }

    const formData = await request.formData();
    const { orgName, license, authorization } = parseParentOrgCertSubmitForm(formData);

    const fieldError = validateParentOrgRegistrationFields({
      orgCertEnabled: true,
      orgName,
      hasLicense: !!license,
      hasAuthorization: !!authorization,
    });
    if (fieldError) {
      return NextResponse.json({ error: fieldError }, { status: 400 });
    }

    const admin = tryCreateAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: "服务端未配置 SUPABASE_SERVICE_ROLE_KEY，无法保存材料" },
        { status: 500 }
      );
    }

    const result = await saveParentOrgCertification(admin, {
      userId: user.id,
      orgName,
      licenseBlob: license!.blob,
      licenseFileName: license!.fileName,
      authorizationBlob: authorization!.blob,
      authorizationFileName: authorization!.fileName,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "保存失败" }, { status: 500 });
    }

    invalidateProfileCache(user.id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/parent/org-cert:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
