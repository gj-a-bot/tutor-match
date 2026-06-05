/** 周期制需求费用计算（家长端保证金固定 10%） */

import { PARENT_DEPOSIT_FEE_RATE } from "@/lib/platform/tutor-star-fee";

/** @deprecated 请使用 PARENT_DEPOSIT_FEE_RATE */
export const PLATFORM_FEE_RATE = PARENT_DEPOSIT_FEE_RATE;
export const DURATION_WEEKS_MIN = 1;
export const DURATION_WEEKS_MAX = 52;

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export interface RequestPricingInput {
  hourlyRate: number;
  weeklyHours: number;
  startDate: string;
  endDate: string;
  feeRate?: number;
}

export interface RequestPricingFromWeeksInput {
  hourlyRate: number;
  weeklyHours: number;
  durationWeeks: number;
  feeRate?: number;
}

export interface RequestPricingResult {
  estimatedTotalPrice: number;
  platformServiceFee: number;
  tutorExpectedIncome: number;
  totalDays: number;
  totalWeeks: number;
}

/** 总费用 = 时薪 × 每周小时 × 上课周数（整数） */
export function calcRequestPricingFromWeeks(
  input: RequestPricingFromWeeksInput
): RequestPricingResult | null {
  const { hourlyRate, weeklyHours, durationWeeks } = input;
  if (
    !hourlyRate ||
    hourlyRate <= 0 ||
    !weeklyHours ||
    weeklyHours < 1 ||
    !durationWeeks ||
    durationWeeks < DURATION_WEEKS_MIN ||
    durationWeeks > DURATION_WEEKS_MAX
  ) {
    return null;
  }

  const weeks = Math.floor(durationWeeks);
  const rate = input.feeRate ?? PLATFORM_FEE_RATE;
  const estimatedTotalPrice = roundMoney(hourlyRate * weeklyHours * weeks);
  const platformServiceFee = roundMoney(estimatedTotalPrice * rate);
  const tutorExpectedIncome = roundMoney(
    estimatedTotalPrice - platformServiceFee
  );

  return {
    estimatedTotalPrice,
    platformServiceFee,
    tutorExpectedIncome,
    totalDays: weeks * 7,
    totalWeeks: weeks,
  };
}

