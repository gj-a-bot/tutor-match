import type { SupabaseClient } from "@supabase/supabase-js";
import type { StudentAbilityProfile, MatchRecommendationTutor } from "@/types/ai";
import type { TutorProfile } from "@/types/database";
import { MATCH_TOP_N } from "@/lib/constants/ai";

// ============================================================
// 匹配评分维度
// ============================================================

interface MatchScore {
  total: number;
  dimensions: {
    subjectFit: number;
    weaknessCoverage: number;
    reputation: number;
    priceFit: number;
    availability: number;
    experience: number;
  };
  reasons: string[];
}

/** 相关学科映射 */
const RELATED_SUBJECTS: Record<string, string[]> = {
  数学: ["物理", "化学", "编程"],
  物理: ["数学", "化学"],
  化学: ["数学", "物理", "生物"],
  生物: ["化学"],
  英语: ["英语口语", "雅思", "托福"],
  英语口语: ["英语", "雅思", "托福"],
  语文: ["历史", "政治"],
  历史: ["语文", "政治", "地理"],
  地理: ["历史", "政治"],
  政治: ["历史", "语文"],
};

/** 学科适配评分 (0-25) */
function calcSubjectFit(
  targetSubject: string,
  tutorSubjects: string[],
  tutorTags: string[]
): { score: number; reason: string } {
  // 完全匹配
  if (tutorSubjects.includes(targetSubject)) {
    return { score: 25, reason: `擅长${targetSubject}` };
  }

  // 相关学科匹配
  const related = RELATED_SUBJECTS[targetSubject] ?? [];
  const hasRelated = tutorSubjects.some((s) => related.includes(s));
  if (hasRelated) {
    return { score: 15, reason: `相关学科${tutorSubjects.join("、")}` };
  }

  // 标签关键词匹配
  const tagMatch = tutorTags.some(
    (t) =>
      t.includes(targetSubject) || targetSubject.includes(t)
  );
  if (tagMatch) {
    return { score: 10, reason: "标签涉及相关领域" };
  }

  return { score: 0, reason: "" };
}

/** 弱点覆盖评分 (0-30) */
function calcWeaknessCoverage(
  weakPoints: string[],
  tutorSubjects: string[],
  tutorTags: string[],
  tutorBio: string | null
): { score: number; reasons: string[] } {
  if (weakPoints.length === 0) {
    return { score: 15, reasons: [] }; // 无画像时给中等分
  }

  const reasons: string[] = [];
  let matchedCount = 0;

  for (const weak of weakPoints) {
    // 精确匹配学科
    if (tutorSubjects.some((s) => weak.includes(s) || s.includes(weak))) {
      matchedCount++;
      reasons.push(`覆盖薄弱点「${weak}」`);
      continue;
    }

    // 标签匹配
    if (tutorTags.some((t) => weak.includes(t) || t.includes(weak))) {
      matchedCount++;
      reasons.push(`标签涉及「${weak}」`);
      continue;
    }

    // 简介关键词匹配
    if (tutorBio && (tutorBio.includes(weak) || weak.includes(tutorBio))) {
      matchedCount++;
      reasons.push(`经验涉及「${weak}」`);
    }
  }

  const coverage = weakPoints.length > 0 ? matchedCount / weakPoints.length : 0;
  return {
    score: Math.round(coverage * 30),
    reasons,
  };
}

/** 信誉评分 (0-15) */
function calcReputation(tutor: TutorProfile): number {
  const rating = tutor.avg_rating ?? 3;
  const completionRate = tutor.completion_rate ?? 100;
  const reputationScore = tutor.reputation_score ?? 100;

  let score = rating * 2; // 基础分 (0-10)
  score += (completionRate / 100) * 3; // 完成率加分 (0-3)
  score += (reputationScore / 100) * 2; // 信誉分加分 (0-2)

  return Math.min(15, Math.round(score));
}

/** 价格适配评分 (0-10) */
function calcPriceFit(
  hourlyRate: number,
  budgetMin?: number,
  budgetMax?: number
): { score: number; reason: string } {
  if (!budgetMin && !budgetMax) {
    return { score: 7, reason: "" }; // 无预算约束时给中等分
  }

  const min = budgetMin ?? 0;
  const max = budgetMax ?? Infinity;

  if (hourlyRate >= min && hourlyRate <= max) {
    return { score: 10, reason: "价格在预算范围内" };
  }

  // 价格偏差越小分越高
  const mid = (min + max) / 2;
  const deviation = Math.abs(hourlyRate - mid) / mid;
  const score = Math.max(0, Math.round(10 * (1 - deviation)));

  return { score, reason: "" };
}

