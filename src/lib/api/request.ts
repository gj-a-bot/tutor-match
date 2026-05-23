/**
 * 统一网络 / Supabase 请求：超时、重试、错误分类、toast 钩子
 */

export const DEFAULT_TIMEOUT_MS = 12_000;
export const AUTH_TIMEOUT_MS = 15_000;

export type ApiErrorCode =
  | "TIMEOUT"
  | "NETWORK"
  | "ABORTED"
  | "UNKNOWN"
  | "SUPABASE";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly retryable: boolean;
  readonly cause?: unknown;

  constructor(
    message: string,
    options: { code?: ApiErrorCode; retryable?: boolean; cause?: unknown } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.code = options.code ?? "UNKNOWN";
    this.retryable = options.retryable ?? true;
    this.cause = options.cause;
  }
}

export function isNetworkError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.code === "NETWORK" || err.code === "TIMEOUT";
  }
  const msg =
    err instanceof Error
      ? err.message.toLowerCase()
      : String(err ?? "").toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("load failed") ||
    msg.includes("timeout") ||
    msg.includes("aborted") ||
    msg.includes("networkerror")
  );
}

export function isChunkLoadError(message: string): boolean {
  return (
    message.includes("ChunkLoadError") ||
    message.includes("Loading chunk") ||
    message.includes("Failed to fetch dynamically imported module")
  );
}

export function getUserFacingErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (isNetworkError(err)) {
    return "网络异常，请检查网络后重试";
  }
  if (err instanceof Error && err.message) {
    if (isChunkLoadError(err.message)) {
      return "页面资源加载失败，请刷新重试";
    }
    return err.message;
  }
  return "请求失败，请稍后重试";
}

/** 带超时的 Promise；超时 reject ApiError */
export function withTimeoutReject<T>(
  promise: PromiseLike<T>,
  ms: number,
  label = "请求"
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new ApiError(`${label}超时，请重试`, {
          code: "TIMEOUT",
          retryable: true,
        })
      );
    }, ms);

    Promise.resolve(promise)
      .then((v) => {
        clearTimeout(timer);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(timer);
        reject(normalizeError(e, label));
      });
  });
}

export function normalizeError(err: unknown, label = "请求"): ApiError {
  if (err instanceof ApiError) return err;
  if (isNetworkError(err)) {
    return new ApiError("网络异常，请检查网络后重试", {
      code: "NETWORK",
      retryable: true,
      cause: err,
    });
  }
  const msg = err instanceof Error ? err.message : String(err);
  return new ApiError(msg || `${label}失败`, {
    code: "UNKNOWN",
    retryable: true,
    cause: err,
  });
}

export interface RunRequestOptions {
  timeoutMs?: number;
  retries?: number;
  label?: string;
  /** 由 ToastProvider 注入，避免循环依赖 */
  onError?: (message: string) => void;
}

/** 执行异步请求：超时 + 可选重试 */
export async function runRequest<T>(
  fn: () => Promise<T>,
  options: RunRequestOptions = {}
): Promise<T> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = 0,
    label = "请求",
    onError,
  } = options;

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await withTimeoutReject(fn(), timeoutMs, label);
    } catch (err) {
      lastErr = err;
      const apiErr = normalizeError(err, label);
      if (!apiErr.retryable || attempt >= retries) {
        onError?.(apiErr.message);
        throw apiErr;
      }
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw normalizeError(lastErr, label);
}

type SupabaseResult<T> = {
  data: T | null;
  error: { message: string; code?: string } | null;
};

/** Supabase 查询封装：超时 + 错误转 ApiError */
export async function safeSupabaseQuery<T>(
  label: string,
  query: () => PromiseLike<SupabaseResult<T>>,
  options: RunRequestOptions = {}
): Promise<{ data: T | null; error: ApiError | null }> {
  try {
    const result = await runRequest(() => Promise.resolve(query()), {
      ...options,
      label,
    });
    if (result.error) {
      const apiErr = new ApiError(result.error.message || `${label}失败`, {
        code: "SUPABASE",
        retryable: true,
        cause: result.error,
      });
      options.onError?.(apiErr.message);
      return { data: null, error: apiErr };
    }
    return { data: result.data, error: null };
  } catch (err) {
    const apiErr = normalizeError(err, label);
    return { data: null, error: apiErr };
  }
}

/** fetch JSON API */
export async function safeFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  options: RunRequestOptions = {}
): Promise<{ data: T | null; error: ApiError | null }> {
  try {
    const res = await runRequest(
      async () => {
        const response = await fetch(input, {
          ...init,
          credentials: init?.credentials ?? "same-origin",
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new ApiError(body.error || `HTTP ${response.status}`, {
            code: "UNKNOWN",
            retryable: response.status >= 500,
          });
        }
        return response.json() as Promise<T>;
      },
      { label: options.label ?? "请求", ...options }
    );
    return { data: res, error: null };
  } catch (err) {
    return { data: null, error: normalizeError(err, options.label) };
  }
}