/** 根据开始日期与周数推算结束日期（与 calcRequestPricingFromPeriod 天数一致） */
export function endDateFromStartAndWeeks(
  startDate: string,
  durationWeeks: number
): string | null {
  const start = parseDateOnly(startDate);
  if (!start || durationWeeks < DURATION_WEEKS_MIN) return null;
  const end = new Date(start);
  end.setDate(end.getDate() + Math.floor(durationWeeks) * 7);
  const y = end.getFullYear();
  const m = String(end.getMonth() + 1).padStart(2, "0");
  const d = String(end.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 总费用 = 时薪 × 每周小时 × (结束-开始天数 / 7) — 旧数据回显用 */
export function calcRequestPricingFromPeriod(
  input: RequestPricingInput
): RequestPricingResult | null {
  const { hourlyRate, weeklyHours, startDate, endDate } = input;
  if (
    !hourlyRate ||
    hourlyRate <= 0 ||
    !weeklyHours ||
    weeklyHours < 1 ||
    !startDate ||
    !endDate
  ) {
    return null;
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end || end <= start) return null;

  const totalDays = Math.ceil(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (totalDays < 1) return null;

  const totalWeeks = totalDays / 7;
  const rate = input.feeRate ?? PLATFORM_FEE_RATE;
  const estimatedTotalPrice = roundMoney(
    hourlyRate * weeklyHours * totalWeeks
  );
  const platformServiceFee = roundMoney(estimatedTotalPrice * rate);
  const tutorExpectedIncome = roundMoney(
    estimatedTotalPrice - platformServiceFee
  );

  return {
    estimatedTotalPrice,
    platformServiceFee,
    tutorExpectedIncome,
    totalDays,
    totalWeeks,
  };
}

function parseDateOnly(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

/** @deprecated 旧模型：次数×课时×周数 */
export interface LegacyRequestPricingInput {
  hourlyRate: number;
  lessonHours: number;
  lessonFrequency: number;
  durationWeeks: number;
  feeRate?: number;
}

export function calcRequestPricing(
  input: LegacyRequestPricingInput
): Omit<RequestPricingResult, "totalDays" | "totalWeeks"> {
  const rate = input.feeRate ?? PLATFORM_FEE_RATE;
  const raw =
    input.hourlyRate *
    input.lessonHours *
    input.lessonFrequency *
    input.durationWeeks;
  const estimatedTotalPrice = roundMoney(raw);
  const platformServiceFee = roundMoney(estimatedTotalPrice * rate);
  const tutorExpectedIncome = roundMoney(
    estimatedTotalPrice - platformServiceFee
  );
  return { estimatedTotalPrice, platformServiceFee, tutorExpectedIncome };
}

/** 需求卡片展示用：周期制总费用（非时薪） */
export function resolveRequestTotalPrice(request: {
  estimated_total_price?: number | null;
  hourly_rate?: number | null;
  lesson_hours?: number | null;
  lesson_frequency?: number | null;
  duration_weeks?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  platform_service_fee?: number | null;
  tutor_expected_income?: number | null;
}): number | null {
  const pricing = recalcStoredPricing(request);
  if (pricing && pricing.estimatedTotalPrice > 0) {
    return pricing.estimatedTotalPrice;
  }
  const stored = Number(request.estimated_total_price ?? 0);
  if (stored > 0) return roundMoney(stored);
  return null;
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  const n = roundMoney(Number(amount));
  return `¥${n.toFixed(2)}`;
}

export function formatWeeklyHours(
  weeklyHours: number | null | undefined
): string {
  if (!weeklyHours || weeklyHours <= 0) return "";
  const h = Number(weeklyHours);
  return h % 1 === 0 ? `每周 ${h} 小时` : `每周 ${h} 小时`;
}

export function formatDateRange(
  startDate?: string | null,
  endDate?: string | null
): string {
  if (!startDate || !endDate) return "";
  const s = formatDateLabel(startDate);
  const e = formatDateLabel(endDate);
  if (!s || !e) return "";
  return `${s} — ${e}`;
}

function formatDateLabel(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${m[1]}/${m[2]}/${m[3]}`;
}

export function formatLessonSchedule(
  _frequency: number | null | undefined,
  weeklyHours: number | null | undefined,
  frequencyText?: string | null
): string {
  if (weeklyHours && weeklyHours > 0) {
    return formatWeeklyHours(weeklyHours);
  }
  if (frequencyText?.trim()) return frequencyText.trim();
  return "";
}

export function formatExpectedDuration(request: {
  start_date?: string | null;
  end_date?: string | null;
  expected_duration_text?: string | null;
  expected_duration?: string | null;
}): string {
  const range = formatDateRange(request.start_date, request.end_date);
  if (range) return range;
  return (
    request.expected_duration_text?.trim() ||
    request.expected_duration?.trim() ||
    ""
  );
}

export function hasCyclePricing(request: {
  estimated_total_price?: number | null;
  hourly_rate?: number | null;
  lesson_hours?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  lesson_frequency_text?: string | null;
}): boolean {
  if (request.estimated_total_price != null && request.estimated_total_price > 0) {
    return true;
  }
  if (
    request.hourly_rate &&
    request.hourly_rate > 0 &&
    request.lesson_hours &&
    request.lesson_hours > 0 &&
    request.start_date &&
    request.end_date
  ) {
    return true;
  }
  return Boolean(
    request.hourly_rate &&
      request.lesson_frequency_text?.trim()
  );
}

export function recalcStoredPricing(request: {
  hourly_rate?: number | null;
  lesson_hours?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  estimated_total_price?: number | null;
  platform_service_fee?: number | null;
  tutor_expected_income?: number | null;
  lesson_frequency?: number | null;
  duration_weeks?: number | null;
}): RequestPricingResult | null {
  if (request.hourly_rate && request.lesson_hours && request.duration_weeks) {
    const fromWeeks = calcRequestPricingFromWeeks({
      hourlyRate: request.hourly_rate,
      weeklyHours: Number(request.lesson_hours),
      durationWeeks: request.duration_weeks,
    });
    if (fromWeeks) return fromWeeks;
  }

  if (
    request.hourly_rate &&
    request.lesson_hours &&
    request.start_date &&
    request.end_date
  ) {
    return calcRequestPricingFromPeriod({
      hourlyRate: request.hourly_rate,
      weeklyHours: Number(request.lesson_hours),
      startDate: request.start_date,
      endDate: request.end_date,
    });
  }

  if (
    request.hourly_rate &&
    request.lesson_hours &&
    request.lesson_frequency &&
    request.duration_weeks
  ) {
    const legacy = calcRequestPricing({
      hourlyRate: request.hourly_rate,
      lessonHours: Number(request.lesson_hours),
      lessonFrequency: request.lesson_frequency,
      durationWeeks: request.duration_weeks,
    });
    return { ...legacy, totalDays: 0, totalWeeks: request.duration_weeks };
  }

  const total = Number(request.estimated_total_price ?? 0);
  if (total > 0) {
    const platformServiceFee = roundMoney(
      Number(request.platform_service_fee ?? total * PLATFORM_FEE_RATE)
    );
    const tutorExpectedIncome = roundMoney(
      Number(request.tutor_expected_income ?? total - platformServiceFee)
    );
    return {
      estimatedTotalPrice: total,
      platformServiceFee,
      tutorExpectedIncome,
      totalDays: 0,
      totalWeeks: 0,
    };
  }

  return null;
}
