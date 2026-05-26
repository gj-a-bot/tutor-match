import { NextResponse } from "next/server";
import { registerPhoneAccount } from "@/lib/auth/phone-register-server";
import { validatePasswordForAuth, validatePhoneForAuth } from "@/lib/auth/phone-auth";
import type { UserRole } from "@/types/database";

export async function POST(request: Request) {
  try {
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
