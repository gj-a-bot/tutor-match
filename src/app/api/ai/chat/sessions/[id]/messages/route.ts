import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { streamChatCompletion } from "@/lib/ai/mimo-client";
import { buildChatContext } from "@/lib/ai/session-context";
import { stripAssessmentTag, extractAndSaveAbility } from "@/lib/ai/ability-extractor";
import { checkXiaoYouTopic, createXiaoYouRefusalStream } from "@/lib/ai/topic-guard";
import { checkDailyQuota, trackTokenUsage } from "@/lib/ai/cost-control";
import { rateLimitOrResponse } from "@/lib/security/rate-limit";
import { ABILITY_EXTRACT_INTERVAL } from "@/lib/constants/ai";
import {
  isMimoApiKeyConfigured,
  mapAiServiceError,
} from "@/lib/ai/ai-service-errors";
import {
  AI_VIP_REQUIRED_CODE,
  AI_VIP_REQUIRED_MESSAGE,
  canUseAiPartner,
} from "@/lib/ai/access";
import {
  createChatMatchStream,
  runChatTutorMatch,
} from "@/lib/ai/chat-match";
import type { TutorMatchMessageMetadata } from "@/types/ai";

/** GET: 获取会话历史消息 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    // 验证会话归属
    const { data: session } = await supabase
      .from("ai_chat_sessions")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!session) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    // 分页参数
    const url = new URL(request.url);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 100);
    const before = url.searchParams.get("before"); // 游标分页

    let query = supabase
      .from("ai_chat_messages")
      .select("id, role, content, tokens_used, metadata, created_at")
      .eq("session_id", id)
      .order("created_at", { ascending: true })
      .limit(limit);

    if (before) {
      query = query.lt("created_at", before);
    }

    const { data: messages, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ messages: messages ?? [] });
  } catch (err) {
    console.error("GET /api/ai/chat/sessions/[id]/messages:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

/** POST: 发送消息并获取 AI 流式回复 (SSE) */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const limited = rateLimitOrResponse(request, {
      scope: "ai:chat-message",
      limit: 40,
      windowMs: 60 * 1000,
      extraKey: user.id,
    });
    if (limited) return limited;

    // 获取用户 profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, display_name, parent_membership, vip_expires_at, is_banned, ban_until, org_verified")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "账号信息加载失败" }, { status: 400 });
    }

    if (!canUseAiPartner(profile)) {
      return NextResponse.json(
        { error: AI_VIP_REQUIRED_MESSAGE, code: AI_VIP_REQUIRED_CODE },
        { status: 403 }
      );
    }

    if (!isMimoApiKeyConfigured()) {
      return NextResponse.json(
        {
          error:
            "小优 AI 尚未配置。请在 .env.local 添加有效的 MIMO_API_KEY，保存后重启开发服务器",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    // 检查每日额度
    const quota = await checkDailyQuota(supabase, profile as import("@/types/database").Profile);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: `今日小优对话额度已用完（${quota.limit} 轮/天），请明天再试`, code: "QUOTA_EXCEEDED" },
        { status: 429 }
      );
    }

    // 验证会话归属
    const { data: session } = await supabase
      .from("ai_chat_sessions")
      .select("id, subject, grade, message_count")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!session) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    // 解析用户消息
    const body = await request.json();
    const { content } = body as { content?: string };
    if (!content?.trim()) {
      return NextResponse.json({ error: "消息不能为空" }, { status: 400 });
    }

    const trimmedContent = content.trim();

    const { data: lastMessage } = await supabase
      .from("ai_chat_messages")
      .select("role, content")
      .eq("session_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // 话题边界：学习会话内默认放行，仅拦截明确偏离话题的内容
    const topicCheck = checkXiaoYouTopic(trimmedContent, session.subject, {
      inLearningSession: true,
      lastAssistantMessage:
        lastMessage?.role === "assistant" ? lastMessage.content : null,
    });
    if (!topicCheck.allowed) {
      await supabase.from("ai_chat_messages").insert({
        session_id: id,
        role: "user",
        content: trimmedContent,
      });
      await supabase.from("ai_chat_messages").insert({
        session_id: id,
        role: "assistant",
        content: topicCheck.reply,
        tokens_used: 0,
      });
      await supabase
        .from("ai_chat_sessions")
        .update({
          message_count: (session.message_count ?? 0) + 1,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", id);

      return new Response(createXiaoYouRefusalStream(topicCheck.reply), {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // 保存用户消息
    await supabase.from("ai_chat_messages").insert({
      session_id: id,
      role: "user",
      content: trimmedContent,
    });

    // 对话内「帮我找学长」→ 触发智能匹配（不消耗大模型对话 token）
    const matchResult = await runChatTutorMatch({
      supabase,
      userId: user.id,
      sessionId: id,
      subject: session.subject,
      grade: session.grade,
      userMessage: trimmedContent,
    });

    if (!matchResult.skipped) {
      const assistantMeta = matchResult.metadata as TutorMatchMessageMetadata | null;

      await supabase.from("ai_chat_messages").insert({
        session_id: id,
        role: "assistant",
        content: matchResult.reply,
        tokens_used: 0,
        metadata: assistantMeta,
      });

      await supabase
        .from("ai_chat_sessions")
        .update({
          message_count: (session.message_count ?? 0) + 1,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", id);

      return new Response(
        createChatMatchStream({
          reply: matchResult.reply,
          metadata: assistantMeta,
        }),
        {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        }
      );
    }

    // 获取能力画像上下文
    const { data: abilityProfile } = await supabase
      .from("student_ability_profiles")
      .select("knowledge_points, weak_points, strong_points")
      .eq("student_user_id", user.id)
      .eq("subject", session.subject)
      .maybeSingle();

    let abilityContext: string | null = null;
    if (abilityProfile && Object.keys(abilityProfile.knowledge_points ?? {}).length > 0) {
      const kp = abilityProfile.knowledge_points as Record<string, { level: number }>;
      const summary = Object.entries(kp)
        .map(([name, d]) => `${name}: ${d.level}/5`)
        .join(", ");
      abilityContext = `已有画像：${summary}。薄弱点：${(abilityProfile.weak_points ?? []).join("、") || "暂无"}`;
    }

    // 构建对话上下文
    const messages = await buildChatContext({
      supabase,
      sessionId: id,
      subject: session.subject,
      grade: session.grade,
      studentName: profile.display_name,
      abilityContext,
    });

    // 调用 DeepSeek 流式 API
    const stream = await streamChatCompletion({ messages });

    // 创建 SSE 响应
    const encoder = new TextEncoder();
    let fullContent = "";
    let totalTokens = 0;

    const sseStream = new ReadableStream({
      async start(controller) {
        const reader = stream.getReader();
        const decoder = new TextDecoder();

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n");

            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const data = line.slice(6).trim();
              if (data === "[DONE]") {
                // 发送完成事件
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ type: "done", totalTokens })}\n\n`)
                );
                continue;
              }

              try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices?.[0]?.delta?.content ?? "";
                if (delta) {
                  fullContent += delta;
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ type: "token", content: delta })}\n\n`)
                  );
                }
                // 提取 token 使用量
                if (parsed.usage?.total_tokens) {
                  totalTokens = parsed.usage.total_tokens;
                }
              } catch {
                // 忽略无法解析的行
              }
            }
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : "流式响应错误";
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "error", error: errorMsg })}\n\n`)
          );
        } finally {
          controller.close();

          // 异步保存 AI 回复（不阻塞流式响应）
          const cleanContent = stripAssessmentTag(fullContent);
          if (cleanContent) {
            await supabase.from("ai_chat_messages").insert({
              session_id: id,
              role: "assistant",
              content: cleanContent,
              tokens_used: totalTokens,
            });

            // 更新 session 统计
            await trackTokenUsage(supabase, id, totalTokens);

            // 异步触发能力提取（每 N 条用户消息一次）
            const userMsgCount = (session.message_count ?? 0) + 1;
            if (userMsgCount % ABILITY_EXTRACT_INTERVAL === 0) {
              // 不 await，异步执行
              extractAndSaveAbility({
                supabase,
                userId: user.id,
                subject: session.subject,
                grade: session.grade,
                sessionId: id,
              }).catch((e) => console.warn("能力提取失败:", e));
            }
          }
        }
      },
    });

    return new Response(sseStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("POST /api/ai/chat/sessions/[id]/messages:", err);
    const mapped = mapAiServiceError(err);
    return NextResponse.json(
      { error: mapped.message, code: mapped.code },
      { status: mapped.status }
    );
  }
}
