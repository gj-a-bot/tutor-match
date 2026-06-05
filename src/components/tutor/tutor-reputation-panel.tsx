import { createClient } from "@/lib/supabase/server";
import { isVipParent } from "@/lib/platform/membership";
import { findReviewableOrderForTutor } from "@/lib/platform/tutor-reviews";
import type { Profile, TutorProfile } from "@/types/database";
import { TutorReviewForm } from "@/components/reviews/tutor-review-form";
import { StarRatingDisplay } from "@/components/reviews/star-rating-input";
import { Star } from "lucide-react";
import Link from "next/link";
import {
  describeTutorStarFee,
  formatTutorFeeRatePercent,
  TUTOR_STAR_FEE_TABLE,
  computeTutorStarLevel,
} from "@/lib/platform/tutor-star-fee";

interface TutorReputationPanelProps {
  tutor: TutorProfile;
  viewerProfile: Profile | null;
  viewerUserId: string | null;
}

export async function TutorReputationPanel({
  tutor,
  viewerProfile,
  viewerUserId,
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
  const reviewCount = reviews?.length ?? 0;
  const starLevel =
    tutor.star_level ??
    computeTutorStarLevel(reviewCount, avgRating ?? null);

  let reviewableOrder: Awaited<ReturnType<typeof findReviewableOrderForTutor>> = null;
  if (viewerProfile && viewerUserId && isVipParent(viewerProfile)) {
    reviewableOrder = await findReviewableOrderForTutor(
      supabase,
      viewerUserId,
      tutor.user_id
    );
  }

  return (
    <div className="mt-8 rounded-xl border bg-white p-5 shadow-card">
      <h2 className="mb-4 font-semibold text-boss-dark">信誉与家长评价</h2>
      <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-3 lg:grid-cols-5">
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
          <p className="flex items-center justify-center gap-1 text-lg font-bold text-boss-dark">
            {starLevel > 0 ? (
              <>
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {starLevel} 星
              </>
            ) : (
              "0 星"
            )}
          </p>
          <p className="text-xs text-gray-500">
            {avgRating != null ? `均分 ${Number(avgRating).toFixed(1)}` : "暂无 VIP 评价"}
          </p>
        </div>
        <div className="rounded-lg bg-boss-light p-3">
          <p className="text-lg font-bold text-[#00BE6E]">
            {formatTutorFeeRatePercent(starLevel)}
          </p>
          <p className="text-xs text-gray-500">平台抽佣</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        {describeTutorStarFee(starLevel)} · 多家长评分取平均后向下取整
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {TUTOR_STAR_FEE_TABLE.map((row) => (
          <span
            key={row.stars}
            className={`rounded-full px-2 py-0.5 text-[10px] ${
              row.stars === starLevel
                ? "bg-[#E8FFF3] font-semibold text-[#00A35C]"
                : "bg-gray-100 text-gray-500"
            }`}
          >
            {row.stars}星 {Math.round(row.rate * 100)}%
          </span>
        ))}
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
              created_at: string;
            };
            return (
              <div key={row.id} className="rounded-xl bg-gray-50 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <StarRatingDisplay rating={row.rating} />
                  <span className="text-[10px] text-gray-400">VIP 家长</span>
                </div>
                {row.comment && (
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed text-gray-600">
                    {row.comment}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-gray-400">
                  {new Date(row.created_at).toLocaleDateString("zh-CN")}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {viewerProfile && isVipParent(viewerProfile) && reviewableOrder && (
        <div className="mt-6 border-t pt-4">
          <TutorReviewForm
            orderId={reviewableOrder.orderId}
            tutorUserId={tutor.user_id}
            tutorProfileId={tutor.id}
            tutorName={tutor.name}
            tutorSchool={tutor.school}
            tutorAvatarUrl={tutor.avatar_url}
            orderAmount={reviewableOrder.amount}
            completedAt={reviewableOrder.completedAt}
          />
        </div>
      )}

      {viewerProfile && isVipParent(viewerProfile) && !reviewableOrder && (
        <p className="mt-4 border-t pt-4 text-center text-xs text-gray-500">
          <Link href="/my-orders" className="text-[#00BE6E] hover:underline">
            前往「我的订单」
          </Link>
          查看可评价的已完成订单
        </p>
      )}
    </div>
  );
}
