import {
  formatCurrency,
  formatDateRange,
  formatWeeklyHours,
  hasCyclePricing,
  recalcStoredPricing,
} from "@/lib/platform/request-pricing";
import type { ParentRequest } from "@/types/database";
import { TrialFeePolicyNotice } from "@/components/parent/trial-fee-policy-notice";

interface RequestPricingDisplayProps {
  request: ParentRequest;
  showTutorIncome?: boolean;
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
        ? `¥${request.budget_min}/时`
        : request.hourly_rate
          ? `¥${request.hourly_rate}/时`
          : null;
    if (!legacy) return null;
    return (
      <p
        className={
          compact ? "text-sm font-bold text-[#00BE6E]" : "text-xl font-bold text-[#00BE6E]"
        }
      >
        {legacy}
      </p>
    );
  }

  const pricing = recalcStoredPricing(request);
  const total = pricing?.estimatedTotalPrice ?? 0;
  const tutorIncome = pricing?.tutorExpectedIncome ?? 0;
  const weeklyLabel = formatWeeklyHours(Number(request.lesson_hours));
  const dateLabel = formatDateRange(request.start_date, request.end_date);

  if (compact) {
    return (
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-[#00BE6E]">{formatCurrency(total)}</p>
        {request.hourly_rate != null && request.hourly_rate > 0 && (
          <p className="text-[11px] text-gray-500">¥{request.hourly_rate}/时</p>
        )}
        {showTutorIncome && tutorIncome > 0 && (
          <p className="text-[11px] font-medium text-boss-dark">
            到手 {formatCurrency(tutorIncome)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#00BE6E]/20 bg-[#F6FFFB] p-4 space-y-2">
      {weeklyLabel && (
        <p className="text-sm font-medium text-boss-dark">{weeklyLabel}</p>
      )}
      {dateLabel && <p className="text-sm text-gray-600">{dateLabel}</p>}
      {request.detailed_address && (
        <p className="text-sm text-gray-600 line-clamp-2">
          地点：{request.detailed_address}
        </p>
      )}
      {request.hourly_rate != null && request.hourly_rate > 0 && (
        <p className="text-xs text-gray-500">
          时薪 {formatCurrency(request.hourly_rate)}/时
        </p>
      )}
      <div className="border-t border-[#00BE6E]/15 pt-3 space-y-1">
        <p className="text-base font-bold text-boss-dark">
          预计总费用：
          <span className="text-[#00BE6E]">{formatCurrency(total)}</span>
        </p>
        {pricing && (
          <p className="text-sm text-gray-600">
            信息费（平台保证金，10%）：
            <span className="font-medium">
              {formatCurrency(pricing.platformServiceFee)}
            </span>
          </p>
        )}
        {showTutorIncome && tutorIncome > 0 && (
          <p className="text-base font-bold text-boss-dark pt-1">
            大学生预计到手（0 星估算）：
            <span className="text-[#00BE6E]">{formatCurrency(tutorIncome)}</span>
          </p>
        )}
      </div>
      <TrialFeePolicyNotice
        estimatedTotalPrice={total}
        compact
      />
    </div>
  );
}
