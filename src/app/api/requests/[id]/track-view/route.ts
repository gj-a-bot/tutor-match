import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recordRequestView } from "@/lib/platform/request-views";

interface RouteContext {
  params: { id: string };
}

/** 大学生浏览/标记感兴趣 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request, { params }: RouteContext) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "tutor") {
    return NextResponse.json({ error: "仅大学生可记录" }, { status: 403 });
  }

  let body: { interested?: boolean } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const { data: req } = await supabase
    .from("parent_requests")
    .select("id,status,lifecycle_status")
    .eq("id", params.id)
    .single();

  if (!req || req.status !== "approved" || req.lifecycle_status !== "open") {
    return NextResponse.json({ error: "需求不可记录" }, { status: 400 });
  }

  const result = await recordRequestView(supabase, params.id, user.id, {
    interested: body.interested === true,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
