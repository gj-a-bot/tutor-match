import type { SupabaseClient } from "@supabase/supabase-js";
import type { PenaltyAction, ViolationCategory } from "@/types/platform";
import { safeQuery } from "@/lib/supabase/safe-query";

/** 学生旷工处罚阶梯 */
export function getNoShowPenalty(noShowCount: number): PenaltyAction | null {
  if (noShowCount >= 3) return "ban_permanent";
  if (noShowCount === 2) return "ban_30d";
  if (noShowCount === 1) return "ban_7d";
  return null;
}

export async function recordViolation(
  supabase: SupabaseClient,
  params: {
    userId: string;
    category: ViolationCategory;
    description: string;
    createdBy?: string;
    orderId?: string;
  }
) {
  return safeQuery(
    "recordViolation",
    async () => {
      const { data, error } = await supabase
        .from("violations")
        .insert({
          user_id: params.userId,
          category: params.category,
          description: params.description,
          related_order_id: params.orderId ?? null,
          created_by: params.createdBy ?? null,
        })
        .select("id")
        .single();

      if (error) return { id: null, error: error.message };

      const { data: rep } = await supabase
        .from("user_reputation")
        .select("violation_count,score")
        .eq("user_id", params.userId)
        .maybeSingle();

      await supabase.from("user_reputation").upsert(
        {
          user_id: params.userId,
          violation_count: (rep?.violation_count ?? 0) + 1,
          score: Math.max(0, (rep?.score ?? 100) - 10),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

      return { id: data.id as string, error: undefined };
    },
    { id: null, error: "记录违规失败" }
  );
}

export async function applyPenalty(
  supabase: SupabaseClient,
  params: {
    userId: string;
    action: PenaltyAction;
    reason: string;
    createdBy: string;
    violationId?: string;
    expiresAt?: string;
  }
) {
  return safeQuery(
    "applyPenalty",
    async () => {
      const { error: penError } = await supabase.from("penalties").insert({
        user_id: params.userId,
        violation_id: params.violationId ?? null,
        action: params.action,
        reason: params.reason,
        expires_at: params.expiresAt ?? null,
        created_by: params.createdBy,
      });

      if (penError) return { ok: false, error: penError.message };

      if (params.action === "ban_7d") {
        const until = new Date();
        until.setDate(until.getDate() + 7);
        await supabase
          .from("profiles")
          .update({ ban_until: until.toISOString() })
          .eq("id", params.userId);
      } else if (params.action === "ban_30d") {
        const until = new Date();
        until.setDate(until.getDate() + 30);
        await supabase
          .from("profiles")
          .update({ ban_until: until.toISOString() })
          .eq("id", params.userId);
      } else if (params.action === "ban_permanent") {
        await supabase.from("profiles").update({ is_banned: true }).eq("id", params.userId);
      } else if (params.action === "revoke_vip") {
        await supabase
          .from("profiles")
          .update({ parent_membership: "free", vip_expires_at: null })
          .eq("id", params.userId);
      }

      return { ok: true, error: undefined };
    },
    { ok: false, error: "执行处罚失败" }
  );
}
