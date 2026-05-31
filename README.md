优学家教  Tutor Match

大学生家教兼职匹配平台（Next.js 14 + Supabase

功能概览

1. 家长发布需求、大学生发布家教简历（需管理员审核）
2 家教/需求搜索、筛选、分页
3 在线聊天（只能和客服聊天）
4 管理后台：统计、内容审核、解锁审核

技术栈

前端: Next.js 14、React 18、Tailwind CSS
后端: Supabase
部署: Vercel + Supabase Cloud

本地开发

1. 克隆与安装
git clone ...
cd tutor-match
npm install

2. 配置 Supabase

1 在 [Supabase](https://supabase.com) 创建项目
2 在 SQL Editor 依次执行 `supabase/schema.sql`，再按编号执行 `supabase/migrations/` 下全部迁移（`supabase/seed.sql`）
3 在 Authentication → Providers 启用 Email（本质还是电话号码）
4 复制项目 URL 与 anon key、service role key

3. 环境变量

复制 `.env.local`

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

4. 启动
bash
npm run dev

访问 http://localhost:3000

5. 创建管理员

在 Supabase SQL Editor 将我设为管理员：

sql
UPDATE public.profiles SET role = 'admin' WHERE email = 


部署到 Vercel

1. 将仓库推送到 GitHub
2. 在 [Vercel](https://vercel.com) 导入项目
3. 在 Project Settings → Environment Variables 配置与 `.env.local` 相同变量
4. `NEXT_PUBLIC_APP_URL` 设为生产域名（如 `https://your-app.vercel.app`）
5. 部署完成后，在 Supabase → Authentication → URL Configuration 添加：
   - Site URL: 生产域名
   - Redirect URLs: `https://your-app.vercel.app/`

Supabase Realtime

确保 `messages`、`chats` 表已加入 Realtime publication（`schema.sql` 已包含）。

项目结构

src/
  app/               页面与 API 路由
  components/        UI 与业务组件
  hooks/             useUser 等
  lib/               Supabase、脱敏、常量
  types/             数据库类型
supabase/
  schema.sql         基础表结构
  migrations/        增量迁移（002 起按编号执行）
  seed.sql           可选示例数据


核心安全说明

- 聊天消息入库时同时保存 `content` 与 `content_masked`
- 展示对方消息时使用 `content_masked`（见 `src/lib/contact-mask.ts`）
- 联系方式解锁需管理员在后台审批

仅供交流使用，暂不接入付款系统

