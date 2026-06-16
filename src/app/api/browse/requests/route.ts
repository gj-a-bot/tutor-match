import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchRequestsBrowsePage } from "@/lib/browse/fetch-requests-browse";
import { requestFiltersFromSearchParams } from "@/lib/browse/request-browse-filters";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
  const filters = requestFiltersFromSearchParams(sp);

  const result = await fetchRequestsBrowsePage(supabase, filters, page);

  if (result.error) {
    return NextResponse.json(
      {
        error: result.error,
        requests: [],
        page: result.page,
        hasMore: false,
      },
      { status: 504 }
    );
  }

  return NextResponse.json({
    requests: result.requests,
    page: result.page,
    hasMore: result.hasMore,
  });
}
