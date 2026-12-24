-- 043 匿名浏览面：关掉 tutor_profiles 裸读，改走只含展示字段的视图
--
-- 现状（实测确认，非推测）：
--   supabase/schema.sql:300 与 020_tutor_admin_withdraw.sql:14 的
--   tutor_select_approved 均为 FOR SELECT 且**没有 TO 子句** ⇒ 等价 TO PUBLIC，
--   因此 anon 角色（未登录，仅需 anon key）可直接 SELECT approved 行的**全部列**，
--   包括 002:61 student_id_url、023:6 student_id_number、schema.sql:48 certificate_urls，
--   以及 is_suspended / admin_withdrawn_at 等运营字段。
--   RLS 只做行级过滤，没有列级裁剪；仓内也无任何列级 GRANT（唯一 GRANT 见 schema.sql:244-245）。
--   证件图片字节仍由 013/014 的 storage 策略挡着，但**路径串与学号本身是明文可读的**。
--
-- 本迁移：
--   1) 给 tutor_select_approved 补 TO authenticated —— 关掉匿名对基表的直读；
--      已登录用户与管理员行为完全不变（原 USING 条件保留）。
--   2) 建 tutor_public_profiles 视图：只暴露列表/详情卡片需要的展示字段，
--      并在视图内固化「已审核 + 未被下架」条件，anon 与 authenticated 都可读。
--   3) 页面侧同步把匿名首页与找老师列表的查询源切到该视图（见同批代码改动）。

-- ========== 1) 基表：限定为已登录 ==========
DROP POLICY IF EXISTS "tutor_select_approved" ON public.tutor_profiles;
CREATE POLICY "tutor_select_approved" ON public.tutor_profiles FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (status = 'approved' AND admin_withdrawn_at IS NULL)
  );

-- ========== 2) 匿名可浏览的窄视图 ==========
CREATE OR REPLACE VIEW public.tutor_public_profiles
WITH (security_invoker = false)
AS
SELECT
  id,
  user_id,
  name,
  school,
  major,
  subjects,
  hourly_rate,
  regions,
  teaching_mode,
  tags,
  avatar_url,
  status,
  view_count,
  created_at,
  current_status,
  active_order_count,
  completed_order_count,
  max_concurrent_orders,
  response_speed_label,
  school_verified,
  completion_rate,
  avg_rating,
  bio,
  experience,
  is_suspended
FROM public.tutor_profiles
WHERE status = 'approved'
  AND admin_withdrawn_at IS NULL;

COMMENT ON VIEW public.tutor_public_profiles IS
  '对外展示用的大学生资料窄视图：仅审核通过且未下架的记录，不含学号、学生证路径、证书路径与运营字段';

GRANT SELECT ON public.tutor_public_profiles TO anon, authenticated;
