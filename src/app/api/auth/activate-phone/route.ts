import { NextResponse } from "next/server";
import { activatePhoneAccountForLogin } from "@/lib/auth/phone-register-server";
import { validatePhoneForAuth } from "@/lib/auth/phone-auth";

/** 补救已注册但未验证的手机号账号（Supabase 误开邮箱确认时） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone } = body as { phone?: string };

    const phoneError = validatePhoneForAuth(phone ?? "");
    if (phoneError) {
      return NextResponse.json({ error: phoneError }, { status: 400 });
    }

    const result = await activatePhoneAccountForLogin(phone!);
    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "激活失败" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/auth/activate-phone:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
