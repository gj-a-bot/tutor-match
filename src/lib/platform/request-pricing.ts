/** 周期制需求费用计算（平台服务费默认 15%） */

export const PLATFORM_FEE_RATE = 0.15;

export const LESSON_FREQUENCY_OPTIONS = [
  { value: 1, label: "每周1次" },
  { value: 2, label: "每周2次" },
  { value: 3, label: "每周3次" },
] as const;

export const LESSON_HOURS_OPTIONS = [
  { value: 1, label: "1小时" },
  { value: 1.5, label: "1.5小时" },
  { value: 2, label: "2小时" },
  { value: 2.5, label: "2.5小时" },
  { value: 3, label: "3小时" },
] as const;

export type RequestDurationType = "short_term" | "long_term";

export const EXPECTED_DURATION_OPTIONS: {
  weeks: number;
  label: string;
  durationType: RequestDurationType;
}[] = [
  { weeks: 4, label: "1个月", durationType: "short_term" },
  { weeks: 8, label: "2个月", durationType: "short_term" },
  { weeks: 12, label: "3个月", durationType: "short_term" },
  { weeks: 16, label: "一学期", durationType: "long_term" },
  { weeks: 32, label: "一学年", durationType: "long_term" },
];

export interface RequestPricingInput {
  hourlyRate: number;
  lessonHours: number;
  lessonFrequency: number;
  durationWeeks: number;
  feeRate?: number;
}

export interface RequestPricingResult {
  estimatedTotalPrice: number;
  platformServiceFee: number;
  tutorExpectedIncome: number;
}

export function calcRequestPricing(input: RequestPricingInput): RequestPricingResult {
  const rate = input.feeRate ?? PLATFORM_FEE_RATE;
  const raw =
    input.hourlyRate * input.lessonHours * input.lessonFrequency * input.durationWeeks;
  const estimatedTotalPrice = Math.round(raw);
  const platformServiceFee = Math.round(estimatedTotalPrice * rate);
  const tutorExpectedIncome = estimatedTotalPrice - platformServiceFee;
  return { estimatedTotalPrice, platformServiceFee, tutorExpectedIncome };
}

export function formatLessonFrequency(freq: number | null | undefined): string {
  if (!freq) return "";
  const opt = LESSON_FREQUENCY_OPTIONS.find((o) => o.value === freq);
  return opt?.label ?? `每周${freq}次`;
}

export function formatLessonSchedule(
  frequency: number | null | undefined,
  hours: number | null | undefined,
  frequencyText?: string | null
): string {
  if (frequencyText?.trim()) return frequencyText.trim();
  if (!frequency && !hours) return "";
  const freqLabel = frequency ? formatLessonFrequency(frequency) : "";
  const hoursLabel = hours ? `每次${hours}小时` : "";
  if (freqLabel && hoursLabel) return `${freqLabel}｜${hoursLabel}`;
  return freqLabel || hoursLabel;
}

export function formatExpectedDuration(request: {
  expected_duration_text?: string | null;
  expected_duration?: string | null;
}): string {
  return request.expected_duration_text?.trim() || request.expected_duration?.trim() || "";
}

export function hasCyclePricing(request: {
  estimated_total_price?: number | null;
  lesson_frequency?: number | null;
  lesson_frequency_text?: string | null;
  hourly_rate?: number | null;
}): boolean {
  return (
    (request.estimated_total_price != null && request.estimated_total_price > 0) ||
    (request.lesson_frequency != null && request.lesson_frequency > 0) ||
    Boolean(request.lesson_frequency_text?.trim()) ||
    (request.hourly_rate != null && request.hourly_rate > 0)
  );
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  return `¥${Math.round(Number(amount))}`;
}
