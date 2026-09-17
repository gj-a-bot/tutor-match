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

  const { data: profile, error: fetchErr } = await admin
    .from("profiles")
    .select("id,org_cert_status,org_license_path,org_authorization_path,org_name")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !profile) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  if (profile.org_cert_status !== "pending") {
    return NextResponse.json({ error: "该申请不在待审状态" }, { status: 400 });
  }

  if (!profile.org_license_path || !profile.org_authorization_path) {
    return NextResponse.json({ error: "机构认证材料不完整" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const orgName = typeof profile.org_name === "string" ? profile.org_name.trim() : "";
  const patch =
    action === "approved"
      ? {
          org_verified: true,
          org_cert_status: "approved" as const,
          org_cert_reviewed_at: now,
          updated_at: now,
          ...(orgName ? { display_name: orgName } : {}),
        }
      : {
          org_verified: false,
          org_cert_status: "rejected" as const,
          org_cert_reviewed_at: now,
          updated_at: now,
        };

  const { error } = await admin.from("profiles").update(patch).eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from("admin_logs").insert({
    admin_id: user.id,
    action: `org_verification_${action}`,
    target_type: "profiles",
    target_id: id,
    details: { action },
  });

  return NextResponse.json({ success: true });
}
