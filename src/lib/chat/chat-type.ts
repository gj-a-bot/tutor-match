import type { ChatType } from "@/types/platform";

export const CHAT_TYPE_LABELS: Record<ChatType, string> = {
  support: "平台客服",
  order: "订单跟进",
  system: "系统通知",
};

export const PLATFORM_CHAT_TYPES: ChatType[] = ["support", "order", "system"];

export function isPlatformChatType(type: string | null | undefined): type is ChatType {
  return type === "support" || type === "order" || type === "system";
}

export function getChatDisplayName(
  chatType: ChatType | null | undefined,
  peerRole?: string | null,
  peerName?: string | null
): string {
  if (chatType && CHAT_TYPE_LABELS[chatType]) {
    if (chatType === "support" || peerRole === "admin") return CHAT_TYPE_LABELS.support;
    return CHAT_TYPE_LABELS[chatType];
  }
  if (peerRole === "admin") return CHAT_TYPE_LABELS.support;
  return peerName || "对话";
}

export function shouldHideContactUnlock(chatType: ChatType | null | undefined): boolean {
  return isPlatformChatType(chatType);
}
