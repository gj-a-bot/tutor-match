"use client";

import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { isAnnouncementTargetRole } from "@/lib/platform/announcements";
import {
  AnnouncementDialog,
  type PendingAnnouncement,
} from "@/components/announcements/announcement-dialog";

/** 登录后拉取未读公告并弹窗展示（家长 / 大学生） */
export function AnnouncementProvider() {
  const { user, profile, authLoading, profileLoading } = useUser();
  const [queue, setQueue] = useState<PendingAnnouncement[]>([]);
  const [acknowledging, setAcknowledging] = useState(false);
  const [loadedForUser, setLoadedForUser] = useState<string | null>(null);

  const current = queue[0] ?? null;

  const fetchPending = useCallback(async () => {
    const res = await fetch("/api/announcements/pending");
    if (!res.ok) return;
    const data = (await res.json()) as { announcements?: PendingAnnouncement[] };
    setQueue(data.announcements ?? []);
  }, []);

  useEffect(() => {
    if (authLoading || profileLoading) return;

    if (!user || !profile || !isAnnouncementTargetRole(profile.role)) {
      setQueue([]);
      setLoadedForUser(null);
      return;
    }

    if (loadedForUser === user.id) return;
    setLoadedForUser(user.id);
    void fetchPending();
  }, [
    user,
    profile,
    authLoading,
    profileLoading,
    loadedForUser,
    fetchPending,
  ]);

  const handleAcknowledge = async () => {
    if (!current || acknowledging) return;
    setAcknowledging(true);
    try {
      const res = await fetch(`/api/announcements/${current.id}/ack`, {
        method: "POST",
      });
      if (res.ok) {
        setQueue((prev) => prev.slice(1));
      }
    } finally {
      setAcknowledging(false);
    }
  };

  return (
    <AnnouncementDialog
      announcement={current}
      acknowledging={acknowledging}
      onAcknowledge={() => void handleAcknowledge()}
    />
  );
}
