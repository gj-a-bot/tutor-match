import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupportAdminId } from "@/lib/chat/support";
import {
  getOrCreateSupportSession,
  getSupportMessagesPath,
  insertHubMessage,
} from "@/lib/chat/support-hub";
import { KEFU_WECHAT_CARD_URL } from "@/lib/constants/support-assets";
import { hasKefuWechatCardInChat } from "@/lib/chat/kefu-welcome";
import { isVipParent } from "@/lib/platform/membership";
import { invalidateProfileCache } from "@/lib/profile/fetch-profile";
import type { SupportIntent } from "@/types/platform";
import { safeQuery } from "@/lib/supabase/safe-query";

export const VIP_MEMBERSHIP_PRICE = 199;
export const VIP_MEMBERSHIP_INTENT: SupportIntent = "membership_upgrade";
export const VIP_MEMBERSHIP_SUMMARY = `VIP会员开通 · ¥${VIP_MEMBERSHIP_PRICE}/年`;

const MEMBERSHIP_CS_TEXT = [
  "【VIP 会员开通】",
  `会员费用：¥${VIP_MEMBERSHIP_PRICE}/年`,
  "请长按识别下方企业微信名片，添加平台客服完成付款。",
  "付款后请点击下方「我已付款」，等待客服核实到账。",
  "核实通过后，系统将自动为您升级为 VIP 会员。",
].join("\n");

export function isMembershipUpgradeConversation(conv: {
  intent?: string | null;
  summary?: string | null;
}): boolean {
  return (
    conv.intent === VIP_MEMBERSHIP_INTENT ||
    (conv.summary?.startsWith("VIP会员开通") ?? false)
  );
}

/** 家长发起 VIP 开通：进入客服并自动发送收款指引 */
export async function startMembershipUpgradeFlow(
  supabase: SupabaseClient,
  parentId: string
): Promise<{ ok: boolean; error?: string; redirect?: string }> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id,role,parent_membership,vip_expires_at,is_banned,ban_until")
    .eq("id", parentId)
    .single();

  if (!profile || profile.role !== "parent") {
    return { ok: false, error: "仅学习需求方可开通会员" };
  }
  if (isVipParent(profile)) {
    return { ok: false, error: "您已是 VIP 会员" };
  }

  const sessionResult = await getOrCreateSupportSession(supabase, {
    userId: parentId,
    userRole: "parent",
    intent: VIP_MEMBERSHIP_INTENT,
    summary: VIP_MEMBERSHIP_SUMMARY,
    userMessage: "我想开通 VIP 会员",
  });

  if (!sessionResult.session) {
    return { ok: false, error: sessionResult.error ?? "接入客服失败" };
  }

  const { conversationId, chatId } = sessionResult.session;

  const { data: conv } = await supabase
    .from("support_conversations")
    .select("id,payment_status,intent")
    .eq("id", conversationId)
    .single();

  const alreadyInFlow =
    isMembershipUpgradeConversation(conv ?? {}) &&
    conv?.payment_status &&
    conv.payment_status !== "none" &&
    conv.payment_status !== "payment_confirmed";

  await supabase
    .from("support_conversations")
    .update({
      intent: VIP_MEMBERSHIP_INTENT,
      summary: VIP_MEMBERSHIP_SUMMARY,
      match_amount: VIP_MEMBERSHIP_PRICE,
      payment_status: "awaiting_payment",
      status: "assigned",
      cs_status: "pending",
      updated_at: new Date().toISOString(),
    })
    .eq("id", conversationId);

  const adminId = await getSupportAdminId(supabase);
  if (adminId && !alreadyInFlow) {
    await insertHubMessage(supabase, {
      chatId,
      conversationId,
      senderId: adminId,
      content: MEMBERSHIP_CS_TEXT,
      messageType: "system",
      metadata: { type: "membership_upgrade_guide" },
      fromUser: false,
    });

    const hasCard = await hasKefuWechatCardInChat(supabase, chatId);
    if (!hasCard) {
      await insertHubMessage(supabase, {
        chatId,
        conversationId,
        senderId: adminId,
        content: "【企业微信客服名片】请添加客服微信",
        messageType: "image",
        metadata: {
          type: "kefu_wechat_card",
          imageUrl: KEFU_WECHAT_CARD_URL,
          alt: "优学平台企业微信客服",
        },
        fromUser: false,
      });
    }

    const { count } = await supabase
      .from("admin_assignments")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId)
      .eq("status", "pending");

    if (!count) {
      await supabase.from("admin_assignments").insert({
        conversation_id: conversationId,
        admin_id: adminId,
        parent_id: parentId,
        status: "pending",
        notes: VIP_MEMBERSHIP_SUMMARY,
      });
    }
  }

  return { ok: true, redirect: getSupportMessagesPath(chatId) };
}

/** 管理员确认会员费到账并升级 VIP */
export async function confirmMembershipPayment(
  supabase: SupabaseClient,
  conversationId: string,
  adminId: string,
  opts?: { adminNote?: string }
) {
  return safeQuery(
    "confirmMembershipPayment",
    async () => {
      const { data: conv, error: convError } = await supabase
        .from("support_conversations")
        .select("id,user_id,chat_id,intent,summary,payment_status")
        .eq("id", conversationId)
        .single();

      if (convError || !conv) {
        return { ok: false, error: convError?.message ?? "会话不存在" };
      }

      if (!isMembershipUpgradeConversation(conv)) {
        return { ok: false, error: "非会员开通会话" };
      }

      if (
        conv.payment_status !== "payment_submitted" &&
        conv.payment_status !== "awaiting_payment"
      ) {
        return { ok: false, error: "请等待家长付款或提交后再确认到账" };
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("id,role,parent_membership,vip_expires_at")
        .eq("id", conv.user_id)
        .single();

      if (!profile || profile.role !== "parent") {
        return { ok: false, error: "用户不是家长账号" };
      }

      const expires = new Date();
      expires.setFullYear(expires.getFullYear() + 1);

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          parent_membership: "vip",
          vip_expires_at: expires.toISOString(),
        })
        .eq("id", conv.user_id);

      if (profileError) {
        return { ok: false, error: profileError.message };
      }

      invalidateProfileCache(conv.user_id);

      const now = new Date().toISOString();
      await supabase
        .from("support_conversations")
        .update({
          payment_status: "payment_confirmed",
          payment_confirmed_at: now,
          payment_confirmed_by: adminId,
          status: "resolved",
          cs_status: "completed",
          updated_at: now,
        })
        .eq("id", conversationId);

      await supabase
        .from("admin_assignments")
        .update({ status: "completed", updated_at: now })
        .eq("conversation_id", conversationId);

      if (conv.chat_id) {
        const notice = [
          "【VIP 已开通】",
          "您的会员费已确认到账，账号已升级为 VIP 会员。",
          `有效期至：${expires.toLocaleDateString("zh-CN")}`,
          "感谢支持，祝您学习互助愉快！",
        ].join("\n");

        await supabase.from("messages").insert({
          chat_id: conv.chat_id,
          sender_id: adminId,
          content: notice,
          content_masked: notice,
          message_type: "system",
          metadata: {
            type: "membership_activated",
            adminNote: opts?.adminNote ?? null,
          },
        });

        await supabase
          .from("chats")
          .update({
            last_message: "【VIP 已开通】",
            last_message_at: now,
          })
          .eq("id", conv.chat_id);
      }

      return { ok: true, expiresAt: expires.toISOString(), error: undefined };
    },
    { ok: false, error: "确认会员到账失败" }
  );
}
