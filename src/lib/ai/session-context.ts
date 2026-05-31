import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_CONTEXT_MESSAGES } from "@/lib/constants/ai";
import type { AiChatMessage, ChatCompletionMessage } from "@/types/ai";
import { buildSystemPrompt, buildSummaryPrompt } from "./prompts";
import { chatCompletion } from "./mimo-client";

/**
 * 构建发送给 LLM 的对话上下文
 * 策略：system prompt + 最近 N 条消息 + 可选的历史摘要
 */
export async function buildChatContext(params: {
  supabase: SupabaseClient;
  sessionId: string;
  subject: string;
  grade?: string | null;
  studentName?: string | null;
  abilityContext?: string | null;
}): Promise<ChatCompletionMessage[]> {
  // 获取该会话的所有消息
  const { data: messages } = await params.supabase
    .from("ai_chat_messages")
    .select("role, content, created_at")
    .eq("session_id", params.sessionId)
    .order("created_at", { ascending: true });

  const allMessages = (messages ?? []) as Pick<
    AiChatMessage,
    "role" | "content"
  >[];

  // 如果消息数不超过限制，直接全部使用
  if (allMessages.length <= MAX_CONTEXT_MESSAGES) {
    return [
      {
        role: "system",
        content: buildSystemPrompt({
          subject: params.subject,
          grade: params.grade,
          studentName: params.studentName,
          abilityContext: params.abilityContext,
        }),
      },
      ...allMessages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
    ];
  }

  // 消息过多，需要截断 + 摘要
  const oldMessages = allMessages.slice(0, -MAX_CONTEXT_MESSAGES);
  const recentMessages = allMessages.slice(-MAX_CONTEXT_MESSAGES);

  // 对旧消息生成摘要（轻量级，限制 token）
  let summary = "";
  try {
    const summaryPrompt = buildSummaryPrompt(oldMessages);
    const result = await chatCompletion({
      messages: [{ role: "user", content: summaryPrompt }],
      maxTokens: 200,
      temperature: 0.3,
    });
    summary = result.content;
  } catch {
    // 摘要生成失败时截断即可，不阻塞对话
    summary = `（之前的对话共 ${oldMessages.length} 轮，已省略）`;
  }

  const systemContent =
    buildSystemPrompt({
      subject: params.subject,
      grade: params.grade,
      studentName: params.studentName,
      abilityContext: params.abilityContext,
    }) + `\n\n## 早期对话摘要\n${summary}`;

  return [
    { role: "system", content: systemContent },
    ...recentMessages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
  ];
}
