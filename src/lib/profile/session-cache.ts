import type { Profile } from "@/types/database";

const KEY = "tm_profile_v1";
const TTL_MS = 10 * 60 * 1000;

interface CachedProfile {
  userId: string;
  profile: Profile;
  at: number;
}

export function readProfileSessionCache(userId: string): Profile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedProfile;
    if (parsed.userId !== userId) return null;
    if (Date.now() - parsed.at > TTL_MS) return null;
    return parsed.profile;
  } catch {
    return null;
  }
}

export function writeProfileSessionCache(userId: string, profile: Profile) {
  if (typeof window === "undefined") return;
  try {
    const payload: CachedProfile = { userId, profile, at: Date.now() };
    sessionStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* quota */
  }
}

export function clearProfileSessionCache() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
