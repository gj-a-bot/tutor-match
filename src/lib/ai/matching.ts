import type { SupabaseClient } from "@supabase/supabase-js";
import type { StudentAbilityProfile, MatchRecommendationTutor } from "@/types/ai";
import type { TutorProfile } from "@/types/database";
import { MATCH_TOP_N } from "@/lib/constants/ai";
import type { ChildMatchContext } from "@/lib/ai/match-context";
import { rerankTutorsWithAi } from "@/lib/ai/match-rerank";
import { compareByScoreThenResumeChars } from "@/lib/tutor/resume";

// ============================================================
// 匹配评分维度
// ============================================================

interface MatchScore {
  total: number;
  dimensions: {
    subjectFit: number;
    weaknessCoverage: number;
    childDescriptionFit: number;
    gradeFit: number;
    regionFit: number;
    teachingModeFit: number;
    reputation: number;
    priceFit: number;
    availability: number;
    experience: number;
  };
  reasons: string[];
}

/** 从描述中提取关键词（简易分词） */
function extractKeywords(text: string): string[] {
  if (!text.trim()) return [];
  const chunks = text
    .replace(/[，。！？、；：\n\r]/g, " ")
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const unique = [...new Set(chunks)];
  return unique.slice(0, 30);
}

/** 家长描述与学长资料契合度 (0-20) */
function calcChildDescriptionFit(
  childDescription: string,
  tutor: TutorProfile
): { score: number; reasons: string[] } {
  const keywords = extractKeywords(childDescription);
  if (keywords.length === 0) {
    return { score: 8, reasons: [] };
  }

  const haystack = [
    tutor.bio ?? "",
    tutor.experience ?? "",
    tutor.tags.join(" "),
    tutor.subjects.join(" "),
    tutor.available_times ?? "",
  ]
    .join(" ")
    .toLowerCase();

  const reasons: string[] = [];
  let matched = 0;

  for (const kw of keywords) {
    const lower = kw.toLowerCase();
    if (haystack.includes(lower)) {
      matched++;
      if (reasons.length < 2 && kw.length >= 2) {
        reasons.push(`契合「${kw}」`);
      }
    }
  }

  const ratio = matched / keywords.length;
  return {
    score: Math.min(20, Math.round(ratio * 20) + (matched > 0 ? 4 : 0)),
    reasons,
  };
}

/** 年级适配 (0-10) */
function calcGradeFit(
  childGrade: string | null,
  tutor: TutorProfile
): { score: number; reason: string } {
  if (!childGrade) return { score: 5, reason: "" };

  const text = [
    tutor.bio ?? "",
    tutor.experience ?? "",
    tutor.tags.join(" "),
  ].join(" ");

  const gradeHints = ["幼儿园", "学前", "小学", "初中", "高中", "初一", "初二", "初三", "高一", "高二", "高三"];
  const childHint = gradeHints.find((g) => childGrade.includes(g)) ?? childGrade.slice(0, 2);

  if (text.includes(childGrade) || text.includes(childHint)) {
    return { score: 10, reason: `有${childGrade}辅导经验` };
  }

  if (childGrade.includes("小学") && /小学|启蒙|基础/.test(text)) {
    return { score: 8, reason: "适合小学阶段" };
  }
  if (/初|中考/.test(childGrade) && /中考|初中/.test(text)) {
    return { score: 8, reason: "有中考/初中经验" };
  }
  if (/高|高考/.test(childGrade) && /高考|高中/.test(text)) {
    return { score: 8, reason: "有高考/高中经验" };
  }

  return { score: 4, reason: "" };
}

/** 地区适配 (0-8) */
function calcRegionFit(
  region: string | null,
  tutor: TutorProfile
): { score: number; reason: string } {
  if (!region) return { score: 4, reason: "" };
  const regions = tutor.regions ?? [];
  if (regions.some((r) => region.includes(r) || r.includes(region))) {
    return { score: 8, reason: "地区匹配" };
  }
  if ((tutor.bio ?? "").includes(region)) {
    return { score: 6, reason: "可覆盖该地区" };
  }
  if (tutor.teaching_mode === "online") {
    return { score: 5, reason: "支持线上" };
  }
  return { score: 0, reason: "" };
}

/** 上课方式适配 (0-7) */
function calcTeachingModeFit(
  mode: string | null,
  tutor: TutorProfile
): { score: number; reason: string } {
  if (!mode || mode === "both") return { score: 4, reason: "" };
  if (tutor.teaching_mode === "both" || tutor.teaching_mode === mode) {
    return {
      score: 7,
      reason: mode === "online" ? "支持线上授课" : "支持上门/线下",
    };
  }
  return { score: 0, reason: "" };
}

