import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { findMatchingTutors } from "@/lib/ai/matching";
import {
  buildChildMatchContext,
  type ChildMatchContext,
} from "@/lib/ai/match-context";
import { detectTutorMatchIntent, isPureMatchIntent, stripMatchIntentPhrases } from "@/lib/ai/match-intent";
import type { MatchRecommendationTutor, TutorMatchMessageMetadata } from "@/types/ai";

export interface ChatMatchResult {
  reply: string;
  metadata: TutorMatchMessageMetadata | null;
  skipped: boolean;
}

function buildDescriptionFromChatHistory(
  messages: Array<{ role: string; content: string }>,
  sessionGrade?: string | null
): string {
  const userLines = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content.trim())
    .filter((c) => c && !isPureMatchIntent(c));

  const parts: string[] = [];
  if (sessionGrade?.trim()) {
    parts.push(`年级：${sessionGrade.trim()}`);
  }
  if (userLines.length > 0) {
    parts.push(...userLines.slice(-10));
  }
  return parts.join("\n");
}

function formatMatchReply(
  tutors: MatchRecommendationTutor[],
  summary: string | null,
  subject: string
): string {
  const lines: string[] = [
    `好的，我已根据您描述的孩子情况，为 **${subject}** 匹配了 ${tutors.length} 位学长：`,
  ];
  if (summary) {
    lines.push("", `💡 ${summary}`, "");
  }

  tutors.slice(0, 5).forEach((t, i) => {
    lines.push(
      `**${i + 1}. ${t.name}**（${t.school}）· 匹配 ${t.score} 分`
    );
    if (t.reasons.length > 0) {
      lines.push(`   ${t.reasons.slice(0, 2).join(" · ")}`);
    }
  });

  if (tutors.length > 5) {
    lines.push("", `…另有 ${tutors.length - 5} 位，见下方卡片`);
  }

  lines.push("", "点击下方卡片可查看学长详情并联系。");
  return lines.join("\n");
}

const NEED_MORE_INFO_REPLY =
  "我很乐意帮您找合适的学长！请先简单说说孩子的情况，例如：几年级、哪科薄弱、性格或上课时间安排。您也可以先发布一条需求，再说「帮我找学长」，我会结合需求一起匹配。";

export async function runChatTutorMatch(params: {
  supabase: SupabaseClient;
  userId: string;
  sessionId: string;
  subject: string;
  grade?: string | null;
  userMessage: string;
}): Promise<ChatMatchResult> {
  const { supabase, userId, sessionId, subject, grade, userMessage } = params;

  if (!detectTutorMatchIntent(userMessage)) {
    return { reply: "", metadata: null, skipped: true };
  }

  const { data: history } = await supabase
    .from("ai_chat_messages")
    .select("role, content")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .limit(40);

  const chatDescription = buildDescriptionFromChatHistory(
    history ?? [],
    grade
  );

  let childContext: ChildMatchContext = await buildChildMatchContext({
    supabase,
    userId,
    subject,
    childDescription: chatDescription || undefined,
  });

  if (!childContext.childDescription.trim()) {
    const fromMessage = stripMatchIntentPhrases(userMessage);
    if (fromMessage.length > 0) {
      childContext = await buildChildMatchContext({
        supabase,
        userId,
        subject,
        childDescription: fromMessage,
      });
    } else if (grade?.trim()) {
      childContext = await buildChildMatchContext({
        supabase,
        userId,
        subject,
        childDescription: `${grade.trim()} · ${subject}，希望找合适的学长`,
      });
    }
  }

  if (!childContext.childDescription.trim()) {
    return {
      reply: NEED_MORE_INFO_REPLY,
      metadata: null,
      skipped: false,
    };
  }

  const { tutors, summary } = await findMatchingTutors({
    supabase,
    userId,
    childContext,
  });

  if (tutors.length === 0) {
    return {
      reply:
        "暂时没有找到特别合适的学长，您可以补充更多孩子情况后再试，或到「智能匹配」页调整条件。也可以发布需求等学长主动投递。",
      metadata: { type: "tutor_match", tutors: [], summary: summary ?? undefined },
      skipped: false,
    };
  }

  const { data: abilityProfile } = await supabase
    .from("student_ability_profiles")
    .select("id")
    .eq("student_user_id", userId)
    .eq("subject", subject)
    .maybeSingle();

  let recommendationId: string | undefined;
  try {
    const admin = createAdminClient();
    const { data: saved } = await admin
      .from("ai_match_recommendations")
      .insert({
        student_user_id: userId,
        parent_user_id: userId,
        ability_profile_id: abilityProfile?.id ?? null,
        subject,
        recommended_tutors: tutors,
        match_count: tutors.length,
      })
      .select("id")
      .single();
    recommendationId = saved?.id;
  } catch (e) {
    console.warn("保存匹配记录失败:", e);
  }

  const metadata: TutorMatchMessageMetadata = {
    type: "tutor_match",
    summary: summary ?? undefined,
    tutors,
    recommendationId,
  };

  return {
    reply: formatMatchReply(tutors, summary, subject),
    metadata,
    skipped: false,
  };
}

/** 将匹配结果包装为 SSE 流 */
export function createChatMatchStream(params: {
  reply: string;
  metadata?: TutorMatchMessageMetadata | null;
}): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "token", content: params.reply })}\n\n`
        )
      );
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            type: "done",
            totalTokens: 0,
            metadata: params.metadata ?? null,
          })}\n\n`
        )
      );
      controller.close();
    },
  });
}
