import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";

/** 家长未读投递：待处理且未打开过简历列表 */
export async function countParentUnreadApplications(
  supabase: SupabaseClient,
  parentId: string
): Promise<number> {
  return safeQuery(
    "countParentUnreadApplications",
    async () => {
      const { count, error } = await supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("parent_id", parentId)
        .in("status", ["pending", "reviewing"])
        .is("parent_viewed_at", null);

      if (error) {
        const msg = (error.message ?? "").toLowerCase();
        if (
          error.code === "42703" ||
          msg.includes("parent_viewed_at")
        ) {
          const { count: fallback } = await supabase
            .from("applications")
            .select("id", { count: "exact", head: true })
            .eq("parent_id", parentId)
            .in("status", ["pending", "reviewing"]);
          return fallback ?? 0;
        }
        throw error;
      }
      return count ?? 0;
    },
    0
  );
}
