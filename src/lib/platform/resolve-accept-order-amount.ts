import {
  recalcStoredPricing,
  roundMoney,
} from "@/lib/platform/request-pricing";

export type AcceptOrderRequestRow = {
  estimated_total_price?: number | null;
  budget_max?: number | null;
  budget_min?: number | null;
  hourly_rate?: number | null;
  lesson_hours?: number | null;
  lesson_frequency?: number | null;
  duration_weeks?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  platform_service_fee?: number | null;
  tutor_expected_income?: number | null;
};

/** 家长接受投递时用于预创建托管订单的金额 */
export function resolveAcceptOrderAmount(
  req: AcceptOrderRequestRow | null | undefined
): number | null {
  if (!req) return null;

  const pricing = recalcStoredPricing(req);
  if (pricing && pricing.estimatedTotalPrice > 0) {
    return pricing.estimatedTotalPrice;
  }

  const stored = Number(req.estimated_total_price ?? 0);
  if (stored > 0) return roundMoney(stored);

  const hourly = Number(req.hourly_rate ?? 0);
  const weeklyHours = Number(req.lesson_hours ?? 0);
  if (hourly > 0 && weeklyHours > 0) {
    return roundMoney(hourly * weeklyHours);
  }

  const budgetMax = Number(req.budget_max ?? 0);
  if (budgetMax > 0) return roundMoney(budgetMax);

  const budgetMin = Number(req.budget_min ?? 0);
  if (budgetMin > 0) return roundMoney(budgetMin);

  if (hourly > 0) return roundMoney(hourly);

  return null;
}