/** 可用性评分 (0-10) */
function calcAvailability(tutor: TutorProfile): number {
  if (tutor.current_status === "busy" || tutor.current_status === "offline") {
    return 0;
  }
  if (tutor.is_suspended) return 0;

  const active = tutor.active_order_count ?? 0;
  const max = tutor.max_concurrent_orders ?? 3;
  const remaining = max - active;

  if (remaining <= 0) return 0;
  if (remaining >= 2) return 10;
  return 5;
}

/** 教学经验评分 (0-10) */
function calcExperience(tutor: TutorProfile): number {
  const completed = tutor.completed_order_count ?? 0;
  const rating = tutor.avg_rating ?? 3;

  if (completed === 0) return 3; // 新手给基础分
  if (completed >= 10 && rating >= 4) return 10;
  if (completed >= 5) return 7;
  return 5;
}

// ============================================================
// 主匹配算法
// ============================================================

/**
 * 计算单个家教的匹配分数
 */
export function calculateMatchScore(
  tutor: TutorProfile,
  abilityProfile: StudentAbilityProfile | null,
  targetSubject: string,
  budgetMin?: number,
  budgetMax?: number
): MatchScore {
  const reasons: string[] = [];

  const subjectFit = calcSubjectFit(
    targetSubject,
    tutor.subjects,
    tutor.tags
  );
  if (subjectFit.reason) reasons.push(subjectFit.reason);

  const weaknessCoverage = calcWeaknessCoverage(
    abilityProfile?.weak_points ?? [],
    tutor.subjects,
    tutor.tags,
    tutor.bio
  );
  reasons.push(...weaknessCoverage.reasons);

  const reputation = calcReputation(tutor);
  if (tutor.avg_rating && tutor.avg_rating >= 4.5) {
    reasons.push(`高评分 ${tutor.avg_rating}`);
  }
  if (tutor.school_verified) {
    reasons.push("学校已认证");
  }

  const priceFit = calcPriceFit(
    tutor.hourly_rate,
    budgetMin,
    budgetMax
  );
  if (priceFit.reason) reasons.push(priceFit.reason);

  const availability = calcAvailability(tutor);
  const experience = calcExperience(tutor);
  if (experience >= 7) {
    reasons.push(`已完成 ${tutor.completed_order_count ?? 0} 单`);
  }

  const total =
    subjectFit.score +
    weaknessCoverage.score +
    reputation +
    priceFit.score +
    availability +
    experience;

  return {
    total,
    dimensions: {
      subjectFit: subjectFit.score,
      weaknessCoverage: weaknessCoverage.score,
      reputation,
      priceFit: priceFit.score,
      availability,
      experience,
    },
    reasons,
  };
}

/**
 * 智能匹配主函数
 * 输入学生能力画像，输出排序后的推荐家教列表
 */
export async function findMatchingTutors(params: {
  supabase: SupabaseClient;
  userId: string;
  subject: string;
  budgetMin?: number;
  budgetMax?: number;
  teachingMode?: string;
}): Promise<MatchRecommendationTutor[]> {
  const { supabase, subject, budgetMin, budgetMax, teachingMode } = params;

  // 获取学生能力画像
  const { data: abilityProfile } = await supabase
    .from("student_ability_profiles")
    .select("*")
    .eq("student_user_id", params.userId)
    .eq("subject", subject)
    .maybeSingle();

  // 查询可用家教
  let query = supabase
    .from("tutor_profiles")
    .select("*")
    .eq("status", "approved")
    .eq("is_suspended", false)
    .contains("subjects", [subject]);

  if (teachingMode && teachingMode !== "both") {
    query = query.eq("teaching_mode", teachingMode);
  }

  const { data: tutors } = await query.limit(100);

  if (!tutors || tutors.length === 0) {
    return [];
  }

  // 计算每个家教的匹配分数
  const scored = tutors.map((tutor) => {
    const score = calculateMatchScore(
      tutor,
      abilityProfile as StudentAbilityProfile | null,
      subject,
      budgetMin,
      budgetMax
    );
    return {
      tutor_profile_id: tutor.id,
      tutor_user_id: tutor.user_id,
      name: tutor.name,
      school: tutor.school,
      score: score.total,
      reasons: score.reasons,
    };
  });

  // 排序并取 Top N
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, MATCH_TOP_N);
}
