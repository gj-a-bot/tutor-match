import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { HOME_REQUESTS_LIMIT, HOME_TUTORS_LIMIT } from "@/lib/constants/pagination";
import type { ParentRequest, TutorProfile } from "@/types/database";

const EMPTY_HOME = {
  tutors: [] as TutorProfile[],
  requests: [] as ParentRequest[],
  registeredTutorCount: 0,
};

async function fetchHomeData(): Promise<{
  tutors: TutorProfile[];
  requests: ParentRequest[];
  /** 已创建简历的大学生总数（tutor_profiles 行数） */
  registeredTutorCount: number;
}> {
  try {
    const supabase = createPublicClient();

    const fetchPromise = Promise.all([
      supabase
        .from("tutor_profiles")
        .select(
          "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at,current_status,active_order_count,completed_order_count,max_concurrent_orders,response_speed_label,school_verified,completion_rate"
        )
        .eq("status", "approved")
        .order("view_count", { ascending: false })
        .limit(HOME_TUTORS_LIMIT),
      supabase
        .from("tutor_profiles")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("parent_requests")
        .select(
          "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,lesson_frequency_text,expected_duration_text,detailed_address,hourly_rate,estimated_total_price,platform_service_fee,tutor_expected_income,description,status,lifecycle_status,applicant_count,view_count,created_at"
        )
        .eq("status", "approved")
        .eq("lifecycle_status", "open")
        .order("created_at", { ascending: false })
        .limit(HOME_REQUESTS_LIMIT),
    ]);

    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 8000)
    );

    const raced = await Promise.race([fetchPromise, timeoutPromise]);
    if (!raced) {
      console.warn("fetchHomeData: timeout");
      return EMPTY_HOME;
    }

    const [tutorListRes, registeredRes, requestRes] = raced;

    return {
      tutors: (tutorListRes.data || []) as TutorProfile[],
      requests: (requestRes.data || []) as ParentRequest[],
      registeredTutorCount: registeredRes.count ?? 0,
    };
  } catch (err) {
    console.warn("fetchHomeData:", err);
    return EMPTY_HOME;
  }
}

/** 首页数据缓存 60 秒，减少 Supabase 重复查询 */
export const getCachedHomeData = unstable_cache(fetchHomeData, ["home-page-data"], {
  revalidate: 60,
  tags: ["home"],
});
