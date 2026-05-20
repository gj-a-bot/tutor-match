import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/lib/constants/pagination";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));

  let query = supabase
    .from("parent_requests")
    .select(
      "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,description,status,created_at",
      { count: "exact" }
    )
    .eq("status", "approved");

  const q = sp.get("q");
  if (q) {
    query = query.or(
      `subject.ilike.%${q}%,description.ilike.%${q}%,grade.ilike.%${q}%`
    );
  }
  if (sp.get("subject") && sp.get("subject") !== "all") {
    query = query.eq("subject", sp.get("subject")!);
  }
  if (sp.get("grade") && sp.get("grade") !== "all") {
    query = query.eq("grade", sp.get("grade")!);
  }
  if (sp.get("region") && sp.get("region") !== "all") {
    query = query.eq("region", sp.get("region")!);
  }
  if (sp.get("mode") && sp.get("mode") !== "all") {
    query = query.eq("teaching_mode", sp.get("mode")!);
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await query
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

  return NextResponse.json({
    requests: data ?? [],
    page,
    totalPages,
    hasMore: page < totalPages,
  });
}
