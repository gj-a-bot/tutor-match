import { getSupabaseBrowserClient } from "./browser";

/** @deprecated 请使用 getSupabaseBrowserClient，保留兼容 */
export function createClient() {
  return getSupabaseBrowserClient();
}
