/**
 * 诊断指定邮箱的登录状态（Auth + profiles）
 * node --env-file=.env.local scripts/diagnose-auth-user.mjs <email>
 */
import { createClient } from "@supabase/supabase-js";

const email = (process.argv[2] || "1323795009@qq.com").trim().toLowerCase();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("缺少 Supabase 环境变量");
  process.exit(1);
}

const db = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log("诊断邮箱:", email);

  const { data: listData, error: listErr } = await db.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (listErr) {
    console.error("listUsers 失败:", listErr.message);
    process.exit(1);
  }

  const authUser = listData.users.find(
    (u) => u.email?.toLowerCase() === email
  );

  if (!authUser) {
    console.log("\n结论: Auth 中不存在该邮箱用户 → 需注册或邮箱填错");
    const { data: profByEmail } = await db
      .from("profiles")
      .select("id,email,role,display_name,is_banned,created_at")
      .eq("email", email)
      .maybeSingle();
    if (profByEmail) {
      console.log("但 profiles 表有孤立记录:", profByEmail);
    }
    process.exit(0);
  }

  console.log("\n--- Auth 用户 ---");
  console.log("id:", authUser.id);
  console.log("email:", authUser.email);
  console.log("email_confirmed_at:", authUser.email_confirmed_at ?? "(未确认)");
  console.log("created_at:", authUser.created_at);
  console.log("last_sign_in_at:", authUser.last_sign_in_at ?? "(从未登录)");
  console.log("banned_until:", authUser.banned_until ?? "(无)");
  console.log("is_anonymous:", authUser.is_anonymous);
  console.log("providers:", authUser.app_metadata?.provider ?? authUser.app_metadata);
  console.log("user_metadata:", authUser.user_metadata);

  const { data: profile, error: pErr } = await db
    .from("profiles")
    .select(
      "id,email,role,display_name,is_banned,ban_until,parent_membership,created_at,updated_at"
    )
    .eq("id", authUser.id)
    .maybeSingle();

  if (pErr) console.warn("profiles 查询:", pErr.message);
  else if (!profile) console.log("\n--- profiles: 无记录（登录后 ensureProfile 会补）---");
  else {
    console.log("\n--- profiles ---");
    console.log(JSON.stringify(profile, null, 2));
  }

  console.log("\n--- 可能原因 ---");
  if (!authUser.email_confirmed_at) {
    console.log("• 邮箱未验证：需点击注册确认邮件，或重新发送验证邮件");
  }
  if (authUser.banned_until && new Date(authUser.banned_until) > new Date()) {
    console.log("• Auth 账号被封禁至:", authUser.banned_until);
  }
  if (profile?.is_banned) {
    console.log("• profiles.is_banned = true");
  }
  if (profile?.ban_until && new Date(profile.ban_until) > new Date()) {
    console.log("• profiles.ban_until:", profile.ban_until);
  }
  if (authUser.email_confirmed_at && !profile?.is_banned) {
    console.log("• Auth 状态正常；若仍无法登录，多为密码错误或 Cookie/会话同步问题");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
