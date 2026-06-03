import { XIAO_YOU_NAME } from "@/lib/constants/ai";

/** 偏离话题时的固定回复（不调用大模型） */
export const XIAO_YOU_OFF_TOPIC_REPLY =
  `抱歉，我是${XIAO_YOU_NAME}，只能回答与学习、课程、作业、考试，以及孩子学习成长相关的问题。请换个和学习有关的问题问我吧～`;

/** 对话中的简短承接语，允许通过 */
const CONVERSATION_ACK =
  /^(谢谢|感谢|好的|懂了|明白了|知道了|继续|嗯+|ok|hi|hello|你好|在吗|收到)[!！。.?？~～]*$/i;

/** 明确偏离学习/孩子场景的内容 */
const OFF_TOPIC_PATTERNS: RegExp[] = [
  /政治|选举|政党|意识形态|翻墙|vpn/i,
  /明星|八卦|追剧|综艺|饭圈|偶像/i,
  /恋爱|约会|相亲|彩礼|出轨|离婚(?!.*学)/i,
  /股票|基金|理财|比特币|彩票|赌博|博彩|网贷/i,
  /游戏攻略|怎么开挂|外挂|代练(?!.*学)/i,
  /色情|成人向|约炮/i,
  /写情书|骂老板|辞职信(?!.*学)|怼人/i,
  /医美|整形|减肥食谱(?!.*健康课)/i,
  /旅游攻略|哪里好吃|购物推荐(?!.*地理|.*作文)/i,
  /星座|算命|风水|塔罗/i,
];

/** 学习、学科、孩子相关信号 */
const ON_TOPIC_PATTERNS: RegExp[] = [
  /学习|复习|预习|作业|考试|测验|刷题|题目|解题|讲解|不会做|不懂|不会/i,
  /数学|英语|语文|物理|化学|生物|历史|地理|科学|政治课|思想品德|信息技术/i,
  /孩子|学生|家长|学校|老师|年级|课堂|上课|背书|默写|作文|范文|阅读理解/i,
  /高考|中考|期末|月考|模拟|竞赛|奥数|单词|语法|方程|公式|定理|知识点/i,
  /学习习惯|专注力|拖延|偏科|成绩|提分|薄弱|巩固|举一反三/i,
  /家教|辅导|学长|学姐|课程|优学|会员|投递|简历|需求/i,
  /编程.*(学|题|作业|考)|算法题|代码题/i,
];

function hasExerciseLikeContent(text: string): boolean {
  return (
    /[\d]+[\s]*[+×÷=\-*\/][\s]*[\d]/.test(text) ||
    /[a-z]\s*[+=]/.test(text) ||
    /求解|计算|化简|证明|因式分解|函数|导数|积分|几何/.test(text)
  );
}

export type XiaoYouTopicCheck =
  | { allowed: true }
  | { allowed: false; reply: string };

/**
 * 判断用户输入是否在小优服务范围内。
 * 仅允许：学科学习、作业考试、学习方法、孩子成长、平台学习相关咨询。
 */
export function checkXiaoYouTopic(
  content: string,
  subject?: string | null
): XiaoYouTopicCheck {
  const text = content.trim();
  if (!text) {
    return { allowed: false, reply: "消息不能为空" };
  }

  if (CONVERSATION_ACK.test(text)) {
    return { allowed: true };
  }

  if (subject?.trim() && text.includes(subject.trim())) {
    return { allowed: true };
  }

  if (OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(text))) {
    return { allowed: false, reply: XIAO_YOU_OFF_TOPIC_REPLY };
  }

  if (
    ON_TOPIC_PATTERNS.some((pattern) => pattern.test(text)) ||
    hasExerciseLikeContent(text)
  ) {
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
