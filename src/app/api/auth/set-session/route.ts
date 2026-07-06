import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SupabaseCookieToSet } from "@/lib/supabase/cookie-methods";
import { rateLimitOrResponse } from "@/lib/security/rate-limit";
import { isSameOriginRequest, ORIGIN_REJECTED_MESSAGE } from "@/lib/security/origin-check";

/** 将浏览器登录获得的 session 写入服务端 cookie，供 middleware 识别 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: ORIGIN_REJECTED_MESSAGE }, { status: 403 });
    }

    const limited = rateLimitOrResponse(request, {
      scope: "auth:set-session",
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (limited) return limited;

    const body = await request.json();
    const access_token = body.access_token as string | undefined;
    const refresh_token = body.refresh_token as string | undefined;

    if (!access_token || !refresh_token) {
      return NextResponse.json({ error: "缺少 session 参数" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: SupabaseCookieToSet[]) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { error } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "同步登录状态失败" }, { status: 500 });
  }
}
