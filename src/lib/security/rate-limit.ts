import { NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };

/** 进程内滑动窗口限流（Serverless 多实例下为尽力而为；生产可换 Upstash） */
const store = new Map<string, Bucket>();

const MAX_KEYS = 20_000;

function pruneExpired(now: number) {
  if (store.size <= MAX_KEYS) return;
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
  if (store.size > MAX_KEYS) {
    const keys = [...store.keys()].slice(0, store.size - MAX_KEYS);
    for (const key of keys) store.delete(key);
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);

  const bucket = store.get(key);
  if (!bucket || now >= bucket.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { ok: true };
}

/** 超限则返回 429 Response，否则 null */
export function rateLimitOrResponse(
  request: Request,
  options: {
    scope: string;
    limit: number;
    windowMs: number;
    extraKey?: string;
  }
): NextResponse | null {
  const ip = getClientIp(request);
  const key = `${options.scope}:${ip}${options.extraKey ? `:${options.extraKey}` : ""}`;
  const result = checkRateLimit(key, options.limit, options.windowMs);
  if (result.ok) return null;

  return NextResponse.json(
    { error: "请求过于频繁，请稍后再试", code: "RATE_LIMITED" },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSec) },
    }
  );
}
