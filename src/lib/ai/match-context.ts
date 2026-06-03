import type { SupabaseClient } from "@supabase/supabase-js";
import type { ParentRequest } from "@/types/database";
import type { StudentAbilityProfile } from "@/types/ai";

/** 用于智能匹配的孩子/需求画像 */
export interface ChildMatchContext {
  subject: string;
  grade: string | null;
  childGender: string | null;
  region: string | null;
  teachingMode: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  schedule: string | null;
  weakPoints: string[];
  strongPoints: string[];
  learningStyle: string | null;
  abilitySummary: string | null;
  /** 家长描述的孩子情况（需求说明 + 补充） */
  childDescription: string;
  requestId: string | null;
}

function buildDescriptionFromRequest(req: ParentRequest): string {
  const parts: string[] = [];
  parts.push(`${req.grade} · ${req.subject}`);
  if (req.child_gender) parts.push(`孩子性别：${req.child_gender}`);
  if (req.region) parts.push(`地区：${req.region}`);
  if (req.teaching_mode) parts.push(`方式：${req.teaching_mode}`);
  if (req.lesson_frequency_text) parts.push(`频率：${req.lesson_frequency_text}`);
  if (req.expected_duration_text) parts.push(`周期：${req.expected_duration_text}`);
  if (req.schedule) parts.push(`时间：${req.schedule}`);
  if (req.description?.trim()) parts.push(req.description.trim());
  return parts.join("\n");
}

function mergeDescriptions(base: string, extra?: string | null): string {
  const a = base.trim();
  const b = extra?.trim() ?? "";
  if (!a) return b;
  if (!b) return a;
  if (a.includes(b) || b.includes(a)) return a.length >= b.length ? a : b;
  return `${a}\n\n补充说明：${b}`;
}

/** 拉取家长可用于匹配的需求（进行中） */
export async function fetchParentMatchRequests(
  supabase: SupabaseClient,
  userId: string,
  subject?: string
): Promise<ParentRequest[]> {
  let query = supabase
    .from("parent_requests")
    .select(
      "id,subject,grade,child_gender,region,teaching_mode,budget_min,budget_max,schedule,description,lifecycle_status,status,created_at"
    )
    .eq("user_id", userId)
    .in("lifecycle_status", ["open", "matching"])
    .order("created_at", { ascending: false })
    .limit(20);

  if (subject) {
    query = query.eq("subject", subject);
  }

  const { data } = await query;
  return (data ?? []) as ParentRequest[];
}

/** 综合需求、能力画像与家长描述，构建匹配上下文 */
export async function buildChildMatchContext(params: {
  supabase: SupabaseClient;
  userId: string;
  subject: string;
  requestId?: string | null;
  childDescription?: string | null;
  budgetMin?: number;
  budgetMax?: number;
  teachingMode?: string;
}): Promise<ChildMatchContext> {
  const { supabase, userId, subject } = params;

  let request: ParentRequest | null = null;

  if (params.requestId) {
    const { data } = await supabase
      .from("parent_requests")
      .select(
        "id,subject,grade,child_gender,region,teaching_mode,budget_min,budget_max,schedule,description,lifecycle_status,status"
      )
      .eq("id", params.requestId)
      .eq("user_id", userId)
      .maybeSingle();
    request = (data as ParentRequest | null) ?? null;
  } else {
    const requests = await fetchParentMatchRequests(supabase, userId, subject);
    request = requests[0] ?? null;
  }

  const { data: abilityProfile } = await supabase
    .from("student_ability_profiles")
    .select("*")
    .eq("student_user_id", userId)
    .eq("subject", subject)
    .maybeSingle();

  const profile = abilityProfile as StudentAbilityProfile | null;
  const fromRequest = request ? buildDescriptionFromRequest(request) : "";

  return {
    subject,
    grade: request?.grade ?? profile?.grade ?? null,
    childGender: request?.child_gender ?? null,
    region: request?.region ?? null,
    teachingMode: params.teachingMode ?? request?.teaching_mode ?? null,
    budgetMin: params.budgetMin ?? request?.budget_min ?? null,
    budgetMax: params.budgetMax ?? request?.budget_max ?? null,
    schedule: request?.schedule ?? null,
    weakPoints: profile?.weak_points ?? [],
    strongPoints: profile?.strong_points ?? [],
    learningStyle: profile?.learning_style ?? null,
    abilitySummary: profile?.summary ?? null,
    childDescription: mergeDescriptions(fromRequest, params.childDescription),
    requestId: request?.id ?? null,
  };
}

/** 供 AI 重排使用的文本摘要 */
export function formatChildContextForAi(ctx: ChildMatchContext): string {
  const lines: string[] = [
    `学科：${ctx.subject}`,
    ctx.grade ? `年级：${ctx.grade}` : null,
    ctx.childGender ? `性别：${ctx.childGender}` : null,
    ctx.region ? `地区：${ctx.region}` : null,
    ctx.teachingMode ? `上课方式：${ctx.teachingMode}` : null,
    ctx.schedule ? `可用时间：${ctx.schedule}` : null,
    ctx.budgetMin != null || ctx.budgetMax != null
      ? `预算：¥${ctx.budgetMin ?? "?"}-${ctx.budgetMax ?? "?"}/时`
      : null,
    ctx.weakPoints.length > 0 ? `薄弱点：${ctx.weakPoints.join("、")}` : null,
    ctx.strongPoints.length > 0 ? `优势：${ctx.strongPoints.join("、")}` : null,
    ctx.learningStyle ? `学习风格：${ctx.learningStyle}` : null,
    ctx.abilitySummary ? `小优评估：${ctx.abilitySummary}` : null,
    ctx.childDescription ? `家长描述：\n${ctx.childDescription}` : null,
  ].filter(Boolean) as string[];

  return lines.join("\n");
}
