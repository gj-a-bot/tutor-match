"use client";

import { useCallback, useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ADMIN_PAGE_SIZE } from "@/lib/constants/pagination";
import { ListSkeleton } from "@/components/ui/skeleton";
import type { TutorProfile, ParentRequest, UnlockRequest, Profile } from "@/types/database";
import { Box } from "@/components/ui/box";
import { CsCollectWorkbench } from "@/components/admin/cs-collect-workbench";
import { AdminRequestsWithdrawPanel } from "@/components/admin/admin-requests-withdraw-panel";
import { AdminTutorsWithdrawPanel } from "@/components/admin/admin-tutors-withdraw-panel";
import {
  AdminReviewSheet,
  AdminReviewListCard,
} from "@/components/admin/admin-review-sheet";
import { AdminAnnouncementsPanel } from "@/components/admin/admin-announcements-panel";

export default function AdminPage() {
  const [stats, setStats] = useState({
    tutors: 0,
    requests: 0,
    users: 0,
    unlocks: 0,
    pendingStudentIds: 0,
    pendingOrgCerts: 0,
  });
  const [pendingTutors, setPendingTutors] = useState<TutorProfile[]>([]);
  const [pendingStudentVerifications, setPendingStudentVerifications] = useState<
    TutorProfile[]
  >([]);
  const [pendingOrgCertifications, setPendingOrgCertifications] = useState<
    Pick<
      Profile,
      "id" | "display_name" | "phone" | "org_name" | "org_cert_submitted_at"
    >[]
  >([]);
  const [pendingRequests, setPendingRequests] = useState<ParentRequest[]>([]);
  const [unlockList, setUnlockList] = useState<UnlockRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tutorPage, setTutorPage] = useState(1);
  const [requestPage, setRequestPage] = useState(1);
  const [unlockPage, setUnlockPage] = useState(1);
  const [studentIdPage, setStudentIdPage] = useState(1);
  const [orgCertPage, setOrgCertPage] = useState(1);
  const [platformStats, setPlatformStats] = useState<{
    openConversations: number;
    pendingApplications: number;
    vipParents: number;
    platformFees: number;
  } | null>(null);
  const [reviewSheet, setReviewSheet] = useState<{
    type: "tutor" | "request" | "student_verification" | "org_verification";
    id: string;
    title: string;
    subtitle: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      tutorPage: String(tutorPage),
      requestPage: String(requestPage),
      unlockPage: String(unlockPage),
      studentIdPage: String(studentIdPage),
      orgCertPage: String(orgCertPage),
    });
    const res = await fetch(`/api/admin/dashboard?${params}`);
    if (!res.ok) {
      setLoadError(
        res.status === 403
          ? '当前账号不是管理员。请在 Supabase SQL Editor 执行：UPDATE public.profiles SET role = \'admin\' WHERE email = \'你的邮箱\';'
          : "加载失败，请稍后重试"
      );
      setLoading(false);
      return;
    }
    setLoadError("");
    const data = await res.json();
    setStats(data.stats);
    setPendingTutors(data.pendingTutors as TutorProfile[]);
    setPendingRequests(data.pendingRequests as ParentRequest[]);
    setUnlockList(data.unlockList as UnlockRequest[]);
    setPendingStudentVerifications(
      (data.pendingStudentVerifications as TutorProfile[]) ?? []
    );
    setPendingOrgCertifications(
      (data.pendingOrgCertifications as typeof pendingOrgCertifications) ?? []
    );
    try {
      const pRes = await fetch("/api/admin/platform");
      if (pRes.ok) {
        const pData = await pRes.json();
        setPlatformStats(pData.stats);
      }
    } catch {
      setPlatformStats(null);
    }
    setLoading(false);
  }, [tutorPage, requestPage, unlockPage, studentIdPage, orgCertPage]);

  useEffect(() => {
    load();
  }, [load]);

  const reviewUnlock = async (id: string, action: "approved" | "rejected") => {
    await fetch("/api/admin/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    load();
  };

  if (loading) {
    return (
      <Box>
        <Box className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Box key={i} className="h-24 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </Box>
        <ListSkeleton count={3} />
      </Box>
    );
  }

  return (
    <Box>
      <h1 className="text-xl sm:text-2xl font-bold text-boss-dark mb-6 sm:mb-8">管理控制台</h1>
      {loadError && (
        <Box className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {loadError}
        </Box>
      )}

      {platformStats && (
        <Box className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "待处理客服会话", value: platformStats.openConversations },
            { label: "待审投递", value: platformStats.pendingApplications },
            { label: "VIP 家长", value: platformStats.vipParents },
            { label: "平台抽佣累计", value: `¥${platformStats.platformFees.toFixed(0)}` },
          ].map((item) => (
            <Box key={item.label} className="rounded-xl border bg-[#E8FFF3]/50 p-4 shadow-card">
              <p className="text-xs sm:text-sm text-gray-500">{item.label}</p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-[#00A35C]">{item.value}</p>
            </Box>
          ))}
        </Box>
      )}

      <Box className="mb-6 sm:mb-8 grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "学习伙伴资料", value: stats.tutors },
          { label: "学习需求", value: stats.requests },
          { label: "注册用户", value: stats.users },
          { label: "待审解锁", value: stats.unlocks, highlight: true },
          {
            label: "待审学生证",
            value: stats.pendingStudentIds,
            highlight: stats.pendingStudentIds > 0,
          },
          {
            label: "待审机构认证",
            value: stats.pendingOrgCerts,
            highlight: stats.pendingOrgCerts > 0,
          },
        ].map((item) => (
          <Box key={item.label} className="rounded-xl border bg-white p-4 sm:p-6 shadow-card">
            <p className="text-xs sm:text-sm text-gray-500">{item.label}</p>
            <p className={`mt-1 sm:mt-2 text-2xl sm:text-3xl font-bold ${item.highlight ? "text-[#00BE6E]" : "text-boss-dark"}`}>
              {item.value}
            </p>
          </Box>
        ))}
      </Box>

      <Tabs defaultValue="platform">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="platform">撮合收款</TabsTrigger>
          <TabsTrigger value="withdraw">需求撤单</TabsTrigger>
          <TabsTrigger value="tutor-withdraw">学长下架</TabsTrigger>
          <TabsTrigger value="tutors">待审资料</TabsTrigger>
          <TabsTrigger value="student-id">
            学生证审核
            {stats.pendingStudentIds > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00BE6E] px-1 text-[10px] font-bold text-white">
                {stats.pendingStudentIds > 99 ? "99+" : stats.pendingStudentIds}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="org-cert">
            机构认证
            {stats.pendingOrgCerts > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00BE6E] px-1 text-[10px] font-bold text-white">
                {stats.pendingOrgCerts > 99 ? "99+" : stats.pendingOrgCerts}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="requests">待审需求</TabsTrigger>
          <TabsTrigger value="unlock">解锁申请</TabsTrigger>
          <TabsTrigger value="announcements">平台公告</TabsTrigger>
        </TabsList>

        <TabsContent value="platform" className="mt-6">
          <CsCollectWorkbench />
        </TabsContent>

        <TabsContent value="withdraw" className="mt-6">
          <AdminRequestsWithdrawPanel />
        </TabsContent>

        <TabsContent value="tutor-withdraw" className="mt-6">
          <AdminTutorsWithdrawPanel />
        </TabsContent>

        <TabsContent value="tutors" className="mt-6 space-y-3">
          {pendingTutors.map((t) => (
            <AdminReviewListCard
              key={t.id}
              title={`${t.name} · ${t.school}`}
              subtitle={`${t.subjects.join("、")} · ¥${t.hourly_rate}/时`}
              onClick={() =>
                setReviewSheet({
                  type: "tutor",
                  id: t.id,
                  title: `${t.name} · ${t.school}`,
                  subtitle: `${t.subjects.join("、")} · ¥${t.hourly_rate}/时`,
                })
              }
            />
          ))}
          {pendingTutors.length === 0 && <p className="text-gray-500">暂无待审家教</p>}
          <AdminPager page={tutorPage} onPageChange={setTutorPage} hasMore={pendingTutors.length >= ADMIN_PAGE_SIZE} />
        </TabsContent>

        <TabsContent value="student-id" className="mt-6 space-y-3">
          <p className="text-sm text-gray-500 mb-2">
            学生上传学生证后在此审核；与「待审资料」分开，已通过简历的学生也会出现在此列表。
          </p>
          {pendingStudentVerifications.map((t) => (
            <AdminReviewListCard
              key={t.id}
              title={`${t.name} · ${t.school}`}
              subtitle={`${t.subjects?.join("、") ?? "—"} · 待认证学校`}
              meta={
                t.student_id_number
                  ? `学号 ${t.student_id_number} · 已上传学生证，点击查看证件图`
                  : "已上传学生证，点击查看证件图"
              }
              onClick={() =>
                setReviewSheet({
                  type: "student_verification",
                  id: t.id,
                  title: `${t.name} · ${t.school}`,
                  subtitle: "学生证学校认证",
                })
              }
            />
          ))}
          {pendingStudentVerifications.length === 0 && (
            <p className="text-gray-500">暂无待审学生证</p>
          )}
          <AdminPager
            page={studentIdPage}
            onPageChange={setStudentIdPage}
            hasMore={pendingStudentVerifications.length >= ADMIN_PAGE_SIZE}
          />
        </TabsContent>

        <TabsContent value="org-cert" className="mt-6 space-y-3">
          <p className="text-sm text-gray-500 mb-2">
            家长注册时选填机构认证，需核对营业执照与盖章授权书。
          </p>
          {pendingOrgCertifications.map((p) => (
            <AdminReviewListCard
              key={p.id}
              title={p.org_name || p.display_name || "机构认证"}
              subtitle={p.display_name ? `家长：${p.display_name}` : undefined}
              meta={
                p.org_cert_submitted_at
                  ? `提交于 ${new Date(p.org_cert_submitted_at).toLocaleString("zh-CN")}`
                  : p.phone
                    ? `手机 ${p.phone}`
                    : undefined
              }
              onClick={() =>
                setReviewSheet({
                  type: "org_verification",
                  id: p.id,
                  title: p.org_name || p.display_name || "机构认证",
                  subtitle: "机构认证审核",
                })
              }
            />
          ))}
          {pendingOrgCertifications.length === 0 && (
            <p className="text-gray-500">暂无待审机构认证</p>
          )}
          <AdminPager
            page={orgCertPage}
            onPageChange={setOrgCertPage}
            hasMore={pendingOrgCertifications.length >= ADMIN_PAGE_SIZE}
          />
        </TabsContent>

        <TabsContent value="requests" className="mt-6 space-y-3">
          {pendingRequests.map((r) => (
            <AdminReviewListCard
              key={r.id}
              title={`${r.subject} · ${r.grade}`}
              subtitle={r.region}
              meta={r.description}
              onClick={() =>
                setReviewSheet({
                  type: "request",
                  id: r.id,
                  title: `${r.subject} · ${r.grade}`,
                  subtitle: r.region,
                })
              }
            />
          ))}
          {pendingRequests.length === 0 && <p className="text-gray-500">暂无待审需求</p>}
          <AdminPager page={requestPage} onPageChange={setRequestPage} hasMore={pendingRequests.length >= ADMIN_PAGE_SIZE} />
        </TabsContent>

        <TabsContent value="unlock" className="mt-6 space-y-4">
          {unlockList.map((u) => (
            <Box key={u.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-4">
              <Box>
                <p className="font-semibold">解锁申请</p>
                <Badge variant="gray" className="mt-1">待审核</Badge>
              </Box>
              <Box className="flex w-full gap-2 sm:w-auto sm:shrink-0">
                <Button className="min-h-[40px] flex-1 sm:flex-none" size="sm" variant="boss" onClick={() => reviewUnlock(u.id, "approved")}>
                  批准
                </Button>
                <Button className="min-h-[40px] flex-1 sm:flex-none" size="sm" variant="outline" onClick={() => reviewUnlock(u.id, "rejected")}>
                  拒绝
                </Button>
              </Box>
            </Box>
          ))}
          {unlockList.length === 0 && <p className="text-gray-500">暂无解锁申请</p>}
          <AdminPager page={unlockPage} onPageChange={setUnlockPage} hasMore={unlockList.length >= ADMIN_PAGE_SIZE} />
        </TabsContent>

        <TabsContent value="announcements" className="mt-6">
          <AdminAnnouncementsPanel />
        </TabsContent>
      </Tabs>

      <AdminReviewSheet
        open={!!reviewSheet}
        onOpenChange={(open) => !open && setReviewSheet(null)}
        type={reviewSheet?.type ?? "tutor"}
        itemId={reviewSheet?.id ?? null}
        summaryTitle={reviewSheet?.title}
        summarySubtitle={reviewSheet?.subtitle}
        onReviewed={() => void load()}
      />
    </Box>
  );
}

function AdminPager({
  page,
  onPageChange,
  hasMore,
}: {
  page: number;
  onPageChange: (p: number) => void;
  hasMore: boolean;
}) {
  if (page <= 1 && !hasMore) return null;
  return (
    <Box className="flex justify-center gap-3 pt-2">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        上一页
      </Button>
      <span className="text-sm text-gray-500 self-center">第 {page} 页</span>
      <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => onPageChange(page + 1)}>
        下一页
      </Button>
    </Box>
  );
}
