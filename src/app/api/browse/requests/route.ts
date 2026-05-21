import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { fetchBrowseRequests } from "@/lib/platform/request-browse-query";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
  const from = (page - 1) * PAGE_SIZE;

  try {
    const { requests, count } = await fetchBrowseRequests(
      supabase,
      {
        q: sp.get("q") || undefined,
        subject: sp.get("subject") || undefined,
        grade: sp.get("grade") || undefined,
        region: sp.get("region") || undefined,
        mode: sp.get("mode") || undefined,
        lifecycle: sp.get("lifecycle") || undefined,
      },
      from,
      from + PAGE_SIZE - 1
    );

    const totalPages = Math.ceil(count / PAGE_SIZE);

    return NextResponse.json({
      requests,
      page,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (err) {
    console.error("GET /api/browse/requests:", err);
    return NextResponse.json({ error: "加载失败" }, { status: 500 });
  }
}
