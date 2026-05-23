import { KEFU_AVATAR_URL } from "@/lib/constants/support-assets";

export const DEFAULT_AVATARS = {
  parent: "/avatars/parent-default.svg",
  tutor: "/avatars/tutor-default.svg",
  admin: KEFU_AVATAR_URL,
} as const;

export type DefaultAvatarRole = keyof typeof DEFAULT_AVATARS;

export function getDefaultAvatarUrl(role?: string | null): string {
  if (role === "admin") return DEFAULT_AVATARS.admin;
  if (role === "tutor") return DEFAULT_AVATARS.tutor;
  return DEFAULT_AVATARS.parent;
}

/** 聊天展示用头像：客服固定 touxiang1，其余角色可用用户上传头像 */
export function resolveAvatarUrl(
  avatarUrl?: string | null,
  role?: string | null
): string {
  if (role === "admin") return KEFU_AVATAR_URL;
  const trimmed = avatarUrl?.trim();
  if (trimmed) return trimmed;
  return getDefaultAvatarUrl(role);
}
