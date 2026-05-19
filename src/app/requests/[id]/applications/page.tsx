"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { fetchApplicationsForRequest } from "@/lib/platform/applications";
import { ApplicationReviewActions } from "@/components/platform/application-review-actions";
import { ContactSupportButton } from "@/components/platform/contact-support-button";
import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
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
  accepted: "已接收",
  rejected: "已拒绝",
  withdrawn: "已撤回",
};

export default function RequestApplicationsPage() {
  const params = useParams();
  const requestId = params.id as string;
  const { user, profile, authLoading, supabase } = useUser();
  const [apps, setApps] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);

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
      const list = await fetchApplicationsForRequest(supabase, requestId, user.id);
      if (!cancelled) {
        setApps(list as unknown as AppRow[]);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, profile, requestId, supabase]);

  if (authLoading || loading) {
    return (
      <Box className="mx-auto max-w-3xl px-4 py-8">
        <ChatListSkeleton />
      </Box>
    );
  }

  if (!user || profile?.role !== "parent") {
    return <Box className="p-8 text-center">仅需求发布者可查看投递</Box>;
  }

  return (
    <Box className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
      <Link href={`/requests/${requestId}`} className="text-sm text-[#00BE6E] hover:underline">
        ← 返回需求详情
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-boss-dark">收到的简历</h1>
      <p className="mt-2 text-sm text-gray-500">
        学习伙伴向您投递的完整简历如下。请查看后选择「接收」或「拒绝」；接收后可通过平台客服安排后续。
      </p>

      <Box className="mt-6 space-y-4">
        {apps.length === 0 && (
          <p className="text-center text-gray-500 py-12">暂无投递，发布需求后将展示在这里</p>
        )}
        {apps.map((app) => {
          const tp = app.tutor_profiles;
          return (
            <Box
              key={app.id}
              className="rounded-xl border bg-white p-5 shadow-card"
            >
              <Box className="flex flex-wrap items-start justify-between gap-4">
                <Box className="min-w-0 flex-1">
                  <Box className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-boss-dark">{tp?.name}</h3>
                    <Badge variant="gray">{STATUS_LABEL[app.status] ?? app.status}</Badge>
                  </Box>
                  <p className="text-sm text-gray-500">
                    {tp?.school}
                    {tp?.major ? ` · ${tp.major}` : ""}
                    {tp?.grade ? ` · ${tp.grade}` : ""}
                  </p>
                  <p className="mt-1 text-sm text-[#00A35C] font-medium">
                    ¥{tp?.hourly_rate}/时
                  </p>
                  <Box className="mt-2 flex flex-wrap gap-1">
                    {(tp?.subjects || []).map((s) => (
                      <Badge key={s} variant="green">
                        {s}
                      </Badge>
                    ))}
                  </Box>
                  {tp?.available_times && (
                    <p className="mt-2 text-sm text-gray-600">
                      <span className="font-medium">可配合时间：</span>
                      {tp.available_times}
                    </p>
                  )}
                  {tp?.bio && (
                    <p className="mt-2 text-sm text-gray-600">
                      <span className="font-medium">简介：</span>
                      {tp.bio}
                    </p>
                  )}
                  {tp?.experience && (
                    <p className="mt-2 text-sm text-gray-600">
                      <span className="font-medium">经验：</span>
                      {tp.experience}
                    </p>
                  )}
                  {app.cover_message && (
                    <p className="mt-2 text-sm text-gray-600 rounded-lg bg-boss-light p-3">
                      <span className="font-medium">附言：</span>
                      {app.cover_message}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-gray-400">
                    投递时间：{new Date(app.created_at).toLocaleString("zh-CN")}
                  </p>
                </Box>
                <Box className="flex flex-col items-end gap-3 shrink-0">
                  <ApplicationReviewActions
                    applicationId={app.id}
                    currentStatus={app.status}
                    onUpdated={() => void reload()}
                  />
                  {app.status === "accepted" && (
                    <ContactSupportButton
                      intent="contact_tutor"
                      relatedTutorId={app.tutor_id}
                      relatedRequestId={requestId}
                      relatedApplicationId={app.id}
                      size="sm"
                      label="联系客服安排"
                      className="shrink-0"
                    />
                  )}
                </Box>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
