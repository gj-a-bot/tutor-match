/**
 * 删除指定家长昵称下的测试/错误客服撮合会话
 * 用法: node --env-file=.env.local scripts/delete-stale-support-conversations.mjs
 */
import { createClient } from "@supabase/supabase-js";

const DISPLAY_NAMES = ["1962", "lin"];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const db = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: profiles, error: pErr } = await db
    .from("profiles")
    .select("id,display_name,email")
    .in("display_name", DISPLAY_NAMES);

  if (pErr) {
    console.error("查询 profiles 失败:", pErr.message);
    process.exit(1);
  }

  if (!profiles?.length) {
    console.log("未找到 display_name 为", DISPLAY_NAMES.join("/"), "的用户");
    process.exit(0);
  }

  console.log(
    "找到用户:",
    profiles.map((p) => `${p.display_name} (${p.id})`).join(", ")
  );

  const userIds = profiles.map((p) => p.id);
  const { data: convs, error: cErr } = await db
    .from("support_conversations")
    .select("id,chat_id,user_id,status,payment_status,created_at")
    .in("user_id", userIds);

  if (cErr) {
    console.error("查询 support_conversations 失败:", cErr.message);
    process.exit(1);
  }

  if (!convs?.length) {
    console.log("这些用户没有客服会话记录");
    process.exit(0);
  }

  console.log(`将删除 ${convs.length} 条 support_conversations:`);
  for (const c of convs) {
    console.log(`  - ${c.id} chat=${c.chat_id ?? "无"} status=${c.status}`);
  }

  const chatIds = [...new Set(convs.map((c) => c.chat_id).filter(Boolean))];
  const convIds = convs.map((c) => c.id);

  if (chatIds.length) {
    const { error: msgErr } = await db.from("messages").delete().in("chat_id", chatIds);
    if (msgErr) console.warn("删除 messages:", msgErr.message);
    else console.log(`已删除 chat 下消息 (${chatIds.length} 个会话)`);

    const { error: chatErr } = await db.from("chats").delete().in("id", chatIds);
    if (chatErr) console.warn("删除 chats:", chatErr.message);
    else console.log(`已删除 chats: ${chatIds.join(", ")}`);
  }

  const { error: delErr } = await db
    .from("support_conversations")
    .delete()
    .in("id", convIds);

  if (delErr) {
    console.error("删除 support_conversations 失败:", delErr.message);
    process.exit(1);
  }

  console.log("完成。已删除 support_conversations:", convIds.join(", "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
