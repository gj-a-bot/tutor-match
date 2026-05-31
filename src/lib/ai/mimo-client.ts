import {
  MIMO_BASE_URL,
  MIMO_MODEL,
  MAX_OUTPUT_TOKENS,
  DEFAULT_TEMPERATURE,
} from "@/lib/constants/ai";
import type { ChatCompletionMessage } from "@/types/ai";

/**
 * MiMo API 流式调用（兼容 OpenAI 格式）
 * 返回 SSE ReadableStream，前端可逐 token 渲染
 */
export async function streamChatCompletion(params: {
  messages: ChatCompletionMessage[];
  maxTokens?: number;
  temperature?: number;
}): Promise<ReadableStream<Uint8Array>> {
  const apiKey = process.env.MIMO_API_KEY;
  if (!apiKey) {
    throw new Error("MIMO_API_KEY 未配置");
  }

  const response = await fetch(`${MIMO_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MIMO_MODEL,
      messages: params.messages,
      max_tokens: params.maxTokens ?? MAX_OUTPUT_TOKENS,
      temperature: params.temperature ?? DEFAULT_TEMPERATURE,
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`MiMo API 错误 (${response.status}): ${errorText}`);
  }

  if (!response.body) {
    throw new Error("MiMo API 返回空响应流");
  }

  return response.body;
}

/**
 * 非流式调用（用于轻量任务：摘要生成、报告生成等）
 */
export async function chatCompletion(params: {
  messages: ChatCompletionMessage[];
  maxTokens?: number;
  temperature?: number;
}): Promise<{ content: string; totalTokens: number }> {
  const apiKey = process.env.MIMO_API_KEY;
  if (!apiKey) {
    throw new Error("MIMO_API_KEY 未配置");
  }

  const response = await fetch(`${MIMO_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MIMO_MODEL,
      messages: params.messages,
      max_tokens: params.maxTokens ?? MAX_OUTPUT_TOKENS,
      temperature: params.temperature ?? DEFAULT_TEMPERATURE,
      stream: false,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`MiMo API 错误 (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content ?? "";
  const totalTokens = data.usage?.total_tokens ?? 0;

  return { content, totalTokens };
}

/**
 * 解析 SSE 流中的 delta 内容
 * 返回解析后的文本片段
 */
export function parseSSEChunk(chunk: string): string {
  let result = "";
  const lines = chunk.split("\n");

  for (const line of lines) {
    if (!line.startsWith("data: ")) continue;
    const data = line.slice(6).trim();
    if (data === "[DONE]") continue;

    try {
      const parsed = JSON.parse(data);
      const delta = parsed.choices?.[0]?.delta?.content;
      if (delta) {
        result += delta;
      }
    } catch {
      // 忽略无法解析的行
    }
  }

  return result;
}

/**
 * 从 SSE 流的最终 chunk 中提取 total_tokens
 */
export function extractTotalTokens(chunk: string): number {
  const lines = chunk.split("\n");
  for (const line of lines) {
    if (!line.startsWith("data: ")) continue;
    const data = line.slice(6).trim();
    if (data === "[DONE]") continue;
    try {
      const parsed = JSON.parse(data);
      if (parsed.usage?.total_tokens) {
        return parsed.usage.total_tokens;
      }
    } catch {
      // 忽略
    }
  }
  return 0;
}
