import { NextResponse } from "next/server";
import { registerPhoneAccount } from "@/lib/auth/phone-register-server";
import {
  createTutorRegistrationProfile,
  parseTutorRegistrationForm,
  validateTutorRegistrationFields,
} from "@/lib/auth/tutor-register-server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  normalizePhone,
  validatePasswordForAuth,
  validatePhoneForAuth,
} from "@/lib/auth/phone-auth";
import type { UserRole } from "@/types/database";
import { rateLimitOrResponse } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/origin-check";

async function handleTutorMultipartRegister(request: Request) {
  const formData = await request.formData();
  const phone = String(formData.get("phone") ?? "");
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();
  const { school, studentIdNumber, file } = parseTutorRegistrationForm(formData);

  const phoneError = validatePhoneForAuth(phone);
  if (phoneError) {
    return NextResponse.json({ error: phoneError }, { status: 400 });
  }

  const passwordError = validatePasswordForAuth(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  const tutorFieldError = validateTutorRegistrationFields({
    school,
    studentIdNumber,
    hasStudentIdFile: !!file,
  });
  if (tutorFieldError) {
    return NextResponse.json({ error: tutorFieldError }, { status: 400 });
  }

  const result = await registerPhoneAccount({
    phone,
    password,
    role: "tutor",
    displayName,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const admin = tryCreateAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "服务端未配置 SUPABASE_SERVICE_ROLE_KEY，无法保存学生证" },
      { status: 500 }
    );
  }

  const normalizedPhone = normalizePhone(phone);
  const { data: profileRow } = await admin
    .from("profiles")
    .select("id,display_name")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  const userId = profileRow?.id;
  if (!userId) {
    return NextResponse.json({ error: "注册成功但无法关联账号，请联系客服" }, { status: 500 });
  }

  const tutorResult = await createTutorRegistrationProfile(admin, {
    userId,
    displayName: displayName || profileRow.display_name || `同学${normalizedPhone.slice(-4)}`,
    school,
    studentIdNumber,
    studentIdBlob: file!.blob,
    studentIdFileName: file!.fileName,
  });

  if (!tutorResult.ok) {
    return NextResponse.json(
      { error: tutorResult.error ?? "学生证保存失败，请登录后在「学生认证」中重试" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, existing: result.existing ?? false });
}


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
      scope: "auth:register-phone",
      limit: 8,
      windowMs: 15 * 60 * 1000,
    });
    if (limited) return limited;

    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      return handleTutorMultipartRegister(request);
    }

    const body = await request.json();
    const { phone, password, role, displayName } = body as {
      phone?: string;
      password?: string;
      role?: UserRole;
      displayName?: string;
    };

    const phoneError = validatePhoneForAuth(phone ?? "");
    if (phoneError) {
      return NextResponse.json({ error: phoneError }, { status: 400 });
    }

    const passwordError = validatePasswordForAuth(password ?? "");
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    if (role !== "parent" && role !== "tutor") {
      return NextResponse.json({ error: "请选择身份" }, { status: 400 });
    }

    if (role === "tutor") {
      return NextResponse.json(
        { error: "大学生注册请填写学号、学校并上传学生证" },
        { status: 400 }
      );
    }

    const result = await registerPhoneAccount({
      phone: phone!,
      password: password!,
      role,
      displayName,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, existing: result.existing ?? false });
  } catch (err) {
    console.error("POST /api/auth/register-phone:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
