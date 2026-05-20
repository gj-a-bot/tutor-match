<<<<<<< HEAD
# 优学家教 · Tutor Match

大学生家教兼职匹配平台（Next.js 14 + Supabase），Boss 直聘风格 UI，主题色 `#00BE6E`。

## 功能概览

- 家长发布需求、大学生发布家教简历（需管理员审核）
- 家教/需求搜索、筛选、分页
- 在线聊天（Supabase Realtime）+ 联系方式自动脱敏
- 联系方式解锁申请与管理员审批
- 管理后台：统计、内容审核、解锁审核

## 技术栈

- **前端**: Next.js 14 App Router、React 18、Tailwind CSS
- **后端**: Supabase（Auth、PostgreSQL、Realtime、RLS）
- **部署**: Vercel + Supabase Cloud

## 本地开发

### 1. 克隆与安装

```bash
git clone <your-repo-url> tutor-match
cd tutor-match
npm install
```
<<<<<<< HEAD

=======
#我是林鸿铟
#我是吴有位
>>>>>>> 296289ada39d603d5254345fc2160554d3bd67a1
### 2. 配置 Supabase

1. 在 [Supabase](https://supabase.com) 创建项目
2. 在 SQL Editor 执行 `supabase/schema.sql`（可选：`supabase/seed.sql`）
3. 在 Authentication → Providers 启用 Email
4. 复制项目 URL 与 anon key、service role key

### 3. 环境变量

复制 `.env.example` 为 `.env.local`：

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. 启动

```bash
npm run dev
```

访问 http://localhost:3000

### 5. 修复注册报错（如遇 Database error saving new user）

在 Supabase **SQL Editor** 执行：

```bash
supabase/fix-signup.sql
```

然后重新注册。常见原因是 `handle_new_user` 触发器未设置 `search_path` 或缺少 `profiles` 的 INSERT 策略。

### 6. 创建管理员

在 Supabase SQL Editor 将某用户设为管理员：

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@email.com';
```

## 部署到 Vercel

1. 将仓库推送到 GitHub
2. 在 [Vercel](https://vercel.com) 导入项目
3. 在 Project Settings → Environment Variables 配置与 `.env.local` 相同变量
4. `NEXT_PUBLIC_APP_URL` 设为生产域名（如 `https://your-app.vercel.app`）
5. 部署完成后，在 Supabase → Authentication → URL Configuration 添加：
   - Site URL: 生产域名
   - Redirect URLs: `https://your-app.vercel.app/**`

## Supabase Realtime

确保 `messages`、`chats` 表已加入 Realtime publication（`schema.sql` 已包含）。

## 项目结构

```
src/
  app/              # 页面与 API 路由
  components/       # UI 与业务组件
  hooks/            # useUser 等
  lib/              # Supabase、脱敏、常量
  types/            # 数据库类型
supabase/
  schema.sql        # 数据库结构
```

## 核心安全说明

- 聊天消息入库时同时保存 `content` 与 `content_masked`
- 展示对方消息时使用 `content_masked`（见 `src/lib/contact-mask.ts`）
- 联系方式解锁需管理员在后台审批

## 许可证

仅供学习交流使用。
=======
# tutor-match
优学平台（家教）
>>>>>>> 1f5ab2199d7e8c1bfb9ced46eec127ffe2a918b7
