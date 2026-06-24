import { chatCompletion } from "@/lib/ai/mimo-client";
import { PREP_ASSISTANT_DISCLAIMER } from "@/lib/constants/ai";
import type {
  PrepAssistantResult,
  PrepExercise,
  PrepGenerateInput,
  PrepLessonPlan,
  PrepResourceRecommendation,
  PrepResourceSite,
  PrepTeachingStep,
} from "@/types/ai";

function buildPrepPrompt(input: PrepGenerateInput): string {
  return `你是优学平台面向大学生家教的 AI 助手「小优」，负责备课辅助。请根据以下信息，生成一份可直接参考的备课框架（不是代课，而是辅助老师备课）。

## 输入
- 年级：${input.grade}
- 科目：${input.subject}
- 章节/知识点：${input.topic}

请严格输出 JSON（不要 markdown 代码块），结构如下：
{
  "lessonPlan": {
    "objectives": ["教学目标1", "教学目标2", "教学目标3"],
    "keyPoints": ["重点1", "重点2"],
    "difficulties": ["难点1", "难点2"],
    "steps": [
      { "title": "步骤名称", "duration": "约5分钟", "content": "具体怎么做" }
    ],
    "exercises": [
      { "question": "练习题", "hint": "提示（可选）", "difficulty": "基础" }
    ]
  },
  "resources": {
    "sites": [
      { "name": "网站名", "url": "https://...", "description": "一句话说明用途" }
    ],
    "searchKeywords": ["关键词1", "关键词2", "关键词3"]
  },
  "disclaimer": "简短提醒：AI 辅助仅供参考"
}

要求：
- objectives 3-5 条，面向该年级学生，可测量
- keyPoints 2-4 条，difficulties 2-3 条
- steps 4-6 步，含导入、讲解、练习、小结等，每步 content 50-120 字
- exercises 3-5 道，difficulty 只能是「基础」「提高」「拓展」
- sites 恰好 3 个，必须是真实可访问的中文教育/课件资源网站（如智慧教育平台、学科网、一师一优课、国家教育资源公共服务平台等），url 以 https:// 开头
- searchKeywords 3-5 个，便于在课件网站搜索本节课资源
- 语言简洁专业，适合一对一或小班家教
- 只返回 JSON`;
}

function asStringArray(value: unknown, max = 8): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, max);
}

function parseSteps(value: unknown): PrepTeachingStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const title = typeof row.title === "string" ? row.title.trim() : "";
      const content = typeof row.content === "string" ? row.content.trim() : "";
      if (!title || !content) return null;
      const duration =
        typeof row.duration === "string" && row.duration.trim()
          ? row.duration.trim()
          : undefined;
      return { title, content, duration };
    })
    .filter((item): item is PrepTeachingStep => item !== null)
    .slice(0, 8);
}

function parseExercises(value: unknown): PrepExercise[] {
  if (!Array.isArray(value)) return [];
  const levels = new Set(["基础", "提高", "拓展"]);
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const question = typeof row.question === "string" ? row.question.trim() : "";
      if (!question) return null;
      const rawDifficulty =
        typeof row.difficulty === "string" ? row.difficulty.trim() : "基础";
      const difficulty = levels.has(rawDifficulty)
        ? (rawDifficulty as PrepExercise["difficulty"])
        : "基础";
      const hint =
        typeof row.hint === "string" && row.hint.trim() ? row.hint.trim() : undefined;
      return { question, hint, difficulty };
    })
    .filter((item): item is PrepExercise => item !== null)
    .slice(0, 6);
}

function parseSites(value: unknown): PrepResourceSite[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const url = typeof row.url === "string" ? row.url.trim() : "";
      const description =
        typeof row.description === "string" ? row.description.trim() : "";
      if (!name || !url.startsWith("http")) return null;
      return { name, url, description: description || "可搜索相关课件与教案" };
    })
    .filter((item): item is PrepResourceSite => item !== null)
    .slice(0, 3);
}

