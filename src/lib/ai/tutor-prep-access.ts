import type { SupabaseClient } from "@supabase/supabase-js";

export type TutorPrepAccessReason = "no_active_order" | "order_settled";

export interface TutorPrepAccessContext {
  orderId?: string;
  requestId?: string;
  subject?: string;
  grade?: string;
  orderStatus?: string;
  lifecycleStatus?: string;
}

export interface TutorPrepAccessResult {
  allowed: boolean;
  reason?: TutorPrepAccessReason;
  message?: string;
  context?: TutorPrepAccessContext;
}

const ACTIVE_ORDER_STATUSES = ["pending", "in_progress"] as const;
const ACTIVE_REQUEST_LIFECYCLES = ["assigned", "in_progress"] as const;

async function loadRequestContext(
  supabase: SupabaseClient,
  requestId: string
): Promise<Pick<TutorPrepAccessContext, "subject" | "grade" | "lifecycleStatus">> {
  const { data } = await supabase
    .from("parent_requests")
    .select("subject, grade, lifecycle_status")
    .eq("id", requestId)
    .maybeSingle();

  return {
    subject: data?.subject ?? undefined,
    grade: data?.grade ?? undefined,
    lifecycleStatus: data?.lifecycle_status ?? undefined,
  };
}

async function hasSettledOrderForRequest(
  supabase: SupabaseClient,
  tutorUserId: string,
  requestId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("orders")
    .select("id")
    .eq("request_id", requestId)
    .eq("tutor_id", tutorUserId)
    .eq("status", "completed")
    .not("settled_at", "is", null)
    .limit(1)
    .maybeSingle();

  return Boolean(data?.id);
}

/**
 * 大学生小优备课：仅在「已接单且未结课结算」期间可用。
 * - 有效：订单 pending/in_progress 且未 settled；或需求已派遣/上课中且对应单未结算
 * - 无效：无进行中单；或最近一单已 completed 且 settled_at 已有值
 */
export async function getTutorPrepAccess(
  supabase: SupabaseClient,
  tutorUserId: string
): Promise<TutorPrepAccessResult> {
  const { data: activeOrders } = await supabase
    .from("orders")
    .select("id, request_id, status, settled_at")
    .eq("tutor_id", tutorUserId)
    .in("status", [...ACTIVE_ORDER_STATUSES])
    .is("settled_at", null)
    .order("created_at", { ascending: false })
    .limit(1);

  const activeOrder = activeOrders?.[0];
  if (activeOrder) {
    const requestId = activeOrder.request_id as string | null;
    const reqCtx = requestId
      ? await loadRequestContext(supabase, requestId)
      : {};

    return {
      allowed: true,
      context: {
        orderId: activeOrder.id,
        requestId: requestId ?? undefined,
        orderStatus: activeOrder.status,
        ...reqCtx,
      },
    };
  }

  const { data: assignedRequests } = await supabase
    .from("parent_requests")
    .select("id, subject, grade, lifecycle_status")
    .eq("assigned_tutor_user_id", tutorUserId)
    .in("lifecycle_status", [...ACTIVE_REQUEST_LIFECYCLES])
    .is("admin_withdrawn_at", null)
    .order("assigned_at", { ascending: false })
    .limit(3);

  for (const req of assignedRequests ?? []) {
    const settled = await hasSettledOrderForRequest(supabase, tutorUserId, req.id);
    if (!settled) {
      return {
        allowed: true,
        context: {
          requestId: req.id,
          subject: req.subject ?? undefined,
          grade: req.grade ?? undefined,
          lifecycleStatus: req.lifecycle_status ?? undefined,
        },
      };
    }
  }

  const { data: lastSettled } = await supabase
    .from("orders")
    .select("id, settled_at")
    .eq("tutor_id", tutorUserId)
    .eq("status", "completed")
    .not("settled_at", "is", null)
    .order("settled_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastSettled?.id) {
    return {
      allowed: false,
      reason: "order_settled",
      message:
        "上一单已结课并完成结算，小优备课已暂停。接到新订单后可再次使用。",
    };
  }

  return {
    allowed: false,
    reason: "no_active_order",
    message: "小优备课需在平台正式接单后使用。浏览需求投递简历，家长确认后即可开始备课。",
  };
}
