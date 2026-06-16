import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchTutorApplicationRows } from "@/lib/platform/fetch-tutor-applications";
import { getTutorApplicationDisplay } from "@/lib/platform/application-status";
import type { ApplicationStatus } from "@/types/platform";

export interface MineApplicationItem {
  id: string;
  status: ApplicationStatus;
  parentViewedAt: string | null;
  label: string;
  tone: string;
  createdAt: string;
}

/** 当前大学生已投递的需求及家长处理状态 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const url = new URL(request.url);
    const requestIdsParam = url.searchParams.get("requestIds");
    const requestIds = requestIdsParam
      ? requestIdsParam.split(",").filter(Boolean)
      : null;

    const { rows, error } = await fetchTutorApplicationRows(supabase, user.id, {
      requestIds: requestIds ?? undefined,
      limit: 200,
    });

    if (error) {
      console.error("GET /api/applications/mine:", error);
      return NextResponse.json({ error }, { status: 500 });
    }

    const byRequest: Record<string, MineApplicationItem> = {};
    for (const row of rows) {
      const requestId = row.request_id;
      if (byRequest[requestId]) continue;

      const status = row.status as ApplicationStatus;
      const parentViewedAt = row.parent_viewed_at ?? null;
      const display = getTutorApplicationDisplay(status, parentViewedAt);

      byRequest[requestId] = {
        id: row.id,
        status,
        parentViewedAt,
        label: display.label,
        tone: display.tone,
        createdAt: row.created_at,
      };
    }

    return NextResponse.json({
      applications: byRequest,
      appliedRequestIds: Object.keys(byRequest),
    });
  } catch (err) {
    console.error("GET /api/applications/mine:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "服务器错误" },
      { status: 500 }
    );
  }
}
