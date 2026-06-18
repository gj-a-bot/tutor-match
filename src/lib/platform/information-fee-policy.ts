import { roundMoney } from "@/lib/platform/request-pricing";
import { PARENT_DEPOSIT_FEE_RATE } from "@/lib/platform/tutor-star-fee";

/** 信息费 = 需求总费用中的平台保证金比例（与家长发布页展示一致） */
export const INFORMATION_FEE_RATE = PARENT_DEPOSIT_FEE_RATE;

/** 试课不满意·退出：平台保留信息费比例 */
export const TRIAL_EXIT_PLATFORM_SHARE = 0.5;

/** 试课不满意·退出：退还家长信息费比例 */
export const TRIAL_EXIT_PARENT_REFUND_SHARE = 0.5;

export type TrialUnsatisfiedOutcome = "replace" | "exit";

export function calcInformationFeeFromTotal(
  estimatedTotalPrice: number
): number {
  if (!estimatedTotalPrice || estimatedTotalPrice <= 0) return 0;
  return roundMoney(estimatedTotalPrice * INFORMATION_FEE_RATE);
}

export interface TrialExitFeeSplit {
  informationFee: number;
  platformRetention: number;
  parentRefund: number;
}

/** 试课不满意·退出：信息费一半归平台，一半退还家长 */
export function calcTrialExitFeeSplit(
  informationFee: number
): TrialExitFeeSplit {
  const fee = roundMoney(Math.max(0, informationFee));
  const platformRetention = roundMoney(fee * TRIAL_EXIT_PLATFORM_SHARE);
  const parentRefund = roundMoney(fee - platformRetention);
  return { informationFee: fee, platformRetention, parentRefund };
}

/** @deprecated 使用 calcTrialExitFeeSplit */
export const calcTrialUnsatisfiedFeeSplit = calcTrialExitFeeSplit;

export const TRIAL_FEE_POLICY_SUMMARY =
  "试课结束后如不满意，可选择：① 换人——信息费不退还，可免费再主动联系 1 位学生继续匹配；② 退出——信息费 50% 补偿平台、50% 退还家长，普通家长此后不可再主动联系，仅可等待学生投递简历（VIP 不受限）。";

export const TRIAL_FEE_POLICY_PUBLISH_HINT =
  "发布需求前请确认上述规则；继续正式合作则按正常托管流程。";

export const TRIAL_FEE_POLICY_ACK_REQUIRED =
  "请先阅读并勾选试课信息费结算规则";

export const PROACTIVE_CONTACT_FROZEN_MESSAGE =
  "试课不满意退出后，普通家长不可再主动联系学生，请等待学生向您的需求投递简历，或升级 VIP。";

export const REPLACEMENT_BONUS_CONTACT_HINT =
  "您有 1 次换人赠送的免费主动联系机会（不扣本月额度）";
