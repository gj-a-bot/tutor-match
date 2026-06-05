import type { SupabaseClient } from "@supabase/supabase-js";

/** 家长端固定保证金比例（总费用 × 10%） */
export const PARENT_DEPOSIT_FEE_RATE = 0.1;

export const MAX_TUTOR_STAR_LEVEL = 5;

/** 各星级对应的大学生端平台抽佣比例 */
export const TUTOR_STAR_FEE_TABLE = [
  { stars: 0, rate: 0.1, label: "0 星（暂无 VIP 家长评价）" },
  { stars: 1, rate: 0.09, label: "1 星" },
  { stars: 2, rate: 0.08, label: "2 星" },
  { stars: 3, rate: 0.07, label: "3 星" },
  { stars: 4, rate: 0.06, label: "4 星" },
  { stars: 5, rate: 0.05, label: "5 星" },
] as const;

/** 根据星级（0~5）计算大学生端抽佣比例 */
export function tutorPlatformFeeRateFromStar(starLevel: number): number {
  const stars = Math.max(
    0,
    Math.min(MAX_TUTOR_STAR_LEVEL, Math.floor(starLevel))
  );
  return (10 - stars) / 100;
}

export function formatTutorFeeRatePercent(starLevel: number): string {
  return `${Math.round(tutorPlatformFeeRateFromStar(starLevel) * 100)}%`;
}

/**
 * VIP 家长评星 → 结算星级（平均后向下取整）
 * 无评价时为 0 星（未接过 VIP 家长单 / 尚无评价）
 */
export function computeTutorStarLevel(
  reviewCount: number,
  avgRating: number | null | undefined
): number {
  if (reviewCount <= 0 || avgRating == null || Number.isNaN(avgRating)) {
    return 0;
  }
  return Math.max(
    1,
    Math.min(MAX_TUTOR_STAR_LEVEL, Math.floor(avgRating))
  );
}

export function computeAvgRating(ratings: number[]): number | null {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / ratings.length) * 100) / 100;
}

export type TutorStarFeeSnapshot = {
  starLevel: number;
  avgRating: number | null;
  reviewCount: number;
  feeRate: number;
};

/** 查询大学生当前结算星级与抽佣比例 */
export async function getTutorStarFeeSnapshot(
  supabase: SupabaseClient,
  tutorUserId: string
): Promise<TutorStarFeeSnapshot> {
  const { data: reviews } = await supabase
    .from("tutor_reviews")
    .select("rating")
    .eq("tutor_user_id", tutorUserId);

  const ratings = (reviews ?? []).map((r) => Number(r.rating));
  const reviewCount = ratings.length;
  const avgRating = computeAvgRating(ratings);
  const starLevel = computeTutorStarLevel(reviewCount, avgRating);
  const feeRate = tutorPlatformFeeRateFromStar(starLevel);

  return { starLevel, avgRating, reviewCount, feeRate };
}

/** 同步 tutor_profiles 上的 avg_rating 与 star_level */
export async function syncTutorStarProfile(
  supabase: SupabaseClient,
  tutorUserId: string
): Promise<TutorStarFeeSnapshot> {
  const snapshot = await getTutorStarFeeSnapshot(supabase, tutorUserId);

  const { error } = await supabase
    .from("tutor_profiles")
    .update({
      avg_rating: snapshot.avgRating,
      star_level: snapshot.starLevel,
    } as Record<string, unknown>)
    .eq("user_id", tutorUserId);

  if (error && /star_level|schema cache/i.test(error.message)) {
    await supabase
      .from("tutor_profiles")
      .update({ avg_rating: snapshot.avgRating })
      .eq("user_id", tutorUserId);
  }

  return snapshot;
}

export function describeTutorStarFee(starLevel: number): string {
  const row = TUTOR_STAR_FEE_TABLE.find((item) => item.stars === starLevel);
  const rate = formatTutorFeeRatePercent(starLevel);
  return row ? `${row.label} · 平台抽佣 ${rate}` : `平台抽佣 ${rate}`;
}
