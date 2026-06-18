"use client";

import { memo } from "react";
import { cn } from "@/lib/utils";
import { XIAO_YOU_AVATAR_LABEL } from "@/lib/constants/ai";
import { AiChatMatchCards } from "@/components/ai/ai-chat-match-cards";
import type { AiMessageRole, TutorMatchMessageMetadata } from "@/types/ai";

interface AiChatBubbleProps {
  role: AiMessageRole;
  content: string;
  isStreaming?: boolean;
  metadata?: TutorMatchMessageMetadata | Record<string, unknown> | null;
}

export const AiChatBubble = memo(function AiChatBubble({
  role,
  content,
  isStreaming,
  metadata,
}: AiChatBubbleProps) {
  const isUser = role === "user";
  const matchMeta =
    metadata &&
    typeof metadata === "object" &&
    (metadata as TutorMatchMessageMetadata).type === "tutor_match"
      ? (metadata as TutorMatchMessageMetadata)
      : null;

  return (
    <div
      className={cn(
        "flex w-full gap-2 px-3 py-1.5",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#00BE6E] text-xs font-bold text-white">
          {XIAO_YOU_AVATAR_LABEL}
        </div>
      )}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
          isUser
            ? "bg-[#00BE6E] text-white rounded-tr-md"
            : "bg-gray-100 text-gray-800 rounded-tl-md"
        )}
      >
        {content ? (
          <div className="whitespace-pre-wrap break-words">
            {renderContent(content)}
            {isStreaming && (
              <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-gray-400" />
            )}
          </div>
        ) : isStreaming ? (
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:0ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:300ms]" />
          </div>
        ) : null}
        {matchMeta && (
          <AiChatMatchCards metadata={matchMeta} />
        )}
      </div>
      {isUser && (
        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F9A825] text-sm text-white">
          我
        </div>
      )}
    </div>
  );
});

/** 简单的内容渲染（处理基本 Markdown） */
function renderContent(content: string): React.ReactNode {
  // 简单处理：加粗、代码块、行内代码
  const parts: React.ReactNode[] = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 代码块
    if (line.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      parts.push(
        <pre
          key={`code-${i}`}
          className="my-2 overflow-x-auto rounded-lg bg-gray-800 p-3 text-xs text-gray-100"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // 普通行
    if (line) {
      parts.push(
        <span key={`line-${i}`}>
          {renderInline(line)}
          {i < lines.length - 1 && "\n"}
        </span>
      );
    } else {
      parts.push(<br key={`br-${i}`} />);
    }
  }

  return parts;
}

/** 处理行内 Markdown（加粗、行内代码） */
function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let rest = text;
  let key = 0;

  while (rest.length > 0) {
    const boldMatch = rest.match(/\*\*(.+?)\*\*/);
    const codeMatch = rest.match(/`([^`]+)`/);
    const boldIdx = boldMatch?.index ?? -1;
    const codeIdx = codeMatch?.index ?? -1;

    let nextIdx = -1;
    let kind: "bold" | "code" | null = null;
    if (boldIdx >= 0 && (codeIdx < 0 || boldIdx <= codeIdx)) {
      nextIdx = boldIdx;
      kind = "bold";
    } else if (codeIdx >= 0) {
      nextIdx = codeIdx;
      kind = "code";
    }

    if (nextIdx < 0 || !kind) {
      parts.push(rest);
      break;
    }

    if (nextIdx > 0) {
      parts.push(rest.slice(0, nextIdx));
    }

    if (kind === "bold" && boldMatch) {
      parts.push(
        <strong key={key++} className="font-semibold text-gray-900">
          {boldMatch[1]}
        </strong>
      );
      rest = rest.slice(nextIdx + boldMatch[0].length);
    } else if (kind === "code" && codeMatch) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-gray-200 px-1 py-0.5 text-xs text-red-600"
        >
          {codeMatch[1]}
        </code>
      );
      rest = rest.slice(nextIdx + codeMatch[0].length);
    }
  }

  return parts.length > 0 ? parts : text;
}
