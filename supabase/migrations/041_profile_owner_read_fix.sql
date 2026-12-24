-- 041 收紧家长资料可读面
-- 覆盖问题 #4：profiles_select_request_owner 让任何登录用户都能读取
-- 「拥有已过审需求」的家长整行资料（含 phone / wechat / qq / email）。
--
-- 本地 PostgreSQL 17 + 真实 RLS 策略验证：收紧前陌生大学生按 id 直查即得
--   phone=13800001111 wechat=parent_wx qq=111222333
--
-- 全仓核查结论：该策略没有任何消费方。
--   - 所有页面/组件里的 .from("profiles") 均为 .eq("id", user.id) 读自己，
--     由 profiles_select_own 覆盖；
--   - 需求列表 src/lib/browse/fetch-requests-browse.ts 完全不读 profiles；
--     联系方式统一走 src/app/api/chats/[id]/contact/route.ts，
--     该接口用 service_role 读取，且未通过解锁审批时只返回 maskPhone 结果；
--   - admin 侧（含 admin/unlock 的 .in("id", ...)）用 service_role，绕过 RLS。
-- 因此这里直接 DROP，不需要配套页面改动。

DROP POLICY IF EXISTS "profiles_select_request_owner" ON public.profiles;

-- ============================================================================
-- 遗留同类问题（本次未处理，需要改聊天相关页面，故单独确认）
-- profiles_select_chat_peer 同样是「整行可读」：只要 parent_id/tutor_id 与本
-- 用户构成会话，即可读到对方 phone / wechat / qq，并不需要解锁审批通过。
-- 实测可复现（会话对端按 id 直查即得完整手机号）。
-- 收紧方式：保留该行可见性但改为只暴露展示字段 —— 建议新建窄视图
--   peer_profiles(id, display_name, avatar_url, role, city)
-- 并把 src/components/messages、src/components/chat 里对 profiles 的
-- 对端查询改指向该视图；联系方式仍统一由 contact 接口按审批结果下发。
-- ============================================================================
