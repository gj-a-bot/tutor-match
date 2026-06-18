/** 用户在小优对话中请求匹配学长的意图识别 */

const MATCH_INTENT_PATTERNS: RegExp[] = [
  /帮我找(一?位|个|几名|几个)?(合适|适合)?的?(学长|大学生|家教|老师)/,
  /帮(我)?(推荐|匹配|找)(一?位|个|几名|几个)?(合适|适合)?的?(学长|大学生|家教|老师)/,
  /(推荐|匹配|找)(一?位|个|几名|几个)?(合适|适合)?的?(学长|大学生|家教|老师)/,
  /(有没有|有哪些)(合适|适合)?的?(学长|大学生|家教|老师)/,
  /谁比较适合(教|辅导)/,
  /可以(帮我|给我)(推荐|找)(个|一位|几位|几个)?(学长|家教|老师)?/,
  /能(不能|否)(帮我|给我)?(推荐|找)(一|几|些)?(位|个|名)?(合适|适合)?的?(学长|家教|老师)/,
  /给我(推荐|介绍)(一|几|些)?(位|个|名)?(学长|家教|老师|大学生)/,
];

/** 去掉匹配指令用语，保留孩子情况描述 */
export function stripMatchIntentPhrases(text: string): string {
  let t = text.trim();
  for (const p of MATCH_INTENT_PATTERNS) {
    t = t.replace(new RegExp(p.source, "gi"), "");
  }
  return t.replace(/^[，。！？、；：,\s]+|[，。！？、；：,\s]+$/g, "").trim();
}

/** 纯匹配指令：去掉匹配用语后几乎没有实质内容（如仅「帮我找学长」） */
export function isPureMatchIntent(text: string): boolean {
  const t = text.trim();
  if (!detectTutorMatchIntent(t)) return false;
  return stripMatchIntentPhrases(t).length <= 6;
}

export function detectTutorMatchIntent(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return MATCH_INTENT_PATTERNS.some((p) => p.test(t));
}
