import { createClient } from "@/lib/supabase/server";
import { isVipParent } from "@/lib/platform/membership";
import type { Profile, TutorProfile } from "@/types/database";
import { TutorReviewForm } from "@/components/tutor/tutor-review-form";
import { Star } from "lucide-react";

interface TutorReputationPanelProps {
  tutor: TutorProfile;
  viewerProfile: Profile | null;
}

export async function TutorReputationPanel({
  tutor,
  viewerProfile,
}: TutorReputationPanelProps) {
  const supabase = await createClient();

  const { data: reviews } = await supabase
    .from("tutor_reviews")
    .select("id,rating,comment,created_at,parent_id")
    .eq("tutor_user_id", tutor.user_id)
    .order("created_at", { ascending: false })
    .limit(10);

  const completed = tutor.completed_order_count ?? tutor.order_count ?? 0;
  const completionRate = tutor.completion_rate ?? 100;
  const noShow = tutor.no_show_count ?? 0;
  const avgRating = tutor.avg_rating;

  return (
    <div className="mt-8 rounded-xl border bg-white p-5 shadow-card">
      <h2 className="font-semibold text-boss-dark mb-4">信誉与服务数据</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
        <div className="rounded-lg bg-boss-light p-3">
          <p className="text-lg font-bold text-[#00BE6E]">{completed}</p>
          <p className="text-xs text-gray-500">已完成订单</p>
        </div>
        <div className="rounded-lg bg-boss-light p-3">
          <p className="text-lg font-bold text-boss-dark">{completionRate}%</p>
          <p className="text-xs text-gray-500">完成率</p>
        </div>
        <div className="rounded-lg bg-boss-light p-3">
          <p className="text-lg font-bold text-amber-600">{noShow}</p>
          <p className="text-xs text-gray-500">爽约次数</p>
        </div>
        <div className="rounded-lg bg-boss-light p-3">
          <p className="text-lg font-bold text-boss-dark flex items-center justify-center gap-1">
            {avgRating != null ? (
              <>
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {Number(avgRating).toFixed(1)}
              </>
            ) : (
              "—"
            )}
          </p>
          <p className="text-xs text-gray-500">家长评分</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        回复速度：{tutor.response_speed_label ?? "较快"}
        {tutor.school_verified && " · 学校已认证"}
      </p>

      {reviews && reviews.length > 0 && (
        <div className="mt-6 space-y-3 border-t pt-4">
          <h3 className="text-sm font-medium text-gray-700">家长评价</h3>
          {reviews.map((r) => {
            const row = r as {
              id: string;
              rating: number;
              comment: string | null;
            };
            return (
              <div key={row.id} className="rounded-lg bg-gray-50 p-3 text-sm">
                <p className="font-medium text-amber-600">
                  {"★".repeat(row.rating)}
                  <span className="text-gray-300">{"★".repeat(5 - row.rating)}</span>
                  <span className="ml-2 text-xs text-gray-400">VIP 家长</span>
                </p>
                {row.comment && <p className="mt-1 text-gray-600">{row.comment}</p>}
              </div>
            );
          })}
        </div>
      )}

      {viewerProfile && isVipParent(viewerProfile) && (
        <div className="mt-4 border-t pt-4">
          <p className="text-xs text-gray-500 mb-2">VIP 家长可在订单完成后点评</p>
          <TutorReviewForm tutorUserId={tutor.user_id} tutorProfileId={tutor.id} />
        </div>
      )}
    </div>
  );
}
