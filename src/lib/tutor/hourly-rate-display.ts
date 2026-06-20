/** 未设置或为 0 时，面向家长展示的时薪文案 */
export const HOURLY_RATE_NEGOTIABLE_LABEL = "薪资面议";

export function isValidHourlyRate(rate: number | null | undefined): boolean {
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0;
}

/** 完整展示，如「¥120/时」或「薪资面议」 */
export function formatTutorHourlyRate(
  rate: number | null | undefined
): string {
  if (!isValidHourlyRate(rate)) return HOURLY_RATE_NEGOTIABLE_LABEL;
  return `¥${Math.round(rate!)}/时`;
}

/** 带「约」前缀，如「约 ¥120/时」 */
export function formatTutorHourlyRateApprox(
  rate: number | null | undefined
): string {
  if (!isValidHourlyRate(rate)) return HOURLY_RATE_NEGOTIABLE_LABEL;
  return `约 ¥${Math.round(rate!)}/时`;
}

/** 详情页主价：有效时薪返回「¥120」，无效返回「薪资面议」 */
export function formatTutorHourlyRatePrice(
  rate: number | null | undefined
): string {
  if (!isValidHourlyRate(rate)) return HOURLY_RATE_NEGOTIABLE_LABEL;
  return `¥${Math.round(rate!)}`;
}
