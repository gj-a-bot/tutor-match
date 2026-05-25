import Link from "next/link";
import { redirect } from "next/navigation";
import { FilePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";
import { formatExpectedDuration, formatLessonSchedule } from "@/lib/platform/request-pricing";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";

export const revalidate = 0;

/** 家长查看自己发布的需求 */
export default async function MyRequestsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/my-requests");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "parent" && profile?.role !== "admin") {
    redirect("/requests");
  }

  const { data: requests } = await supabase
    .from("parent_requests")
    .select(
      "id,subject,grade,region,status,lifecycle_status,lesson_frequency_text,expected_duration_text,detailed_address,applicant_count,view_count,created_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="page-container max-w-2xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-boss-dark">我的需求</h1>
          <p className="mt-1 text-sm text-gray-500">查看发布记录与收到的投递</p>
        </div>
        <Link href="/requests/new">
          <Button variant="boss" size="sm">
            <FilePlus className="mr-1 h-4 w-4" />
            发布
          </Button>
        </Link>
      </div>

      <div className="space-y-3">
        {(requests ?? []).map((req) => {
          const lifecycle = req.lifecycle_status ?? "open";
          const schedule = formatLessonSchedule(null, null, req.lesson_frequency_text);
          const duration = formatExpectedDuration(req);
          const card = (
            <div className="block rounded-xl border bg-white p-4 shadow-card active:bg-gray-50">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-boss-dark">
                    {req.subject} · {req.grade}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{req.region}</p>
                </div>
                <RequestLifecycleBadge lifecycle={lifecycle} compact />
              </div>
              {(schedule || duration) && (
                <p className="mt-2 text-xs text-gray-500">
                  {[schedule, duration].filter(Boolean).join(" · ")}
                </p>
              )}
              <p className="mt-2 text-[11px] text-gray-400">
                {req.applicant_count ?? 0} 人投递 · {req.view_count ?? 0} 次浏览 ·{" "}
                {formatDistanceToNow(new Date(req.created_at), {
                  addSuffix: true,
                  locale: zhCN,
                })}
              </p>
              {req.status === "approved" && (req.applicant_count ?? 0) > 0 && (
                <p className="mt-2 text-xs font-semibold text-[#FF6F00]">
                  点击查看新的家教申请 →
                </p>
              )}
            </div>
          );
          return req.status === "approved" ? (
            <Link key={req.id} href={`/requests/${req.id}/applications`}>
              {card}
            </Link>
          ) : (
            <div key={req.id}>{card}</div>
          );
        })}
        {(!requests || requests.length === 0) && (
          <p className="py-12 text-center text-gray-500">暂无发布记录</p>
        )}
      </div>
    </div>
  );
}
