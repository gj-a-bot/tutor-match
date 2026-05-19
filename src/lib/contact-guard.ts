/**
 * 平台风控：联系方式检测（含简单绕过）
 * 用于聊天、简历、投递说明
 */

const PHONE_REGEX = /1[3-9]\d[\s\-_.]*\d{4}[\s\-_.]*\d{4}/g;
const PHONE_PINYIN = /(?:shouji|dianhua|lianxi|wx|weixin|威信|v信)/gi;
const QQ_REGEX = /(?:qq|扣扣)[:：\s]*[\d\s]{5,12}/gi;
const WECHAT_REGEX = /(?:微信|wx|weixin|威信|v信)[:：\s]*([a-zA-Z][\w\-]{4,19})/gi;
const DIGIT_SPACED = /(?:\d[\s\-_.]){7,}\d/g;

/** 检测是否含联系方式或疑似绕过 */
export function containsPrivateContact(text: string): boolean {
  const normalized = text.toLowerCase().replace(/\s+/g, "");
  if (PHONE_REGEX.test(text)) return true;
  if (DIGIT_SPACED.test(text)) return true;
  if (PHONE_PINYIN.test(text)) return true;
  if (QQ_REGEX.test(text)) return true;
  if (WECHAT_REGEX.test(text)) return true;
  if (/加我|私聊|线下联系|绕过平台/.test(normalized)) return true;
  return false;
}

export function getContactViolationMessage() {
  return "检测到疑似私下联系方式。平台禁止绕开客服直接沟通，违规将警告或限制账号。";
}
