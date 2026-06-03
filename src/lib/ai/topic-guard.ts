import { XIAO_YOU_NAME } from "@/lib/constants/ai";

/** 偏离话题时的固定回复（不调用大模型） */
export const XIAO_YOU_OFF_TOPIC_REPLY =
  `抱歉，我是${XIAO_YOU_NAME}，主要帮助解答学习、作业、考试和孩子成长相关的问题。请换个和学习有关的问题问我吧～`;

/** 对话中的简短承接语，允许通过 */
const CONVERSATION_ACK =
  /^(谢谢|感谢|好的|懂了|明白了|知道了|继续|嗯+|ok|hi|hello|你好|在吗|收到|可以|行|没问题|对的|不对|不会|会了|再讲|再来|下一题|换一题)[!！。.?？~～]*$/i;

/** 明确偏离学习/孩子场景的内容（仅拦截高置信度偏离） */
const OFF_TOPIC_PATTERNS: RegExp[] = [
  /政治|选举|政党|意识形态|翻墙|vpn/i,
  /明星|八卦|追剧|综艺|饭圈|偶像/i,
  /恋爱|约会|相亲|彩礼|出轨/i,
  /股票|基金|理财|比特币|彩票|赌博|博彩|网贷/i,
  /游戏攻略|怎么开挂|外挂|代练(?!.*学)/i,
  /色情|成人向|约炮/i,
  /写情书|骂老板|辞职信(?!.*学)|怼人/i,
  /医美|整形(?!.*生物)/i,
  /星座|算命|风水|塔罗/i,
];

/** 学习、学科、孩子相关信号 */
const ON_TOPIC_PATTERNS: RegExp[] = [
  /学习|复习|预习|作业|考试|测验|刷题|题目|解题|讲解|不会做|不懂|不会/i,
  /数学|英语|语文|物理|化学|生物|历史|地理|科学|政治课|思想品德|信息技术/i,
  /孩子|学生|家长|学校|老师|年级|年纪|课堂|上课|背书|默写|作文|范文|阅读理解/i,
  /高考|中考|期末|月考|模拟|竞赛|奥数|单词|语法|方程|公式|定理|知识点/i,
  /学习习惯|专注力|拖延|偏科|成绩|提分|薄弱|巩固|举一反三/i,
  /家教|辅导|学长|学姐|课程|优学|会员|投递|简历|需求/i,
  /编程.*(学|题|作业|考)|算法题|代码题/i,
];

/** 年级、学段等短答（含常见笔误） */
const GRADE_SHORT_ANSWER =
  /^(\d+\s*[年年级]|小[一二三四五六]|初[一二三]|高[一二三]|大[一二三四]|大学|幼儿园|学前)[!！。.?？~～]*$/;

function hasExerciseLikeContent(text: string): boolean {
  return (
    /[\d]+[\s]*[+×÷=\-*\/][\s]*[\d]/.test(text) ||
    /[a-z]\s*[+=]/.test(text) ||
    /求解|计算|化简|证明|因式分解|函数|导数|积分|几何/.test(text)
  );
}

function isFollowUpToAssistant(
  text: string,
  lastAssistantMessage?: string | null
): boolean {
  if (!lastAssistantMessage?.trim()) return false;
  const trimmed = text.trim();
  if (trimmed.length > 120) return false;

  const assistantAsked =
    /[?？]|吗|呢|么|请问|告诉我|说一下|哪个|什么|几年级|哪一?章|哪一?节/.test(
      lastAssistantMessage
    );
  return assistantAsked;
}

export type XiaoYouTopicCheck =
  | { allowed: true }
  | { allowed: false; reply: string };

export interface XiaoYouTopicCheckOptions {
  /** 已在学科会话中：默认放行，仅拦截明确偏离话题 */
  inLearningSession?: boolean;
  /** 上一条助手消息，用于识别对答式短回复 */
  lastAssistantMessage?: string | null;
}

/**
 * 判断用户输入是否在小优服务范围内。
 * 学习会话内：默认允许，只拦截明确偏离；模型 prompt 负责二次把关。
 */
export function checkXiaoYouTopic(
  content: string,
  subject?: string | null,
  options?: XiaoYouTopicCheckOptions
): XiaoYouTopicCheck {
  const text = content.trim();
  if (!text) {
    return { allowed: false, reply: "消息不能为空" };
  }

  if (OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(text))) {
    return { allowed: false, reply: XIAO_YOU_OFF_TOPIC_REPLY };
  }

  if (CONVERSATION_ACK.test(text)) {
    return { allowed: true };
  }

  if (subject?.trim() && text.includes(subject.trim())) {
    return { allowed: true };
  }

  if (
    ON_TOPIC_PATTERNS.some((pattern) => pattern.test(text)) ||
    hasExerciseLikeContent(text) ||
    GRADE_SHORT_ANSWER.test(text)
  ) {
    return { allowed: true };
  }

  if (isFollowUpToAssistant(text, options?.lastAssistantMessage)) {
    return { allowed: true };
  }

  // 已在学习会话中：默认放行，由模型结合上下文做二次把关
  if (options?.inLearningSession !== false) {
    return { allowed: true };
  }

  return { allowed: false, reply: XIAO_YOU_OFF_TOPIC_REPLY };
}

/** 将固定回复包装为 SSE 流（与正常 AI 回复格式一致） */
export function createXiaoYouRefusalStream(reply: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "token", content: reply })}\n\n`
        )
      );
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "done", totalTokens: 0 })}\n\n`
        )
      );
      controller.close();
    },
  });
}