function parseLessonPlan(raw: unknown): PrepLessonPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const objectives = asStringArray(row.objectives, 6);
  const keyPoints = asStringArray(row.keyPoints, 5);
  const difficulties = asStringArray(row.difficulties, 4);
  const steps = parseSteps(row.steps);
  const exercises = parseExercises(row.exercises);
  if (objectives.length === 0 || steps.length === 0) return null;
  return {
    objectives,
    keyPoints,
    difficulties,
    steps,
    exercises,
  };
}

function parseResources(raw: unknown): PrepResourceRecommendation | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const sites = parseSites(row.sites);
  const searchKeywords = asStringArray(row.searchKeywords, 6);
  if (sites.length === 0 && searchKeywords.length === 0) return null;
  return { sites, searchKeywords };
}

function fallbackResult(input: PrepGenerateInput): PrepAssistantResult {
  return {
    lessonPlan: {
      objectives: [
        `理解${input.topic}的核心概念`,
        `能运用所学解决${input.subject}基础题`,
        `建立与本章前后知识的联系`,
      ],
      keyPoints: [input.topic, `${input.subject}本章核心方法`],
      difficulties: ["概念理解与应用转化", "易错点辨析"],
      steps: [
        {
          title: "复习导入",
          duration: "约5分钟",
          content: `回顾上节课内容，通过1-2个问题引出「${input.topic}」，了解学生已有基础。`,
        },
        {
          title: "新知讲解",
          duration: "约15分钟",
          content: `分点讲解${input.topic}的定义/原理，配合例题演示，边讲边问确认理解。`,
        },
        {
          title: "引导练习",
          duration: "约10分钟",
          content: "师生共同完成1-2道典型题，强调解题步骤与思路。",
        },
        {
          title: "独立练习",
          duration: "约10分钟",
          content: "学生独立完成练习题，教师巡视并及时纠错。",
        },
        {
          title: "课堂小结",
          duration: "约5分钟",
          content: "总结本课重点与易错点，布置课后巩固任务。",
        },
      ],
      exercises: [
        {
          question: `关于「${input.topic}」的基础概念题（请结合教材例题改编）`,
          difficulty: "基础",
        },
        {
          question: `运用${input.topic}解决一道${input.grade}常见题型`,
          hint: "先明确已知与所求，再选择方法",
          difficulty: "提高",
        },
      ],
    },
    resources: {
      sites: [
        {
          name: "国家中小学智慧教育平台",
          url: "https://basic.smartedu.cn/",
          description: "官方课程资源，可按学科年级筛选",
        },
        {
          name: "国家教育资源公共服务平台",
          url: "https://www.eduyun.cn/",
          description: "教案、课件、微课等资源检索",
        },
        {
          name: "学科网",
          url: "https://www.zxxk.com/",
          description: "按知识点搜索试卷与课件",
        },
      ],
      searchKeywords: [
        `${input.grade} ${input.subject} ${input.topic}`,
        `${input.topic} 教案`,
        `${input.topic} 课件`,
      ],
    },
    disclaimer: PREP_ASSISTANT_DISCLAIMER,
  };
}

export function parsePrepAssistantResult(
  content: string,
  input: PrepGenerateInput
): PrepAssistantResult {
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return fallbackResult(input);
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    const lessonPlan = parseLessonPlan(parsed.lessonPlan);
    const resources = parseResources(parsed.resources);
    if (!lessonPlan) {
      return fallbackResult(input);
    }

    return {
      lessonPlan,
      resources: resources ?? fallbackResult(input).resources,
      disclaimer:
        typeof parsed.disclaimer === "string" && parsed.disclaimer.trim()
          ? parsed.disclaimer.trim()
          : PREP_ASSISTANT_DISCLAIMER,
    };
  } catch {
    return fallbackResult(input);
  }
}

export async function generatePrepContent(
  input: PrepGenerateInput
): Promise<{ result: PrepAssistantResult; totalTokens: number }> {
  const prompt = buildPrepPrompt(input);
  const completion = await chatCompletion({
    messages: [{ role: "user", content: prompt }],
    maxTokens: 2500,
    temperature: 0.35,
  });

  return {
    result: parsePrepAssistantResult(completion.content, input),
    totalTokens: completion.totalTokens,
  };
}
