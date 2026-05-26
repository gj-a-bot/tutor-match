import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { HOME_REQUESTS_LIMIT } from "@/lib/constants/pagination";
import type { ParentRequest } from "@/types/database";

async function fetchHomeRequests(): Promise<ParentRequest[]> {
  try {
    const supabase = createPublicClient();
    const raced = await Promise.race([
      supabase
        .from("parent_requests")
        .select(
          "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,lesson_hours,start_date,end_date,lesson_frequency_text,expected_duration_text,detailed_address,hourly_rate,estimated_total_price,platform_service_fee,tutor_expected_income,description,status,lifecycle_status,applicant_count,view_count,featured_priority,created_at"
        )
        .eq("status", "approved")
        .eq("lifecycle_status", "open")
        .order("featured_priority", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(HOME_REQUESTS_LIMIT),
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);

    if (!raced) {
      console.warn("fetchHomeRequests: timeout");
      return [];
    }
    return (raced.data || []) as ParentRequest[];
  } catch (err) {
    console.warn("fetchHomeRequests:", err);
    return [];
  }
}

export const getCachedHomeRequests = unstable_cache(
  fetchHomeRequests,
  ["home-requests"],
  { revalidate: 60, tags: ["home", "home-requests"] }
);
