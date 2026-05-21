import {
  calcRequestPricing,
  formatCurrency,
  formatExpectedDuration,
  formatLessonSchedule,
  hasCyclePricing,
  PLATFORM_FEE_RATE,
} from "@/lib/platform/request-pricing";
import type { ParentRequest } from "@/types/database";

interface RequestPricingDisplayProps {
  request: ParentRequest;
  /** 大学生端展示预计到手 */
  showTutorIncome?: boolean;
  /** 卡片紧凑模式 */
  compact?: boolean;
}

export function RequestPricingDisplay({
  request,
  showTutorIncome = false,
  compact = false,
}: RequestPricingDisplayProps) {
  if (!hasCyclePricing(request)) {
    const legacy =
      request.budget_min && request.budget_max
        ? `¥${request.budget_min}-${request.budget_max}/时`
        : request.budget_max
          ? `¥${request.budget_max}/时以内`
          : request.budget_min
            ? `¥${request.budget_min}/时起`
            : null;
    if (!legacy) return null;
    return (
      <p className={compact ? "text-sm font-bold text-[#00BE6E]" : "text-xl font-bold text-[#00BE6E]"}>
        {legacy}
      </p>
    );
  }

  let total = Number(request.estimated_total_price ?? 0);
  let platformFee = Number(request.platform_service_fee ?? 0);
  let tutorIncome = Number(request.tutor_expected_income ?? 0);

  if (
    total <= 0 &&
    request.hourly_rate &&
    request.lesson_hours &&
    request.lesson_frequency &&
    request.duration_weeks
  ) {
    const calc = calcRequestPricing({
      hourlyRate: request.hourly_rate,
      lessonHours: Number(request.lesson_hours),
      lessonFrequency: request.lesson_frequency,
      durationWeeks: request.duration_weeks,
    });
    total = calc.estimatedTotalPrice;
    platformFee = calc.platformServiceFee;
    tutorIncome = calc.tutorExpectedIncome;
  }

  const scheduleLine = formatLessonSchedule(
    request.lesson_frequency,
    Number(request.lesson_hours),
    request.lesson_frequency_text
  );
  const durationText = formatExpectedDuration(request);
  const durationLine = durationText ? `预计持续：${durationText}` : null;

  if (compact) {
    return (
      <div className="text-right">
        <p className="text-sm font-bold text-[#00BE6E]">{formatCurrency(total)}</p>
        {showTutorIncome && tutorIncome > 0 && (
          <p className="text-[11px] font-medium text-boss-dark">预计到手 {formatCurrency(tutorIncome)}</p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#00BE6E]/20 bg-[#F6FFFB] p-4 space-y-2">
      {scheduleLine && (
        <p className="text-sm font-medium text-boss-dark">{scheduleLine}</p>
      )}
      {durationLine && <p className="text-sm text-gray-600">{durationLine}</p>}
      {request.detailed_address && (
        <p className="text-sm text-gray-600">地点：{request.detailed_address}</p>
      )}
      {request.hourly_rate != null && request.hourly_rate > 0 && (
        <p className="text-xs text-gray-500">时薪 {formatCurrency(request.hourly_rate)}</p>
      )}
      <div className="border-t border-[#00BE6E]/15 pt-3 space-y-1">
        <p className="text-base font-bold text-boss-dark">
          预计总费用：<span className="text-[#00BE6E]">{formatCurrency(total)}</span>
        </p>
        <p className="text-sm text-gray-600">
          平台服务保障费：<span className="font-medium">{formatCurrency(platformFee)}</span>
        </p>
        <p className="text-[11px] text-gray-400 leading-relaxed">
          平台将抽取总费用的 {Math.round(PLATFORM_FEE_RATE * 100)}% 作为信息匹配、平台保障与客服撮合服务费
        </p>
        {showTutorIncome && (
          <p className="text-base font-bold text-boss-dark pt-1">
            预计到手收入：<span className="text-[#00BE6E]">{formatCurrency(tutorIncome)}</span>
          </p>
        )}
      </div>
    </div>
  );
}
