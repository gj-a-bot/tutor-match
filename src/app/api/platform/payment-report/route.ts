import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { submitPaymentReport } from "@/lib/platform/manual-payment";

/** 家长标记「我已线下付款」 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId } = body as { conversationId?: string };

    if (!conversationId) {
      return NextResponse.json({ error: "缺少会话 ID" }, { status: 400 });
    }

    const result = await submitPaymentReport(supabase, conversationId, user.id);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/platform/payment-report:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
