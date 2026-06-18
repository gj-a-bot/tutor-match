import type { UserRole } from "@/types/database";

/** 公告有效天数（未确认则自动不再展示） */
export const ANNOUNCEMENT_TTL_DAYS = 7;

export type AnnouncementTargetRole = Extract<UserRole, "parent" | "tutor">;

export interface PlatformAnnouncement {
  id: string;
  title: string;
  content: string;
  target_roles: AnnouncementTargetRole[];
  created_by: string | null;
  published_at: string;
  expires_at: string;
  created_at: string;
}

export function computeAnnouncementExpiresAt(from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + ANNOUNCEMENT_TTL_DAYS);
  return d.toISOString();
}

export function isAnnouncementTargetRole(
  role: string | null | undefined
): role is AnnouncementTargetRole {
  return role === "parent" || role === "tutor";
}

export function parseAnnouncementTargetRoles(
  roles: unknown
): AnnouncementTargetRole[] | null {
  if (!Array.isArray(roles) || roles.length === 0) return null;
  const valid = roles.filter(
    (r): r is AnnouncementTargetRole => r === "parent" || r === "tutor"
  );
  return valid.length > 0 ? valid : null;
}
