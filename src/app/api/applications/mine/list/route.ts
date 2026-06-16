import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  fetchParentRequestsByIds,
  fetchTutorApplicationRows,
  mapTutorApplicationItems,
} from "@/lib/platform/fetch-tutor-applications";

/** 大学生全部投递列表（含需求信息） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { rows, error } = await fetchTutorApplicationRows(supabase, user.id, {
      limit: 100,
    });

    if (error) {
      console.error("GET /api/applications/mine/list applications:", error);
      return NextResponse.json({ error }, { status: 500 });
    }

    const requestIds = [...new Set(rows.map((r) => r.request_id))];
    const requestMap = await fetchParentRequestsByIds(supabase, requestIds);
    const applications = mapTutorApplicationItems(rows, requestMap);

    return NextResponse.json({ applications });
  } catch (err) {
    console.error("GET /api/applications/mine/list:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "服务器错误" },
      { status: 500 }
    );
  }
}
