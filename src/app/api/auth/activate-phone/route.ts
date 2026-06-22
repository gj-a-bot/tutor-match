import { NextResponse } from "next/server";
import { activatePhoneAccountForLogin } from "@/lib/auth/phone-register-server";
import {
  validatePasswordForAuth,
  validatePhoneForAuth,
} from "@/lib/auth/phone-auth";
import { rateLimitOrResponse } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/origin-check";

/** 补救已注册但未验证的手机号账号（须验证密码，防任意激活） */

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
      scope: "auth:activate-phone",
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (limited) return limited;

    const body = await request.json();
    const { phone, password } = body as { phone?: string; password?: string };

    const phoneError = validatePhoneForAuth(phone ?? "");
    if (phoneError) {
      return NextResponse.json({ error: phoneError }, { status: 400 });
    }

    const passwordError = validatePasswordForAuth(password ?? "");
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const result = await activatePhoneAccountForLogin(phone!, password!);
    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "激活失败" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/auth/activate-phone:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
