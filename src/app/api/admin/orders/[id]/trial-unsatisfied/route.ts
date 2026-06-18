import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { settleTrialUnsatisfiedOrder } from "@/lib/platform/trial-unsatisfied-settlement";
import type { TrialUnsatisfiedOutcome } from "@/lib/platform/information-fee-policy";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

/** POST: 试课不满意 — outcome=replace 换人 | exit 退出 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { note, outcome } = body as { note?: string; outcome?: TrialUnsatisfiedOutcome };

  if (outcome !== "replace" && outcome !== "exit") {
    return NextResponse.json(
      { error: "请指定 outcome：replace（换人）或 exit（退出）" },
      { status: 400 }
    );
  }

  const db = createAdminClient();
  const result = await settleTrialUnsatisfiedOrder(
    db,
    id,
    auth.user.id,
    outcome,
    note
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    outcome: result.outcome,
    platformRetention: result.platformRetention,
    parentRefund: result.parentRefund,
    replacementBonusGranted: result.replacementBonusGranted,
    proactiveContactFrozen: result.proactiveContactFrozen,
  });
}
