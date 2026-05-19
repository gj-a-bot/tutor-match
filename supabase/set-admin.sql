-- 将指定用户设为管理员（在 Supabase SQL Editor 执行）
-- 将 YOUR_EMAIL@example.com 替换为你的注册邮箱

UPDATE public.profiles
SET role = 'admin'
WHERE email = '413633051@qq.com';