function tutorMatchesSubject(targetSubject: string, tutor: TutorProfile): boolean {
  if (tutor.subjects.includes(targetSubject)) return true;
  const related = RELATED_SUBJECTS[targetSubject] ?? [];
  return tutor.subjects.some((s) => related.includes(s));
}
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
  childContext: ChildMatchContext
): MatchScore {
  const targetSubject = childContext.subject;
  const budgetMin = childContext.budgetMin ?? undefined;
  const budgetMax = childContext.budgetMax ?? undefined;
  const reasons: string[] = [];

  const subjectFit = calcSubjectFit(
    targetSubject,
    tutor.subjects,
    tutor.tags
  );
  if (subjectFit.reason) reasons.push(subjectFit.reason);

  const weaknessCoverage = calcWeaknessCoverage(
    [
      ...childContext.weakPoints,
      ...(abilityProfile?.weak_points ?? []),
    ],
    tutor.subjects,
    tutor.tags,
    tutor.bio
  );
  reasons.push(...weaknessCoverage.reasons);

  const childDescriptionFit = calcChildDescriptionFit(
    childContext.childDescription,
    tutor
  );
  reasons.push(...childDescriptionFit.reasons);

  const gradeFit = calcGradeFit(childContext.grade, tutor);
  if (gradeFit.reason) reasons.push(gradeFit.reason);

  const regionFit = calcRegionFit(childContext.region, tutor);
  if (regionFit.reason) reasons.push(regionFit.reason);

  const teachingModeFit = calcTeachingModeFit(childContext.teachingMode, tutor);
  if (teachingModeFit.reason) reasons.push(teachingModeFit.reason);

  const reputation = calcReputation(tutor);
  if (tutor.avg_rating && tutor.avg_rating >= 4.5) {
    reasons.push(`高评分 ${tutor.avg_rating}`);
  }
  if (tutor.school_verified) {
    reasons.push("学校已认证");
  }

  const priceFit = calcPriceFit(tutor.hourly_rate, budgetMin, budgetMax);
  if (priceFit.reason) reasons.push(priceFit.reason);

  const availability = calcAvailability(tutor);
  const experience = calcExperience(tutor);
  if (experience >= 7) {
    reasons.push(`已完成 ${tutor.completed_order_count ?? 0} 单`);
  }

  const total =
    subjectFit.score +
    weaknessCoverage.score +
    childDescriptionFit.score +
    gradeFit.score +
    regionFit.score +
    teachingModeFit.score +
    reputation +
    priceFit.score +
    availability +
    experience;

  return {
    total,
    dimensions: {
      subjectFit: subjectFit.score,
      weaknessCoverage: weaknessCoverage.score,
      childDescriptionFit: childDescriptionFit.score,
      gradeFit: gradeFit.score,
      regionFit: regionFit.score,
      teachingModeFit: teachingModeFit.score,
      reputation,
      priceFit: priceFit.score,
      availability,
      experience,
    },
    reasons: [...new Set(reasons)].slice(0, 6),
  };
}

/**
 * 智能匹配主函数：规则初筛 + 小优 AI 重排
 */
export async function findMatchingTutors(params: {
  supabase: SupabaseClient;
  userId: string;
  childContext: ChildMatchContext;
  useAiRerank?: boolean;
}): Promise<{ tutors: MatchRecommendationTutor[]; summary: string | null }> {
  const { supabase, childContext, useAiRerank = true } = params;
  const { subject, teachingMode } = childContext;

  const { data: abilityProfile } = await supabase
    .from("student_ability_profiles")
    .select("*")
    .eq("student_user_id", params.userId)
    .eq("subject", subject)
    .maybeSingle();

  let query = supabase
    .from("tutor_profiles")
    .select("*")
    .eq("status", "approved")
    .eq("is_suspended", false);

  if (teachingMode && teachingMode !== "both") {
    query = query.in("teaching_mode", [teachingMode, "both"]);
  }

  const { data: allTutors } = await query.limit(200);

  const tutors = (allTutors ?? []).filter((t) =>
    tutorMatchesSubject(subject, t as TutorProfile)
  ) as TutorProfile[];

  if (tutors.length === 0) {
    return { tutors: [], summary: null };
  }

  const scored = tutors
    .map((tutor) => {
      const score = calculateMatchScore(
        tutor,
        abilityProfile as StudentAbilityProfile | null,
        childContext
      );
      const ruleScore: MatchRecommendationTutor = {
        tutor_profile_id: tutor.id,
        tutor_user_id: tutor.user_id,
        name: tutor.name,
        school: tutor.school,
        score: score.total,
        reasons: score.reasons,
      };
      return { tutor, ruleScore, total: score.total };
    })
    .filter((item) => item.total > 0 && calcAvailability(item.tutor) > 0)
    .sort((a, b) =>
      compareByScoreThenResumeChars(a.total, b.total, a.tutor, b.tutor)
    )
    .slice(0, 20);

  if (scored.length === 0) {
    return { tutors: [], summary: null };
  }

  if (useAiRerank && process.env.MIMO_API_KEY) {
    const aiResult = await rerankTutorsWithAi({
      childContext,
      candidates: scored.map(({ tutor, ruleScore }) => ({ tutor, ruleScore })),
    });
    return {
      tutors: aiResult.tutors.slice(0, MATCH_TOP_N),
      summary: aiResult.summary,
    };
  }

  return {
    tutors: scored.map((s) => s.ruleScore).slice(0, MATCH_TOP_N),
    summary: "已根据您描述的孩子情况与需求筛选合适学长",
  };
}
