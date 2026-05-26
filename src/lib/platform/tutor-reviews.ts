import type { SupabaseClient } from "@supabase/supabase-js";

/** 快捷评价标签（大众点评风格） */
export const REVIEW_QUICK_TAGS = [
  "讲解清晰",
  "守时守约",
  "耐心负责",
  "沟通顺畅",
  "效果显著",
  "态度友好",
] as const;

export type ParentOrderReviewRow = {
  id: string;
  status: string;
  amount: number;
  lesson_count: number | null;
  completed_at: string | null;
  created_at: string;
  tutor_id: string;
  tutor_name: string;
  tutor_school: string | null;
  tutor_avatar_url: string | null;
  tutor_profile_id: string | null;
  review: {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
  } | null;
  canReview: boolean;
};

export async function listParentOrdersWithReviews(
  supabase: SupabaseClient,
  parentId: string
): Promise<ParentOrderReviewRow[]> {
  const { data: orders, error } = await supabase
    .from("orders")
    .select(
      "id,status,amount,lesson_count,completed_at,created_at,tutor_id,updated_at"
    )
    .eq("parent_id", parentId)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error || !orders?.length) return [];

  const orderIds = orders.map((o) => o.id);
  const tutorIds = [...new Set(orders.map((o) => o.tutor_id as string))];

  const [{ data: reviews }, { data: tutors }] = await Promise.all([
    supabase
      .from("tutor_reviews")
      .select("id,order_id,rating,comment,created_at")
      .eq("parent_id", parentId)
      .in("order_id", orderIds),
    supabase
      .from("tutor_profiles")
      .select("id,user_id,name,school,avatar_url")
      .in("user_id", tutorIds),
  ]);

  const reviewByOrder = new Map(
    (reviews ?? []).map((r) => [
      r.order_id as string,
      {
        id: r.id as string,
        rating: r.rating as number,
        comment: r.comment as string | null,
        created_at: r.created_at as string,
      },
    ])
  );

  const tutorByUser = new Map(
    (tutors ?? []).map((t) => [t.user_id as string, t])
  );

  return orders.map((o) => {
    const tutor = tutorByUser.get(o.tutor_id as string);
    const review = reviewByOrder.get(o.id as string) ?? null;
    return {
      id: o.id as string,
      status: o.status as string,
      amount: Number(o.amount),
      lesson_count: o.lesson_count as number | null,
      completed_at: o.completed_at as string | null,
      created_at: o.created_at as string,
      tutor_id: o.tutor_id as string,
      tutor_name: (tutor?.name as string) ?? "学习伙伴",
      tutor_school: (tutor?.school as string) ?? null,
      tutor_avatar_url: (tutor?.avatar_url as string) ?? null,
      tutor_profile_id: (tutor?.id as string) ?? null,
      review,
      canReview: o.status === "completed" && !review,
    };
  });
}

/** 某家长对某大学生最近一笔可评价订单 */
export async function findReviewableOrderForTutor(
  supabase: SupabaseClient,
  parentId: string,
  tutorUserId: string
): Promise<{ orderId: string; amount: number; completedAt: string | null } | null> {
  const { data: orders } = await supabase
    .from("orders")
    .select("id,amount,completed_at,created_at")
    .eq("parent_id", parentId)
    .eq("tutor_id", tutorUserId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(10);

  if (!orders?.length) return null;

  const { data: reviews } = await supabase
    .from("tutor_reviews")
    .select("order_id")
    .eq("parent_id", parentId)
    .in(
      "order_id",
      orders.map((o) => o.id)
    );

  const reviewed = new Set((reviews ?? []).map((r) => r.order_id));
  const pending = orders.find((o) => !reviewed.has(o.id));
  if (!pending) return null;

  return {
    orderId: pending.id as string,
    amount: Number(pending.amount),
    completedAt: pending.completed_at as string | null,
  };
}

export async function countPendingReviews(
  supabase: SupabaseClient,
  parentId: string
): Promise<number> {
  const rows = await listParentOrdersWithReviews(supabase, parentId);
  return rows.filter((r) => r.canReview).length;
}
