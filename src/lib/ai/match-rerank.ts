import { chatCompletion } from "@/lib/ai/mimo-client";
import type { MatchRecommendationTutor } from "@/types/ai";
import type { TutorProfile } from "@/types/database";
import { compareByScoreThenResumeChars } from "@/lib/tutor/resume";
import { isValidHourlyRate } from "@/lib/tutor/hourly-rate-display";
import { formatChildContextForAi, type ChildMatchContext } from "./match-context";

interface AiRankItem {
  tutor_user_id: string;
  score: number;
  reasons: string[];
}

function tutorBrief(t: TutorProfile): string {
  return [
    `id:${t.user_id}`,
    `姓名:${t.name}`,
    `学校:${t.school}`,
    `学科:${t.subjects.join("/")}`,
    `时薪:${isValidHourlyRate(t.hourly_rate) ? t.hourly_rate : "面议"}`,
    `方式:${t.teaching_mode}`,
    `地区:${(t.regions ?? []).join("/") || "未填"}`,
    t.avg_rating ? `评分:${t.avg_rating}` : null,
    t.bio ? `简介:${t.bio.slice(0, 120)}` : null,
    t.experience ? `经验:${t.experience.slice(0, 80)}` : null,
    t.tags?.length ? `标签:${t.tags.slice(0, 6).join("/")}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

/**
 * 用小优 AI 结合家长描述，对候选学长重排并生成推荐理由
 */
export async function rerankTutorsWithAi(params: {
  childContext: ChildMatchContext;
  candidates: Array<{ tutor: TutorProfile; ruleScore: MatchRecommendationTutor }>;
}): Promise<{ tutors: MatchRecommendationTutor[]; summary: string | null }> {
  const { childContext, candidates } = params;
  if (candidates.length === 0) {
    return { tutors: [], summary: null };
  }

  const childText = formatChildContextForAi(childContext);
  const tutorList = candidates
    .slice(0, 15)
    .map((c, i) => `${i + 1}. ${tutorBrief(c.tutor)}`)
    .join("\n");

  const prompt = `你是优学平台学习助手「小优」。请根据家长对孩子的描述，从候选大学生家教中选出最合适的 Top ${Math.min(10, candidates.length)} 位。

## 孩子情况
${childText}

## 候选学长（id 为 tutor_user_id）
${tutorList}

请严格输出 JSON（不要 markdown）：
{
  "summary": "一句话说明匹配思路（50字内）",
  "rankings": [
    { "tutor_user_id": "uuid", "score": 85, "reasons": ["理由1", "理由2"] }
  ]
}

要求：
- score 0-100，综合学科、年级适配、薄弱点覆盖、地区/方式、口碑与经验
- reasons 每条 15 字内，面向家长，说明为何适合这个孩子
- 只返回 JSON`;

  try {
    const result = await chatCompletion({
      messages: [{ role: "user", content: prompt }],
      maxTokens: 1200,
      temperature: 0.3,
    });

    const jsonMatch = result.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return fallbackRank(candidates);
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      summary?: string;
      rankings?: AiRankItem[];
    };

    if (!Array.isArray(parsed.rankings) || parsed.rankings.length === 0) {
      return fallbackRank(candidates);
    }

    const byUserId = new Map(candidates.map((c) => [c.tutor.user_id, c]));
    const ranked: MatchRecommendationTutor[] = [];

    for (const item of parsed.rankings) {
      const entry = byUserId.get(item.tutor_user_id);
      if (!entry) continue;
      ranked.push({
        tutor_profile_id: entry.ruleScore.tutor_profile_id,
        tutor_user_id: entry.ruleScore.tutor_user_id,
        name: entry.ruleScore.name,
        school: entry.ruleScore.school,
        score: Math.min(100, Math.max(0, Math.round(item.score))),
        reasons:
          item.reasons?.filter(Boolean).slice(0, 4) ??
          entry.ruleScore.reasons.slice(0, 3),
      });
    }

    if (ranked.length === 0) {
      return fallbackRank(candidates);
    }

    sortRankedByScoreThenResume(ranked, byUserId);

    return {
      tutors: ranked,
      summary: parsed.summary?.trim() || null,
    };
  } catch (err) {
    console.warn("AI 匹配重排失败，使用规则分:", err);
    return fallbackRank(candidates);
  }
}

function sortRankedByScoreThenResume(
  ranked: MatchRecommendationTutor[],
  byUserId: Map<
    string,
    { tutor: TutorProfile; ruleScore: MatchRecommendationTutor }
  >
): void {
  ranked.sort((a, b) =>
    compareByScoreThenResumeChars(
      a.score,
      b.score,
      byUserId.get(a.tutor_user_id)?.tutor,
      byUserId.get(b.tutor_user_id)?.tutor
    )
  );
}

function fallbackRank(
  candidates: Array<{ tutor: TutorProfile; ruleScore: MatchRecommendationTutor }>
): { tutors: MatchRecommendationTutor[]; summary: string | null } {
  const sorted = [...candidates].sort((a, b) =>
    compareByScoreThenResumeChars(
      a.ruleScore.score,
      b.ruleScore.score,
      a.tutor,
      b.tutor
    )
  );

  return {
    tutors: sorted.map((c) => c.ruleScore).slice(0, 10),
    summary: "已根据学科、薄弱点、预算与口碑为您筛选合适学长",
  };
}
