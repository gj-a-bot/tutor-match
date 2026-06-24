/** AI 学习伙伴系统类型定义 */

// ============================================================
// 数据库实体类型
// ============================================================

export type AiMessageRole = "user" | "assistant" | "system";
export type ReportPeriod = "weekly" | "biweekly" | "monthly";

export interface AiChatSession {
  id: string;
  user_id: string;
  subject: string;
  grade: string | null;
  title: string | null;
  message_count: number;
  total_tokens: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MatchRecommendationTutor {
  tutor_profile_id: string;
  tutor_user_id: string;
  name: string;
  school: string;
  score: number;
  reasons: string[];
}

/** 聊天内嵌的学长匹配结果 metadata */
export interface TutorMatchMessageMetadata {
  type: "tutor_match";
  summary?: string;
  tutors: MatchRecommendationTutor[];
  recommendationId?: string;
}

export type AiMessageMetadata = Record<string, unknown> | TutorMatchMessageMetadata;

export interface AiChatMessage {
  id: string;
  session_id: string;
  role: AiMessageRole;
  content: string;
  tokens_used: number;
  metadata: AiMessageMetadata | null;
  created_at: string;
}

export interface KnowledgePointDetail {
  level: number;        // 1-5
  confidence: number;   // 0-1
  evidence: string;
}

export interface StudentAbilityProfile {
  id: string;
  student_user_id: string;
  parent_user_id: string | null;
  subject: string;
  grade: string | null;
  knowledge_points: Record<string, KnowledgePointDetail>;
  summary: string | null;
  weak_points: string[];
  strong_points: string[];
  learning_style: string | null;
  total_interactions: number;
  profile_version: number;
  last_analyzed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiMatchRecommendation {
  id: string;
  student_user_id: string;
  parent_user_id: string | null;
  ability_profile_id: string | null;
  subject: string;
  recommended_tutors: MatchRecommendationTutor[];
  match_count: number;
  status: string;
  created_at: string;
  expires_at: string;
}

export interface LearningProgressReport {
  id: string;
  student_user_id: string;
  parent_user_id: string;
  period: ReportPeriod;
  period_start: string;
  period_end: string;
  report_data: ReportData;
  overall_summary: string | null;
  ai_sessions_count: number;
  questions_asked: number;
  created_at: string;
}

// ============================================================
// 业务类型
// ============================================================

/** 能力评估 — AI 回复中 <ability_assessment> 标签的 JSON 结构 */
export interface AbilityAssessment {
  knowledge_points: Record<string, { level: number; evidence: string }>;
  overall_level: number;
  weak_points: string[];
  strong_points: string[];
  learning_style: string;
  suggestion: string;
}

/** 报告数据结构 */
export interface ReportData {
  subjects: Array<{
    name: string;
    sessions_count: number;
    questions_asked: number;
    weak_points_before: string[];
    weak_points_after: string[];
    improved_points: string[];
  }>;
  total_sessions: number;
  total_questions: number;
  overall_summary: string;
}

/** 对话上下文（发送给 LLM 的消息格式） */
export interface ChatCompletionMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** SSE 流式响应事件 */
export interface StreamEvent {
  type: "token" | "done" | "error";
  content?: string;
  totalTokens?: number;
  error?: string;
}

/** 创建会话请求 */
export interface CreateSessionInput {
  subject: string;
  grade?: string;
  title?: string;
}

/** 发送消息请求 */
export interface SendMessageInput {
  content: string;
}

/** 匹配推荐请求 */
export interface RecommendInput {
  subject: string;
  requestId?: string;
  childDescription?: string;
  budgetMin?: number;
  budgetMax?: number;
  teachingMode?: "online" | "offline" | "both";
}

/** 备课助手 — 教学步骤 */
export interface PrepTeachingStep {
  title: string;
  duration?: string;
  content: string;
}

/** 备课助手 — 课堂练习 */
export interface PrepExercise {
  question: string;
  hint?: string;
  difficulty: "基础" | "提高" | "拓展";
}

/** 备课助手 — AI 教案 */
export interface PrepLessonPlan {
  objectives: string[];
  keyPoints: string[];
  difficulties: string[];
  steps: PrepTeachingStep[];
  exercises: PrepExercise[];
}

/** 备课助手 — 课件网站推荐 */
export interface PrepResourceSite {
  name: string;
  url: string;
  description: string;
}

/** 备课助手 — 资源推荐 */
export interface PrepResourceRecommendation {
  sites: PrepResourceSite[];
  searchKeywords: string[];
}

/** 备课助手 — 完整生成结果 */
export interface PrepAssistantResult {
  lessonPlan: PrepLessonPlan;
  resources: PrepResourceRecommendation;
  disclaimer?: string;
}

/** 备课助手 — 生成请求 */
export interface PrepGenerateInput {
  grade: string;
  subject: string;
  topic: string;
}
