import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { HOME_REQUESTS_LIMIT, HOME_TUTORS_LIMIT } from "@/lib/constants/pagination";
import type { ParentRequest, TutorProfile } from "@/types/database";

const EMPTY_HOME = { tutors: [] as TutorProfile[], requests: [] as ParentRequest[] };

async function fetchHomeData(): Promise<{
  tutors: TutorProfile[];
  requests: ParentRequest[];
}> {
  try {
    const supabase = createPublicClient();

    const fetchPromise = Promise.all([
      supabase
        .from("tutor_profiles")
        .select(
          "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at"
        )
        .eq("status", "approved")
        .order("view_count", { ascending: false })
        .limit(HOME_TUTORS_LIMIT),
      supabase
        .from("parent_requests")
        .select(
          "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,description,status,created_at"
        )
        .eq("status", "approved")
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

    const [{ data: tutors }, { data: requests }] = raced;

    return {
      tutors: (tutors || []) as TutorProfile[],
      requests: (requests || []) as ParentRequest[],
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
