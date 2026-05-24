import Link from "next/link";
import { SupportLink } from "@/components/layout/support-link";
import { cn } from "@/lib/utils";

export function Footer({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t bg-white py-12", className)}>
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <h3 className="mb-4 text-lg font-bold">
              优学<span className="text-[#00BE6E]">家教</span>
            </h3>
            <p className="text-sm text-gray-500">
              大学生学习陪伴平台，功课答疑、技能分享、习惯培养，一站对接靠谱学长学姐。
            </p>
            <p className="text-sm font-semibold text-[#00BE6E]">
            💡 优学承诺：只要找家教，每位家长均可免费试听一节课。
            </p>
          </div>
          <div>
            <h4 className="mb-3 font-semibold">平台服务</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link href="/tutors" className="hover:text-[#00BE6E]">找学长学姐</Link></li>
              <li><Link href="/requests" className="hover:text-[#00BE6E]">找需求</Link></li>
              <li><Link href="/messages" className="hover:text-[#00BE6E]">在线沟通</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-semibold">帮助中心</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link href="#" className="hover:text-[#00BE6E]">使用指南</Link></li>
              <li><Link href="/policies/safety-notice" className="hover:text-[#00BE6E]">安全须知</Link></li>
              <li><SupportLink className="hover:text-[#00BE6E]" /></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-semibold">关于我们</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link href="#" className="hover:text-[#00BE6E]">平台介绍</Link></li>
              <li><Link href="/policies/privacy-policy" className="hover:text-[#00BE6E]">用户隐私协议</Link></li>
              <li><Link href="/policies/user-agreement" className="hover:text-[#00BE6E]">用户协议</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t pt-8 text-center text-sm text-gray-400">
          © {new Date().getFullYear()} 优学家教平台 · 仅供学习交流使用
        </div>
      </div>
    </footer>
  );
}
