-- 示例数据（需先创建测试用户后替换 UUID）
-- 将 YOUR_ADMIN_USER_ID 替换为实际管理员用户 ID

-- 示例平台收入
INSERT INTO public.platform_revenue (amount, source, description) VALUES
  (99.00, 'unlock_fee', '联系方式解锁服务费'),
  (199.00, 'premium', '家教简历置顶'),
  (49.00, 'unlock_fee', '联系方式解锁服务费');

-- 热门科目与城市可通过应用层统计，以下为演示家教数据需登录后创建
