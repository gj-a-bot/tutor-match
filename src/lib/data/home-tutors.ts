import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { HOME_TUTORS_LIMIT, HOME_TUTORS_POOL } from "@/lib/constants/pagination";
import { sortHomeTutors } from "@/lib/tutor/display-sort";
import type { TutorProfile } from "@/types/database";

const EMPTY = {
  tutors: [] as TutorProfile[],
  registeredTutorCount: 0,
};

async function fetchHomeTutors() {
  try {
    const supabase = createPublicClient();

    // 匿名首页：走只含展示字段的窄视图（043）。基表 tutor_select_approved 已限定
    // TO authenticated，anon 不再能直读基表，学号/学生证路径也不在视图内。
    const tutorsPromise = supabase
      .from("tutor_public_profiles")
      .select(
        "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at,current_status,active_order_count,completed_order_count,max_concurrent_orders,response_speed_label,school_verified,completion_rate,bio,experience,avg_rating"
      )
      .eq("status", "approved")
      .order("view_count", { ascending: false })
      .limit(HOME_TUTORS_POOL);

    const raced = await Promise.race([
      tutorsPromise,
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);

    if (!raced) {
      console.warn("fetchHomeTutors: timeout");
      return EMPTY;
    }

    const tutors = sortHomeTutors((raced.data || []) as TutorProfile[]).slice(
      0,
      HOME_TUTORS_LIMIT
    );

    const countRes = await Promise.race([
      supabase.from("tutor_public_profiles").select("id", { count: "exact", head: true }),
      new Promise<null>((r) => setTimeout(() => r(null), 5000)),
    ]);

    return {
      tutors,
      registeredTutorCount:
        countRes && "count" in countRes ? (countRes.count ?? 0) : tutors.length,
    };
  } catch (err) {
    console.warn("fetchHomeTutors:", err);
    return EMPTY;
  }
}

export const getCachedHomeTutors = unstable_cache(fetchHomeTutors, ["home-tutors"], {
  revalidate: 60,
  tags: ["home", "home-tutors"],
});

export { fetchHomeTutors };
