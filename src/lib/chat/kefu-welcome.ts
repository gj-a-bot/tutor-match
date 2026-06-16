import type { SupabaseClient } from "@supabase/supabase-js";
import { KEFU_WECHAT_CARD_URL } from "@/lib/constants/support-assets";
import { getSupportAdminId } from "@/lib/chat/support";
import { insertHubMessage } from "@/lib/chat/support-hub";
import { tryCreateAdminClient } from "@/lib/supabase/admin";

const WELCOME_TEXT =
  "您好！请长按识别下方二维码添加平台客服微信，方便后续沟通与服务。";

/** 该会话是否已发送过客服微信名片（含收款/VIP 等场景，全局只发一次） */
export async function hasKefuWechatCardInChat(
  supabase: SupabaseClient,
  chatId: string
): Promise<boolean> {
  const { count, error } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("chat_id", chatId)
    .eq("message_type", "image")
    .contains("metadata", { type: "kefu_wechat_card" });

  if (error) {
    console.warn("hasKefuWechatCardInChat:", error.message);
    return false;
  }
  return (count ?? 0) > 0;
}

/** 用户首次联系客服时自动推送 kefu.png（同一会话内不重复） */
export async function maybeSendWelcomeKefuCard(
  supabase: SupabaseClient,
  opts: { chatId: string; conversationId: string }
): Promise<void> {
  try {
    const alreadySent = await hasKefuWechatCardInChat(supabase, opts.chatId);
    if (alreadySent) return;

    const adminId = await getSupportAdminId(supabase);
    if (!adminId) return;

    const db = tryCreateAdminClient() ?? supabase;

    await insertHubMessage(db, {
      chatId: opts.chatId,
      conversationId: opts.conversationId,
      senderId: adminId,
      content: WELCOME_TEXT,
      messageType: "system",
      metadata: { type: "kefu_welcome_guide" },
      fromUser: false,
    });

    await insertHubMessage(db, {
      chatId: opts.chatId,
      conversationId: opts.conversationId,
      senderId: adminId,
      content: "【企业微信客服名片】请添加客服微信",
      messageType: "image",
      metadata: {
        type: "kefu_wechat_card",
        imageUrl: KEFU_WECHAT_CARD_URL,
        alt: "优学平台企业微信客服",
        welcome: true,
      },
      fromUser: false,
    });
  } catch (err) {
    console.warn("maybeSendWelcomeKefuCard:", err);
  }
}
