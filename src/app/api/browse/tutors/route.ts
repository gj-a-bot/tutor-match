import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BROWSE_PAGE_SIZE } from "@/lib/constants/pagination";
import { fetchTutorsBrowsePage } from "@/lib/browse/fetch-tutors-browse";
import { tutorFiltersFromSearchParams } from "@/lib/browse/tutor-browse-filters";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const access = await checkTutorsBrowseAccess(supabase);
  // 与 /tutors 页面保持一致：游客可读列表（数据源为脱敏视图），其余原因仍拒绝。
  if (!access.allowed && access.reason !== "guest") {
    return NextResponse.json({ error: access.reason }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
  const filters = tutorFiltersFromSearchParams(sp);

  const result = await fetchTutorsBrowsePage(supabase, filters, page);

  if (result.error) {
    return NextResponse.json(
      {
        error: result.error,
        tutors: [],
        page: result.page,
        hasMore: false,
      },
      { status: 504 }
    );
  }

  return NextResponse.json({
    tutors: result.tutors,
    page: result.page,
    totalPages: Math.ceil(result.count / BROWSE_PAGE_SIZE) || 1,
    hasMore: result.hasMore,
  });
}
