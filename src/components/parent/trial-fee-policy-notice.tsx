"use client";

import {
  calcInformationFeeFromTotal,
  calcTrialExitFeeSplit,
  TRIAL_FEE_POLICY_PUBLISH_HINT,
  TRIAL_FEE_POLICY_SUMMARY,
} from "@/lib/platform/information-fee-policy";
import { formatCurrency } from "@/lib/platform/request-pricing";

interface TrialFeePolicyNoticeProps {
  estimatedTotalPrice?: number | null;
  /** 发布页：需勾选确认 */
  showAckCheckbox?: boolean;
  acked?: boolean;
  onAckChange?: (checked: boolean) => void;
  compact?: boolean;
}

export function TrialFeePolicyNotice({
  estimatedTotalPrice,
  showAckCheckbox = false,
  acked = false,
  onAckChange,
  compact = false,
}: TrialFeePolicyNoticeProps) {
  const infoFee =
    estimatedTotalPrice && estimatedTotalPrice > 0
      ? calcInformationFeeFromTotal(estimatedTotalPrice)
      : null;
  const split =
    infoFee != null ? calcTrialExitFeeSplit(infoFee) : null;

  return (
    <div
      className={
        compact
          ? "rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2.5 text-xs text-amber-900 leading-relaxed"
          : "rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3"
      }
    >
      <p className={compact ? "font-medium" : "text-sm font-semibold text-amber-900"}>
        试课信息费说明
      </p>
      <p className={compact ? "mt-1" : "text-sm text-amber-900/90 leading-relaxed"}>
        {TRIAL_FEE_POLICY_SUMMARY}
      </p>
      {infoFee != null && split && (
        <p className={compact ? "mt-1 text-[11px]" : "text-xs text-amber-800/90 leading-relaxed"}>
          以当前预估信息费 {formatCurrency(infoFee)} 为例：
          <strong className="font-medium"> 换人</strong>时信息费不退还；
          <strong className="font-medium"> 退出</strong>时平台保留{" "}
          {formatCurrency(split.platformRetention)}、退还家长{" "}
          {formatCurrency(split.parentRefund)}。
        </p>
      )}
      {!compact && (
        <p className="text-xs text-amber-800/80">{TRIAL_FEE_POLICY_PUBLISH_HINT}</p>
      )}
      {showAckCheckbox && (
        <label className="flex cursor-pointer items-start gap-2.5 pt-1">
          <input
            type="checkbox"
            checked={acked}
            onChange={(e) => onAckChange?.(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-400 text-[#00BE6E] focus:ring-[#00BE6E]"
          />
          <span className="text-sm text-amber-950">
            我已阅读并同意试课信息费结算规则
          </span>
        </label>
      )}
    </div>
  );
}
