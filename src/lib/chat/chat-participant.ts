import { KEFU_AVATAR_URL } from "@/lib/constants/support-assets";
import { ROLE_LABEL } from "@/lib/support/cs-ui";
import type { Message, Profile, UserRole } from "@/types/database";
import { getProfileDisplayName, isVipParent } from "@/lib/platform/membership";

export type ChatSenderRole = "parent" | "tutor" | "admin";

export interface ChatParticipantInfo {
  userId: string;
  role: ChatSenderRole;
  displayName: string;
  avatarUrl?: string | null;
  isVip?: boolean;
}

export const KEFU_PARTICIPANT: ChatParticipantInfo = {
  userId: "__kefu__",
  role: "admin",
  displayName: "平台客服",
  avatarUrl: KEFU_AVATAR_URL,
};

export function profileToParticipant(
  profile: Pick<
    Profile,
    | "id"
    | "display_name"
    | "avatar_url"
    | "role"
    | "email"
    | "parent_membership"
    | "vip_expires_at"
    | "org_name"
    | "org_verified"
    | "org_cert_status"
  > | null,
  fallbackRole: UserRole = "parent"
): ChatParticipantInfo {
  if (!profile) {
    return {
      userId: "",
      role: fallbackRole === "tutor" ? "tutor" : "parent",
      displayName: "用户",
    };
  }
  const role: ChatSenderRole =
    profile.role === "admin"
      ? "admin"
      : profile.role === "tutor"
        ? "tutor"
        : "parent";
  return {
    userId: profile.id,
    role,
    displayName: getProfileDisplayName(profile, ROLE_LABEL[role] || "用户"),
    avatarUrl: profile.avatar_url,
    isVip: isVipParent(profile),
  };
}

export function adminSelfParticipant(adminUserId: string): ChatParticipantInfo {
  return {
    userId: adminUserId,
    role: "admin",
    displayName: "平台客服",
    avatarUrl: KEFU_AVATAR_URL,
  };
}

export function resolveMessageSender(
  msg: Message,
  currentUserId: string,
  self: ChatParticipantInfo,
  peer: ChatParticipantInfo | null
): { isMine: boolean; sender: ChatParticipantInfo } {
  if (msg.sender_id === currentUserId || msg.sender_id === self.userId) {
    return { isMine: true, sender: self };
  }
  if (peer && msg.sender_id === peer.userId) {
    return { isMine: false, sender: peer };
  }
  if (peer?.role === "admin") {
    return { isMine: false, sender: KEFU_PARTICIPANT };
  }
  if (self.role === "admin" && peer) {
    return { isMine: false, sender: peer };
  }
  return {
    isMine: false,
    sender: peer ?? KEFU_PARTICIPANT,
  };
}
