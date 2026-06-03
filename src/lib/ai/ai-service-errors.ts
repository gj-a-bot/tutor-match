/** 将 AI 调用错误转为用户可读提示 */

export function mapAiServiceError(err: unknown): {
  message: string;
  status: number;
  code?: string;
} {
  const msg = err instanceof Error ? err.message : String(err ?? "");

  if (msg.includes("MIMO_API_KEY 未配置")) {
    return {
      message:
        "小优 AI 尚未配置。请在 .env.local 添加 MIMO_API_KEY（小米 MiMo 开放平台密钥），保存后重启 npm run dev",
      status: 503,
      code: "AI_NOT_CONFIGURED",
    };
  }

  if (
    msg.includes("401") ||
    /invalid api key/i.test(msg) ||
    msg.includes("invalid_key")
  ) {
    return {
      message:
        "AI 接口密钥无效。请检查 .env.local 中的 MIMO_API_KEY 是否正确，并在小米 MiMo 控制台确认密钥有效",
      status: 503,
      code: "AI_INVALID_KEY",
    };
  }

  if (msg.includes("429") || msg.includes("rate limit")) {
    return {
      message: "AI 服务请求过于频繁，请稍后再试",
      status: 429,
      code: "AI_RATE_LIMIT",
    };
  }

  if (/fetch failed|network|ECONNREFUSED|ETIMEDOUT/i.test(msg)) {
    return {
      message: "无法连接 AI 服务，请检查网络后重试",
      status: 503,
      code: "AI_NETWORK",
    };
  }

  return {
    message: msg || "服务器错误",
    status: 500,
    code: "AI_ERROR",
  };
}

export function isMimoApiKeyConfigured(): boolean {
  const key = process.env.MIMO_API_KEY?.trim();
  return Boolean(key && key !== "your-mimo-api-key");
}
