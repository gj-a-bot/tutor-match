import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteShell } from "@/components/layout/site-shell";
import { AppProviders } from "@/components/providers/app-providers";
import { LocalhostProtocolFix } from "@/components/dev/localhost-protocol-fix";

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
    <html lang="zh-CN">
      <body className="min-h-screen bg-background font-sans antialiased">
        <LocalhostProtocolFix />
        <AppProviders>
          <SiteShell>{children}</SiteShell>
        </AppProviders>
      </body>
    </html>
  );
}
