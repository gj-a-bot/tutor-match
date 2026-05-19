/** 包装 Supabase 调用：失败时返回 fallback，不向上抛出 */
export async function safeQuery<T>(
  label: string,
  fn: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.warn(`[${label}]`, err);
    return fallback;
  }
}
