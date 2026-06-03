/**
 * 所有 /api 路由通过 Supabase 读取登录态（cookies），
 * 必须在请求时动态执行，不能在 Vercel 构建阶段静态分析。
 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export default function ApiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
