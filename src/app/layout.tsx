import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ProviderShell } from "@/components/providers/provider-shell";

/** 全站依赖 Supabase 会话（cookies），禁止构建期静态预渲染 */
export const dynamic = "force-dynamic";

/** GlobalChunkRecovery 在 ProviderShell 内挂载（监听 chunk 错误并自动恢复） */

export const metadata: Metadata = {
  title: "优学家教 - 大学生学习陪伴平台",
  description: "功课答疑、技能分享、习惯陪伴，连接靠谱大学生与有学习需求的用户",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "development" && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{var h=location.hostname;if(location.protocol==='https:'&&(h==='localhost'||h==='127.0.0.1')){location.replace('http://'+location.host+location.pathname+location.search+location.hash);}}catch(e){}})();`,
            }}
          />
        )}
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        <ProviderShell>{children}</ProviderShell>
      </body>
    </html>
  );
}
