import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";

const DEFAULT_FEE_RATE = 0.15;

/** 平台抽佣比例（0~1） */
export async function getPlatformFeeRate(supabase: SupabaseClient): Promise<number> {
  const row = await safeQuery("getPlatformFeeRate", async () => {
    const { data, error } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "platform_fee_rate")
      .maybeSingle();
    if (error) throw error;
    return data;
  }, null);

  if (!row?.value) return DEFAULT_FEE_RATE;
  const rate = Number(row.value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : DEFAULT_FEE_RATE;
}

export function calcOrderSplit(amount: number, feeRate: number) {
  const platformFee = Math.round(amount * feeRate * 100) / 100;
  const tutorIncome = Math.round((amount - platformFee) * 100) / 100;
  return { platformFee, tutorIncome };
}
