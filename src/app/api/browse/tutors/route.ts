import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const access = await checkTutorsBrowseAccess(supabase);
  if (!access.allowed) {
    return NextResponse.json({ error: access.reason }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));

  let query = supabase
    .from("tutor_profiles")
    .select(
      "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at,current_status,active_order_count,completed_order_count,max_concurrent_orders,response_speed_label,school_verified,avg_rating,completion_rate",
      { count: "exact" }
    )
    .eq("status", "approved");

  const q = sp.get("q");
  if (q) {
    query = query.or(`name.ilike.%${q}%,school.ilike.%${q}%,bio.ilike.%${q}%`);
  }
  if (sp.get("subject") && sp.get("subject") !== "all") {
    query = query.contains("subjects", [sp.get("subject")!]);
  }
  if (sp.get("city") && sp.get("city") !== "all") {
    query = query.contains("regions", [sp.get("city")!]);
  }
  if (sp.get("mode") && sp.get("mode") !== "all") {
    query = query.eq("teaching_mode", sp.get("mode")!);
  }
  if (sp.get("minRate")) {
    query = query.gte("hourly_rate", parseInt(sp.get("minRate")!, 10));
  }
  if (sp.get("maxRate")) {
    query = query.lte("hourly_rate", parseInt(sp.get("maxRate")!, 10));
  }
  if (sp.get("tag") && sp.get("tag") !== "all") {
    query = query.contains("tags", [sp.get("tag")!]);
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await query
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

  return NextResponse.json({
    tutors: data ?? [],
    page,
    totalPages,
    hasMore: page < totalPages,
  });
}
