/** 联系方式脱敏 - 平台核心功能 */

import { containsPrivateContact } from "@/lib/contact-guard";

const PHONE_REGEX = /1[3-9]\d{9}/g;
const QQ_REGEX = /[1-9]\d{4,10}/g;
const WECHAT_REGEX = /(?:微信|wx|weixin|威信)[:：\s]*([a-zA-Z][\w-]{5,19})/gi;
const WECHAT_ID_REGEX = /\b[a-zA-Z][\w-]{5,19}\b/g;

export function maskPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 11) {
    return `${cleaned.slice(0, 3)}****${cleaned.slice(7)}`;
  }
  if (cleaned.length >= 7) {
    const show = Math.min(3, Math.floor(cleaned.length / 3));
    return `${cleaned.slice(0, show)}${"*".repeat(cleaned.length - show * 2)}${cleaned.slice(-show)}`;
  }
  return "***";
}

export function maskWechat(wechat: string): string {
  if (wechat.length <= 2) return "*".repeat(wechat.length);
  if (wechat.length <= 4) return `${wechat[0]}***`;
  return `${wechat[0]}${"*".repeat(Math.min(wechat.length - 2, 5))}${wechat[wechat.length - 1]}`;
}

export function maskAddress(address: string): string {
  const trimmed = address.trim();
  if (!trimmed) return "未填写";
  if (trimmed.length <= 6) return `${trimmed.slice(0, Math.min(2, trimmed.length))}***`;
  return `${trimmed.slice(0, 6)}***`;
}

export function maskQQ(qq: string): string {
  if (qq.length <= 4) return "****";
  return `${qq.slice(0, 2)}****${qq.slice(-2)}`;
}

export function maskContactField(
  value: string | null | undefined,
  type: "phone" | "wechat" | "qq" | "address",
  unlocked: boolean
): string {
  if (!value) return "未填写";
  if (unlocked) return value;
  switch (type) {
    case "phone":
      return maskPhone(value);
    case "wechat":
      return maskWechat(value);
    case "qq":
      return maskQQ(value);
    case "address":
      return maskAddress(value);
  }
}

/** 对聊天消息内容进行脱敏 */
export function maskMessageContent(text: string): string {
  let result = text;

  result = result.replace(PHONE_REGEX, (match) => maskPhone(match));

  result = result.replace(WECHAT_REGEX, (_, id: string) => `微信:${maskWechat(id)}`);

  result = result.replace(/(?:qq|QQ)[:：\s]*(\d{5,11})/gi, (_, qq: string) =>
    `QQ:${maskQQ(qq)}`
  );

  // 独立微信号模式（避免误伤普通单词，要求长度>=6）
  result = result.replace(/\b([a-zA-Z][\w-]{5,19})\b/g, (match, _p1, offset) => {
    const before = result.slice(Math.max(0, offset - 10), offset).toLowerCase();
    if (before.includes("微信") || before.includes("wx")) {
      return maskWechat(match);
    }
    return match;
  });

  return result;
}

/** 检测消息是否包含联系方式 */
export function containsContactInfo(text: string): boolean {
  return containsPrivateContact(text);
}
