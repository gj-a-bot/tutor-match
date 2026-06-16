import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { getSupportAdminId } from "@/lib/chat/support";
import { insertHubMessage, resolveConversationForChat } from "@/lib/chat/support-hub";
import { maybeSendWelcomeKefuCard } from "@/lib/chat/kefu-welcome";
import { containsPrivateContact, getContactViolationMessage } from "@/lib/contact-guard";

/** 服务端发送客服消息（绕过 RLS 更新会话元数据问题） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile) {
      return NextResponse.json({ error: "无法加载账号" }, { status: 400 });
    }

    const body = await request.json();
    const { chatId, content, messageType, metadata } = body as {
      chatId?: string;
      content?: string;
      messageType?: string;
      metadata?: Record<string, unknown>;
    };

    if (!chatId || !content?.trim()) {
      return NextResponse.json({ error: "参数不完整" }, { status: 400 });
    }

    if (containsPrivateContact(content)) {
      return NextResponse.json({ error: getContactViolationMessage() }, { status: 400 });
    }

    const { data: chat } = await supabase
      .from("chats")
      .select("id,parent_id,tutor_id")
      .eq("id", chatId)
      .single();

    if (!chat) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    const isParticipant =
      chat.parent_id === user.id || chat.tutor_id === user.id;
    const isAdmin = profile.role === "admin";

    if (!isParticipant && !isAdmin) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }

    const adminId = await getSupportAdminId(supabase);
    const customerUserId =
      adminId && chat.tutor_id === adminId ? chat.parent_id : chat.tutor_id;

    let customerRole = profile.role;
    if (isAdmin && customerUserId) {
      const customerProfile = await fetchProfileOnce(supabase, customerUserId);
      customerRole = customerProfile?.role ?? "parent";
    }

    const conversationId = await resolveConversationForChat(
      supabase,
      chatId,
      isAdmin ? customerUserId : user.id,
      customerRole
    );

    if (!conversationId) {
      return NextResponse.json({ error: "无法绑定客服会话" }, { status: 400 });
    }

    const db = isAdmin ? createAdminClient() : supabase;

    await insertHubMessage(db, {
      chatId,
      conversationId,
      senderId: user.id,
      content: content.trim(),
      messageType: messageType ?? "text",
      metadata,
      fromUser: !isAdmin,
    });

    if (!isAdmin) {
      await maybeSendWelcomeKefuCard(db, { chatId, conversationId });
    }

    return NextResponse.json({ success: true, conversationId });
  } catch (err) {
    console.error("POST /api/support/messages:", err);
    return NextResponse.json({ error: "发送失败" }, { status: 500 });
  }
}
