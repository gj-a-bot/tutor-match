/**
 * 删除「家长=大学生」的异常撮合会话与订单
 * 用法: node --env-file=.env.local scripts/delete-invalid-match-records.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const db = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function deleteConversations(convs) {
  if (!convs.length) return;
  const chatIds = [...new Set(convs.map((c) => c.chat_id).filter(Boolean))];
  const convIds = convs.map((c) => c.id);

  if (chatIds.length) {
    await db.from("messages").delete().in("chat_id", chatIds);
    await db.from("chat_participants").delete().in("chat_id", chatIds);
    await db.from("chats").delete().in("id", chatIds);
  }

  await db.from("admin_assignments").delete().in("conversation_id", convIds);
  await db.from("support_conversations").delete().in("id", convIds);
  console.log("已删除客服会话:", convIds.join(", "));
}

async function main() {
  const { data: convs, error: cErr } = await db
    .from("support_conversations")
    .select("id,chat_id,user_id,related_tutor_id,matched_tutor_id,order_id,payment_status");

  if (cErr) {
    console.error(cErr.message);
    process.exit(1);
  }

  const badConvs = (convs ?? []).filter((c) => {
    const tutorId = c.matched_tutor_id ?? c.related_tutor_id;
    return tutorId && tutorId === c.user_id && !c.order_id;
  });

  const { data: orders, error: oErr } = await db
    .from("orders")
    .select("id,parent_id,tutor_id,status");

  if (oErr) {
    console.error(oErr.message);
    process.exit(1);
  }

  const badOrders = (orders ?? []).filter((o) => o.parent_id === o.tutor_id);

  console.log(`异常客服会话 ${badConvs.length} 条，异常订单 ${badOrders.length} 条`);

  if (badConvs.length) {
    await deleteConversations(badConvs);
  }

  if (badOrders.length) {
    const orderIds = badOrders.map((o) => o.id);
    await db.from("admin_assignments").update({ order_id: null }).in("order_id", orderIds);
    await db
      .from("support_conversations")
      .update({ order_id: null })
      .in("order_id", orderIds);
    const { error: delOrderErr } = await db.from("orders").delete().in("id", orderIds);
    if (delOrderErr) console.error("删除订单失败:", delOrderErr.message);
    else console.log("已删除异常订单:", orderIds.join(", "));
  }

  if (!badConvs.length && !badOrders.length) {
    console.log("未发现需清理的记录");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
