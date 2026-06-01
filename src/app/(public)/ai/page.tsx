"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Brain, Target, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiSessions } from "@/hooks/use-ai-sessions";
import { AiSessionList } from "@/components/ai/ai-session-list";
import { AiNewSessionDialog } from "@/components/ai/ai-new-session-dialog";
import { useUser } from "@/hooks/use-user";
import {
  XIAO_YOU_NAME,
  XIAO_YOU_SCOPE_HINT,
  XIAO_YOU_TITLE,
} from "@/lib/constants/ai";

export default function AiPartnerPage() {
  const router = useRouter();
  const { profile } = useUser();
  const { sessions, loading, createSession, deleteSession } = useAiSessions();
  const [showNew, setShowNew] = useState(false);

  const handleCreate = async (subject: string, grade?: string) => {
    const session = await createSession({ subject, grade });
    if (session) {
      setShowNew(false);
      router.push(`/ai/chat/${session.id}`);
    }
  };

  const features = [
    {
      icon: Sparkles,
      title: `${XIAO_YOU_NAME}答疑`,
      desc: "随时提问，苏格拉底式引导",
      color: "text-[#00BE6E]",
      bg: "bg-[#00BE6E]/10",
    },
    {
      icon: Brain,
      title: "能力画像",
      desc: "自动分析薄弱知识点",
      color: "text-[#7C3AED]",
      bg: "bg-[#7C3AED]/10",
    },
    {
      icon: Target,
      title: "智能匹配",
      desc: "推荐最适合的学长",
      color: "text-[#F9A825]",
      bg: "bg-[#F9A825]/10",
    },
    {
      icon: BarChart3,
      title: "学习跟踪",
      desc: "VIP 家长查看进展报告",
      color: "text-[#3B82F6]",
      bg: "bg-[#3B82F6]/10",
    },
  ];

  return (
    <div className="page-container pb-24">
      {/* 头部 */}
      <div className="px-4 pt-4 pb-3">
        <h1 className="text-xl font-bold text-gray-900">{XIAO_YOU_TITLE}</h1>
        <p className="mt-1 text-sm text-gray-500">
          你好{profile?.display_name ? `，${profile.display_name}` : ""}！选择学科，{XIAO_YOU_NAME}来帮你
        </p>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          {XIAO_YOU_SCOPE_HINT}
        </p>
      </div>

      {/* 功能卡片 */}
      <div className="mx-4 mb-4 grid grid-cols-2 gap-2.5">
        {features.map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-gray-100 bg-white p-3.5"
          >
            <div className={`mb-2 inline-flex rounded-lg p-2 ${f.bg}`}>
              <f.icon className={`h-4 w-4 ${f.color}`} />
            </div>
            <p className="text-sm font-medium text-gray-800">{f.title}</p>
            <p className="mt-0.5 text-xs text-gray-400">{f.desc}</p>
          </div>
        ))}
      </div>

      {/* 开始按钮 */}
      <div className="px-4 mb-5">
        <Button
          className="w-full bg-[#00BE6E] hover:bg-[#00A35C] h-12 text-base font-semibold rounded-xl"
          onClick={() => setShowNew(true)}
        >
          <Sparkles className="mr-2 h-5 w-5" />
          向{XIAO_YOU_NAME}提问
        </Button>
      </div>

      {/* 历史会话 */}
      <div className="px-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">历史对话</h2>
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl bg-gray-100"
              />
            ))}
          </div>
        ) : (
          <AiSessionList
            sessions={sessions}
            onOpen={(id) => router.push(`/ai/chat/${id}`)}
            onDelete={deleteSession}
          />
        )}
      </div>

      {/* 新建对话弹窗 */}
      {showNew && (
        <AiNewSessionDialog
          onConfirm={handleCreate}
          onCancel={() => setShowNew(false)}
        />
      )}
    </div>
  );
}
