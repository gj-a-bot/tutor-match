/** AI 学习伙伴 / 小优 配置常量 */

/** 面向用户的产品名称（统一品牌） */
export const XIAO_YOU_NAME = "小优";
export const XIAO_YOU_TITLE = "学习助手「小优」";
export const XIAO_YOU_TAGLINE = "随时提问，小优耐心解答";
export const XIAO_YOU_GREETING = "你好！我是小优，你的学习助手";
export const XIAO_YOU_GREETING_HINT =
  "学习、作业、考试和孩子成长相关的问题都可以问我";
export const XIAO_YOU_SCOPE_HINT =
  "专注学习辅导；明显与学习无关的话题我会礼貌引导回来";
export const XIAO_YOU_THINKING = "小优正在思考…";
export const XIAO_YOU_AVATAR_LABEL = "优";

/** 小米 MiMo API 配置 */
export const MIMO_BASE_URL = "https://token-plan-cn.xiaomimimo.com/v1";
export const MIMO_MODEL = "mimo-v2.5-pro";

/** 对话配置 */
export const MAX_CONTEXT_MESSAGES = 20;
export const MAX_INPUT_TOKENS = 4000;
export const MAX_OUTPUT_TOKENS = 2000;
export const DEFAULT_TEMPERATURE = 0.7;

/** 能力提取：每 N 条用户消息触发一次 */
export const ABILITY_EXTRACT_INTERVAL = 5;

/** 画像可信度：至少 N 轮对话才生成画像 */
export const MIN_INTERACTIONS_FOR_PROFILE = 5;

/** 成本控制：VIP 家长每日小优对话轮次（普通家长不可用小优） */
export const DAILY_LIMIT_FREE = 10;
export const DAILY_LIMIT_VIP = 10;

/** 大学生备课助手 */
export const PREP_ASSISTANT_DISCLAIMER =
  "内容由 AI 辅助生成，请结合学生实际情况与教材调整，不可替代您的专业判断。";
/** 大学生在小优页的副标题 */
export const XIAO_YOU_PREP_TAGLINE = "接单后可生成教案框架，结课结算后暂停至下一单";
export const DAILY_LIMIT_TUTOR_PREP = 15;

/** 匹配推荐：返回 Top N */
export const MATCH_TOP_N = 10;

/** 可选年级列表 */
export const AI_GRADES = [
  "小学一年级",
  "小学二年级",
  "小学三年级",
  "小学四年级",
  "小学五年级",
  "小学六年级",
  "初一",
  "初二",
  "初三",
  "高一",
  "高二",
  "高三",
  "大学",
] as const;

/** 首页快捷学科（一键开聊） */
export const AI_POPULAR_SUBJECTS = ["数学", "英语", "物理", "化学", "语文"] as const;

/** 小优能力介绍（会员营销 / 未开通页） */
export const XIAO_YOU_FEATURES = [
  {
    key: "qa",
    title: "学科答疑",
    desc: "苏格拉底式引导，帮孩子理解思路，不直接给答案",
  },
  {
    key: "profile",
    title: "能力画像",
    desc: "对话中自动分析薄弱点，生成可视化学习画像",
  },
  {
    key: "match",
    title: "智能匹配",
    desc: "结合孩子情况，从小优对话与需求中推荐合适学长",
  },
  {
    key: "track",
    title: "学习跟踪",
    desc: "记录辅导进展，便于家长了解阶段性变化",
  },
] as const;

export const XIAO_YOU_VIP_STEPS = [
  { step: "1", title: "开通 VIP", desc: "联系客服完成会员开通" },
  { step: "2", title: "选学科提问", desc: "数学、英语等一键开聊" },
  { step: "3", title: "画像与匹配", desc: "小优帮您找更合适的学长" },
] as const;

export const XIAO_YOU_VIP_INTRO =
  "开通 VIP 后，小优可全天陪孩子练思路、补短板，并帮您更快找到合适的大学生家教。";

/** 小优页会员权益亮点 */
export const XIAO_YOU_VIP_BENEFITS = [
  "小优 AI 学科答疑（每日 10 轮对话）",
  "自动生成孩子能力画像与薄弱点分析",
  "结合对话与需求，智能推荐合适学长",
  "学习进展跟踪，辅助选师与换师决策",
] as const;

/** 新对话推荐首问（按学科） */
export function getStarterQuestions(subject: string): string[] {
  const s = subject.trim() || "学习";
  return [
    `这道${s}题我不太会，能一步步引导我吗？`,
    `请帮我梳理${s}本章的重点和常见易错点`,
    `我${s}基础比较弱，该怎么制定复习计划？`,
    `能出一道${s}练习题并讲解思路吗？`,
    `孩子${s}比较弱，帮我找一位合适的学长`,
  ];
}

/** 学习风格标签 */
export const LEARNING_STYLES: Record<string, string> = {
  visual: "视觉型",
  auditory: "听觉型",
  practice_heavy: "练习型",
  theory_first: "理论型",
  mixed: "混合型",
};

/** 能力等级标签 */
export const ABILITY_LEVELS: Record<number, string> = {
  1: "薄弱",
  2: "偏低",
  3: "中等",
  4: "良好",
  5: "优秀",
};
