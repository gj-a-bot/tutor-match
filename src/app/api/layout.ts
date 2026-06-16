/**
 * 注意：Route Handler（route.ts）不会继承此 layout 的配置，
 * 各 API route 需单独 export const dynamic = "force-dynamic"。
 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export default function ApiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
