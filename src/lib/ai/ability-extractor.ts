import type { SupabaseClient } from "@supabase/supabase-js";
import type { AbilityAssessment, KnowledgePointDetail } from "@/types/ai";

/**
 * 从 AI 回复中提取 <ability_assessment> 标签内容
 */
export function extractAssessmentFromContent(
  content: string
): AbilityAssessment | null {
  const match = content.match(
    /<ability_assessment>([\s\S]*?)<\/ability_assessment>/
  );
  if (!match) return null;

  try {
    const json = JSON.parse(match[1].trim());
    // 基本校验
    if (
      !json.knowledge_points ||
      typeof json.overall_level !== "number" ||
      !Array.isArray(json.weak_points)
    ) {
      return null;
    }
    return json as AbilityAssessment;
  } catch {
    return null;
  }
}

/**
 * 从 AI 回复内容中移除 <ability_assessment> 标签
 * （不展示给用户）
 */
export function stripAssessmentTag(content: string): string {
  return content
    .replace(/<ability_assessment>[\s\S]*?<\/ability_assessment>/g, "")
    .trim();
}

/**
 * 合并新的能力评估到已有画像
 * 使用加权平均：新数据权重随交互次数递减
 */
export function mergeAssessment(
  existing: Record<string, KnowledgePointDetail>,
  assessment: AbilityAssessment,
  totalInteractions: number
): Record<string, KnowledgePointDetail> {
  const merged = { ...existing };
  const newWeight = Math.min(0.5, 1 / Math.max(1, totalInteractions));
  const oldWeight = 1 - newWeight;

  for (const [pointName, newDetail] of Object.entries(
    assessment.knowledge_points
  )) {
    const old = merged[pointName];
    if (old) {
      // 加权平均
      merged[pointName] = {
        level: Math.round(old.level * oldWeight + newDetail.level * newWeight),
        confidence: Math.min(
          1,
          old.confidence * oldWeight + 0.8 * newWeight
        ),
        evidence: newDetail.evidence, // 用最新的 evidence
      };
    } else {
      // 新知识点
      merged[pointName] = {
        level: newDetail.level,
        confidence: 0.6, // 初始可信度较低
        evidence: newDetail.evidence,
      };
    }
  }

  return merged;
}

/**
 * 保存能力画像到数据库
 */
export async function saveAbilityProfile(params: {
  supabase: SupabaseClient;
  userId: string;
  subject: string;
  grade?: string | null;
  assessment: AbilityAssessment;
}): Promise<void> {
  const { supabase, userId, subject, grade, assessment } = params;

  // 查询已有画像
  const { data: existing } = await supabase
    .from("student_ability_profiles")
    .select("*")
    .eq("student_user_id", userId)
    .eq("subject", subject)
    .maybeSingle();

  const totalInteractions = existing
    ? (existing.total_interactions ?? 0) + 1
    : 1;

  const mergedKnowledge = mergeAssessment(
    (existing?.knowledge_points as Record<string, KnowledgePointDetail>) ?? {},
    assessment,
    totalInteractions
  );

  const profileData = {
    student_user_id: userId,
    subject,
    grade: grade ?? existing?.grade ?? null,
    knowledge_points: mergedKnowledge,
    summary: assessment.suggestion,
    weak_points: assessment.weak_points,
    strong_points: assessment.strong_points,
    learning_style: assessment.learning_style,
    total_interactions: totalInteractions,
    profile_version: (existing?.profile_version ?? 0) + 1,
    last_analyzed_at: new Date().toISOString(),
  };

  if (existing) {
    await supabase
      .from("student_ability_profiles")
      .update(profileData)
      .eq("id", existing.id);
  } else {
    await supabase.from("student_ability_profiles").insert(profileData);
  }
}

/**
 * 能力提取主流程
 * 从最近的 AI 回复中提取评估结果并保存
 */
export async function extractAndSaveAbility(params: {
  supabase: SupabaseClient;
  userId: string;
  subject: string;
  grade?: string | null;
  sessionId: string;
}): Promise<boolean> {
  // 获取最近 10 条消息
  const { data: messages } = await params.supabase
    .from("ai_chat_messages")
    .select("role, content")
    .eq("session_id", params.sessionId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (!messages || messages.length === 0) return false;

  // 从最近的 assistant 消息中查找评估标签
  for (const msg of messages) {
    if (msg.role !== "assistant") continue;
    const assessment = extractAssessmentFromContent(msg.content);
    if (assessment) {
      await saveAbilityProfile({
        supabase: params.supabase,
        userId: params.userId,
        subject: params.subject,
        grade: params.grade,
        assessment,
      });
      return true;
    }
  }

  return false;
}
