"use client";

import { useUserContext } from "@/contexts/user-context";

/** 全局用户状态，避免 Navbar / 各页面重复请求 Supabase */
export function useUser() {
  return useUserContext();
}
