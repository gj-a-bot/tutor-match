"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { fetchApplicationsForRequest } from "@/lib/platform/applications";
import { ApplicationReviewActions } from "@/components/platform/application-review-actions";
import { MobileTopBar } from "@/components/layout/mobile-top-bar";
import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { formatTutorHourlyRate } from "@/lib/tutor/hourly-rate-display";
import type { ApplicationStatus } from "@/types/platform";

type AppRow = {
  id: string;
  tutor_id: string;
  cover_message: string | null;
  status: ApplicationStatus;
  created_at: string;
  tutor_profiles: {
    name: string;
    school: string;
    major?: string | null;
    grade?: string | null;
    subjects: string[];
    hourly_rate: number;
    tags: string[];
    bio?: string | null;
    experience?: string | null;
    available_times?: string | null;
    teaching_mode?: string;
    regions?: string[];
    reputation_score?: number;
    order_count?: number;
    completion_rate?: number;
  } | null;
};

const STATUS_LABEL: Record<string, string> = {
  pending: "待处理",
  reviewing: "审核中",
  accepted: "已接受",
  rejected: "已拒绝",
  withdrawn: "已撤回",
};

function TutorResumeCard({ app }: { app: AppRow }) {
  const tp = app.tutor_profiles;
  if (!tp) return null;

  return (
    <Box className="rounded-2xl border border-[#FFE082]/40 bg-gradient-to-b from-white to-[#FFFDE7] p-4 shadow-sm">
      <p className="text-xs font-medium text-[#F9A825]">学生简历</p>
      <h3 className="mt-1 text-lg font-bold text-[#1a1a1a]">{tp.name}</h3>
      <p className="text-sm text-gray-600">
        {tp.school}
        {tp.major ? ` · ${tp.major}` : ""}
        {tp.grade ? ` · ${tp.grade}` : ""}
      </p>
      <p className="mt-2 text-lg font-black text-[#FF6F00]">
        {formatTutorHourlyRate(tp.hourly_rate)}
      </p>
      <Box className="mt-2 flex flex-wrap gap-1">
        {(tp.subjects || []).map((s) => (
          <Badge key={s} variant="green" className="text-[10px]">
            {s}
          </Badge>
        ))}
      </Box>
      {tp.available_times && (
        <p className="mt-2 text-sm text-gray-600">
          <span className="font-medium">可配合时间：</span>
          {tp.available_times}
        </p>
      )}
      {tp.bio && (
        <p className="mt-2 text-sm text-gray-600">
          <span className="font-medium">简介：</span>
          {tp.bio}
        </p>
      )}
      {tp.experience && (
        <p className="mt-2 text-sm text-gray-600">
          <span className="font-medium">经验：</span>
          {tp.experience}
        </p>
      )}
      {app.cover_message && (
        <p className="mt-3 rounded-xl bg-white/80 p-3 text-sm text-gray-700">
          {app.cover_message}
        </p>
      )}
    </Box>
  );
}

export default function RequestApplicationsPage() {
  const params = useParams();
  const requestId = params.id as string;
  const { user, profile, authLoading, supabase } = useUser();
  const { refreshUnread } = useUnreadMessages();
  const [apps, setApps] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestTitle, setRequestTitle] = useState("");

  const reload = async () => {
    if (!user) return;
    const list = await fetchApplicationsForRequest(supabase, requestId, user.id);
    setApps(list as unknown as AppRow[]);
  };

  useEffect(() => {
    if (authLoading || !user || !profile) return;
    if (profile.role !== "parent") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      await fetch("/api/applications/mark-viewed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId }),
      });
      void refreshUnread();

      const [list, reqRes] = await Promise.all([
        fetchApplicationsForRequest(supabase, requestId, user.id),
        supabase
          .from("parent_requests")
          .select("subject,grade")
          .eq("id", requestId)
          .maybeSingle(),
      ]);
      if (!cancelled) {
        setApps(list as unknown as AppRow[]);
        if (reqRes.data) {
          setRequestTitle(`${reqRes.data.subject} · ${reqRes.data.grade}`);
        }
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, profile, requestId, supabase, refreshUnread]);

  if (authLoading || loading) {
    return (
      <Box className="min-h-dvh bg-[#f5f6f8]">
        <MobileTopBar title="家教申请" backHref="/my-requests" />
        <Box className="mx-auto max-w-3xl p-4">
          <ChatListSkeleton />
        </Box>
      </Box>
    );
  }

  if (!user || profile?.role !== "parent") {
    return (
      <Box className="flex min-h-dvh items-center justify-center p-8 text-gray-500">
        仅需求发布者可查看投递
      </Box>
    );
  }

  const pendingApps = apps.filter(
    (a) => a.status === "pending" || a.status === "reviewing"
  );

  return (
    <Box className="min-h-dvh bg-[#f5f6f8] pb-8">
      <MobileTopBar title="新的家教申请" subtitle={requestTitle} backHref="/my-requests" />

      <Box className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4">
        <Box className="rounded-2xl border border-[#00BE6E]/20 bg-[#E8FFF3]/50 px-3 py-2.5">
          <p className="text-sm text-[#009A59]">
            大学生向您投递了完整简历，请查看后选择「接受」或「拒绝」。接受后将自动进入平台客服会话。
          </p>
        </Box>

        {apps.length === 0 && (
          <p className="rounded-2xl bg-white py-12 text-center text-gray-500 shadow-sm">
            暂无投递，请耐心等待大学生报名
          </p>
        )}

        {pendingApps.length > 0 && (
          <p className="text-xs font-semibold text-[#FF6F00]">
            {pendingApps.length} 条待处理申请
          </p>
        )}

        {apps.map((app) => (
          <Box
            key={app.id}
            className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm"
          >
            <Box className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1a1a1a]">新的家教申请</h2>
              <Badge variant="gray">{STATUS_LABEL[app.status] ?? app.status}</Badge>
            </Box>

            <TutorResumeCard app={app} />

            <p className="text-xs text-gray-400">
              投递时间：{new Date(app.created_at).toLocaleString("zh-CN")}
            </p>

            <ApplicationReviewActions
              applicationId={app.id}
              currentStatus={app.status}
              onUpdated={() => void reload()}
            />
          </Box>
        ))}

        <Link
          href="/my-requests"
          className="block text-center text-sm text-[#00BE6E] underline"
        >
          返回我的需求
        </Link>
      </Box>
    </Box>
  );
}
