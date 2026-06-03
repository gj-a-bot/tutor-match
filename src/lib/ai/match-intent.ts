/** 用户在小优对话中请求匹配学长的意图识别 */

const MATCH_INTENT_PATTERNS: RegExp[] = [
  /帮我找(一?位|个|几名|几个)?学长/,
  /帮(我)?(推荐|匹配|找)(一?位|个|几名|几个)?(合适|适合)?的?(学长|大学生|家教)/,
  /(推荐|匹配|找)(一?位|个|几名|几个)?学长/,
  /有没有(合适|适合)的学长/,
  /谁比较适合(教|辅导)/,
  /可以(帮我|给我)找(个|一位)?(学长|家教)/,
];

/** 纯匹配指令（无孩子描述） */
export function isPureMatchIntent(text: string): boolean {
  const t = text.trim();
  return detectTutorMatchIntent(t) && t.length <= 30;
}

export function detectTutorMatchIntent(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return MATCH_INTENT_PATTERNS.some((p) => p.test(t));
}
