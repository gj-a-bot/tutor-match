"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import type { ParentRequest, TutorProfile } from "@/types/database";
import { Loader2, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ReviewType = "tutor" | "request" | "student_verification" | "org_verification";

interface AdminContact {
  email?: string | null;
  phone?: string | null;
  wechat?: string | null;
  qq?: string | null;
  displayName?: string | null;
}

interface TutorDetailPayload {
  tutor: TutorProfile;
  contact: AdminContact | null;
  studentIdPreviewUrl: string | null;
  certificatePreviewUrls: string[];
}

interface RequestDetailPayload {
  request: ParentRequest;
  contact: AdminContact | null;
}

interface OrgCertDetailPayload {
  profile: {
    id: string;
    display_name: string | null;
    org_name: string | null;
    org_cert_submitted_at: string | null;
  };
  contact: AdminContact | null;
  licensePreviewUrl: string | null;
  authorizationPreviewUrl: string | null;
  licenseIsPdf?: boolean;
  authorizationIsPdf?: boolean;
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value?.trim()) return null;
  return (
    <Box className="flex gap-2 py-1.5 text-sm">
      <span className="shrink-0 text-gray-500 w-[4.5rem]">{label}</span>
      <span className="min-w-0 flex-1 text-[#1a1a1a] break-words">{value}</span>
    </Box>
  );
}

function ContactBlock({ contact }: { contact: AdminContact | null }) {
  if (!contact) return null;
  return (
    <Box className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3">
      <p className="text-xs font-semibold text-amber-900 mb-2">联系方式（仅管理员可见）</p>
      <DetailRow label="邮箱" value={contact.email} />
      <DetailRow label="手机" value={contact.phone} />
      <DetailRow label="微信" value={contact.wechat} />
      <DetailRow label="QQ" value={contact.qq} />
    </Box>
  );
}

function OrgDocPreview({
  label,
  url,
  isPdf,
}: {
  label: string;
  url: string | null;
  isPdf?: boolean;
}) {
  if (!url) {
    return (
      <p className="text-sm text-gray-400 rounded-2xl border border-dashed p-4 text-center">
        无法预览{label}
      </p>
    );
  }
  if (isPdf) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-2xl border bg-gray-50 px-4 py-8 text-sm font-medium text-[#00A35C] hover:bg-gray-100"
      >
        点击查看 PDF（{label}）
      </a>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block overflow-hidden rounded-2xl border bg-gray-50"
    >
      <img src={url} alt={label} className="max-h-64 w-full object-contain" />
    </a>
  );
}

function formatBudget(min: number | null, max: number | null) {
  if (min != null && max != null) return `¥${min} - ¥${max}/时`;
  if (min != null) return `¥${min}/时起`;
  if (max != null) return `最高 ¥${max}/时`;
  return "面议";
}

export function AdminReviewSheet({
  open,
  onOpenChange,
  type,
  itemId,
  summaryTitle,
  summarySubtitle,
  onReviewed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ReviewType;
  itemId: string | null;
  summaryTitle?: string;
  summarySubtitle?: string;
  onReviewed: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [acting, setActing] = useState(false);
  const [tutorDetail, setTutorDetail] = useState<TutorDetailPayload | null>(null);
  const [requestDetail, setRequestDetail] = useState<RequestDetailPayload | null>(null);
  const [orgDetail, setOrgDetail] = useState<OrgCertDetailPayload | null>(null);

  const load = useCallback(async () => {
    if (!itemId || !open) return;
    setLoading(true);
    setError("");
    setTutorDetail(null);
    setRequestDetail(null);
    setOrgDetail(null);
    try {
      const url =
        type === "org_verification"
          ? `/api/admin/review/org/${itemId}`
          : type === "tutor" || type === "student_verification"
            ? `/api/admin/review/tutor/${itemId}`
            : `/api/admin/review/request/${itemId}`;
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "加载失败");
        setLoading(false);
        return;
      }
      if (type === "org_verification") {
        setOrgDetail(data as OrgCertDetailPayload);
      } else if (type === "tutor" || type === "student_verification") {
        setTutorDetail(data as TutorDetailPayload);
      } else setRequestDetail(data as RequestDetailPayload);
    } catch {
      setError("网络错误");
    }
    setLoading(false);
  }, [itemId, open, type]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (action: "approved" | "rejected") => {
    if (!itemId) return;
    setActing(true);
    const endpoint =
      type === "student_verification"
        ? "/api/admin/student-verification"
        : type === "org_verification"
          ? "/api/admin/org-verification"
          : "/api/admin/approve";
    const body =
      type === "student_verification" || type === "org_verification"
        ? { id: itemId, action }
        : { type: type === "tutor" ? "tutor" : "request", id: itemId, action };
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setActing(false);
    onOpenChange(false);
    onReviewed();
  };

  const isStudentVerification = type === "student_verification";
  const isOrgVerification = type === "org_verification";

  const t = tutorDetail?.tutor;
  const r = requestDetail?.request;
  const org = orgDetail?.profile;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        sheet
        className={cn(
          "flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0",
          "rounded-t-[1.25rem] border-0 shadow-[0_-8px_40px_rgba(0,0,0,0.12)]"
        )}
      >
        <Box className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-gray-200" />
        <DialogHeader className="shrink-0 border-b px-4 pb-3 pt-2">
          <DialogTitle className="text-base pr-6">
            {isOrgVerification
              ? "审核机构认证"
              : isStudentVerification
                ? "审核学生证"
                : type === "tutor"
                  ? "审核学习伙伴资料"
                  : "审核家长需求"}
          </DialogTitle>
          {summaryTitle && (
            <p className="text-sm font-medium text-[#1a1a1a] truncate">{summaryTitle}</p>
          )}
          {summarySubtitle && (
            <p className="text-xs text-gray-500 truncate">{summarySubtitle}</p>
          )}
        </DialogHeader>

        <Box className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 pb-28">
          {loading && (
            <Box className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              加载详情…
            </Box>
          )}
          {error && (
            <Box className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</Box>
          )}

          {!loading && !error && isOrgVerification && org && (
            <Box className="space-y-4">
              <Box className="rounded-2xl border bg-gray-50/80 p-3 space-y-0">
                <DetailRow label="家长" value={org.display_name} />
                <DetailRow label="机构" value={org.org_name} />
                <DetailRow
                  label="提交时间"
                  value={
                    org.org_cert_submitted_at
                      ? new Date(org.org_cert_submitted_at).toLocaleString("zh-CN")
                      : null
                  }
                />
              </Box>

              <Box>
                <p className="text-xs font-semibold text-gray-500 mb-2">营业执照</p>
                <OrgDocPreview
                  label="营业执照"
                  url={orgDetail?.licensePreviewUrl ?? null}
                  isPdf={orgDetail?.licenseIsPdf}
                />
              </Box>

              <Box>
                <p className="text-xs font-semibold text-gray-500 mb-2">授权委托书</p>
                <OrgDocPreview
                  label="授权委托书"
                  url={orgDetail?.authorizationPreviewUrl ?? null}
                  isPdf={orgDetail?.authorizationIsPdf}
                />
              </Box>

              <ContactBlock contact={orgDetail?.contact ?? null} />
            </Box>
          )}

          {!loading && !error && (type === "tutor" || isStudentVerification) && t && (
            <Box className="space-y-4">
              <Box className="flex items-center gap-3">
                {t.avatar_url ? (
                  <Image
                    src={t.avatar_url}
                    alt=""
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-2xl object-cover bg-gray-100"
                    unoptimized
                  />
                ) : (
                  <Box className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8FFF3] text-lg font-bold text-[#00A35C]">
                    {t.name?.[0] ?? "学"}
                  </Box>
                )}
                <Box className="min-w-0 flex-1">
                  <p className="text-lg font-bold text-[#1a1a1a]">{t.name}</p>
                  <p className="text-sm text-gray-600">
                    {t.school}
                    {t.major ? ` · ${t.major}` : ""}
                    {t.grade ? ` · ${t.grade}` : ""}
                  </p>
                  <Box className="mt-1 flex flex-wrap gap-1">
                    {t.school_verified ? (
                      <Badge className="bg-[#E8FFF3] text-[#00A35C] border-0">学校已认证</Badge>
                    ) : (
                      <Badge variant="gray">待认证</Badge>
                    )}
                    <Badge variant="gray">
                      {TEACHING_MODE_LABELS[t.teaching_mode] ?? t.teaching_mode}
                    </Badge>
                  </Box>
                </Box>
              </Box>

              <Box className="rounded-2xl border bg-gray-50/80 p-3 space-y-0">
                <DetailRow label="学号" value={t.student_id_number} />
                <DetailRow label="擅长科目" value={t.subjects?.join("、")} />
                <DetailRow label="时薪" value={`¥${t.hourly_rate}/时`} />
                <DetailRow label="可配合时间" value={t.available_times} />
                <DetailRow label="服务区域" value={t.regions?.join("、")} />
                {t.tags?.length > 0 && (
                  <Box className="flex flex-wrap gap-1.5 pt-2">
                    {t.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white px-2.5 py-0.5 text-xs text-gray-700 border"
                      >
                        {tag}
                      </span>
                    ))}
                  </Box>
                )}
              </Box>

              {!isStudentVerification && t.bio && (
                <Box>
                  <p className="text-xs font-semibold text-gray-500 mb-1">自我介绍</p>
                  <p className="text-sm text-[#1a1a1a] whitespace-pre-wrap rounded-2xl border p-3 bg-white">
                    {t.bio}
                  </p>
                </Box>
              )}

              {!isStudentVerification && t.experience && (
                <Box>
                  <p className="text-xs font-semibold text-gray-500 mb-1">学习 / 陪伴经验</p>
                  <p className="text-sm text-[#1a1a1a] whitespace-pre-wrap rounded-2xl border p-3 bg-white">
                    {t.experience}
                  </p>
                </Box>
              )}

              <Box>
                <p className="text-xs font-semibold text-gray-500 mb-2">
                  {isStudentVerification ? "学生证（请核对学校与姓名）" : "学生证"}
                </p>
                {tutorDetail?.studentIdPreviewUrl ? (
                  <a
                    href={tutorDetail.studentIdPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block overflow-hidden rounded-2xl border bg-gray-50"
                  >
                    <img
                      src={tutorDetail.studentIdPreviewUrl}
                      alt="学生证"
                      className="max-h-64 w-full object-contain"
                    />
                  </a>
                ) : (
                  <p className="text-sm text-gray-400 rounded-2xl border border-dashed p-4 text-center">
                    未上传学生证
                  </p>
                )}
              </Box>

              {!isStudentVerification &&
                tutorDetail?.certificatePreviewUrls &&
                tutorDetail.certificatePreviewUrls.length > 0 && (
                  <Box>
                    <p className="text-xs font-semibold text-gray-500 mb-2">证书</p>
                    <Box className="grid grid-cols-2 gap-2">
                      {tutorDetail.certificatePreviewUrls.map((url, i) => (
                        <a
                          key={url + i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block overflow-hidden rounded-xl border"
                        >
                          <img src={url} alt="" className="h-28 w-full object-cover" />
                        </a>
                      ))}
                    </Box>
                  </Box>
                )}

              {!isStudentVerification && (
                <ContactBlock contact={tutorDetail?.contact ?? null} />
              )}
            </Box>
          )}

          {!loading && !error && type === "request" && r && (
            <Box className="space-y-4">
              <Box className="rounded-2xl border bg-gray-50/80 p-3">
                <p className="text-lg font-bold text-[#1a1a1a]">
                  {r.subject} · {r.grade}
                </p>
                <DetailRow label="地区" value={r.region} />
                <DetailRow
                  label="授课方式"
                  value={TEACHING_MODE_LABELS[r.teaching_mode] ?? r.teaching_mode}
                />
                <DetailRow label="预算" value={formatBudget(r.budget_min, r.budget_max)} />
                <DetailRow
                  label="每周上课"
                  value={
                    r.lesson_hours != null && Number(r.lesson_hours) > 0
                      ? `每周 ${r.lesson_hours} 小时`
                      : r.lesson_frequency_text ||
                        (r.lesson_frequency != null
                          ? `每周 ${r.lesson_frequency} 次`
                          : null)
                  }
                />
                <DetailRow
                  label="起止日期"
                  value={
                    r.start_date && r.end_date
                      ? `${r.start_date} 至 ${r.end_date}`
                      : r.expected_duration_text ||
                        r.expected_duration ||
                        (r.duration_weeks != null ? `${r.duration_weeks} 周` : null)
                  }
                />
                <DetailRow label="单次时长" value={r.lesson_hours != null ? `${r.lesson_hours} 小时` : null} />
                <DetailRow label="地点" value={r.detailed_address || r.region} />
                <DetailRow label="排课" value={r.schedule} />
                {r.estimated_total_price != null && (
                  <>
                    <DetailRow label="预计总费用" value={`¥${Number(r.estimated_total_price).toFixed(2)}`} />
                    {r.platform_service_fee != null && (
                      <DetailRow
                        label="平台服务费"
                        value={`¥${Number(r.platform_service_fee).toFixed(2)}`}
                      />
                    )}
                    {r.tutor_expected_income != null && (
                      <DetailRow
                        label="老师预计收入"
                        value={`¥${Number(r.tutor_expected_income).toFixed(2)}`}
                      />
                    )}
                  </>
                )}
              </Box>

              <Box>
                <p className="text-xs font-semibold text-gray-500 mb-1">详细需求</p>
                <p className="text-sm text-[#1a1a1a] whitespace-pre-wrap rounded-2xl border p-3 bg-white">
                  {r.description || "（无）"}
                </p>
              </Box>

              <ContactBlock contact={requestDetail?.contact ?? null} />
            </Box>
          )}
        </Box>

        <Box className="shrink-0 border-t bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Box className="mx-auto flex max-w-lg gap-3">
            <Button
              type="button"
              variant="outline"
              className="min-h-[48px] flex-1 rounded-2xl text-base"
              disabled={acting || loading}
              onClick={() => void submit("rejected")}
            >
              {isOrgVerification
                ? "拒绝认证"
                : isStudentVerification
                  ? "拒绝认证"
                  : "拒绝"}
            </Button>
            <Button
              type="button"
              variant="boss"
              className="min-h-[48px] flex-1 rounded-2xl text-base font-semibold"
              disabled={acting || loading}
              onClick={() => void submit("approved")}
            >
              {acting
                ? "处理中…"
                : isOrgVerification
                  ? "通过机构认证"
                  : isStudentVerification
                    ? "通过学校认证"
                    : "通过审核"}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

/** 可点击的待审卡片（移动端优先） */
export function AdminReviewListCard({
  title,
  subtitle,
  meta,
  onClick,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-2xl border bg-white p-4 text-left shadow-card active:scale-[0.99] transition-transform"
    >
      <Box className="flex items-start justify-between gap-2">
        <Box className="min-w-0 flex-1">
          <p className="font-semibold text-[#1a1a1a] truncate">{title}</p>
          {subtitle && <p className="mt-0.5 text-sm text-gray-500 truncate">{subtitle}</p>}
          {meta && <p className="mt-1 text-xs text-gray-400 line-clamp-2">{meta}</p>}
        </Box>
        <ChevronRight className="h-5 w-5 shrink-0 text-gray-300 mt-0.5" />
      </Box>
      <p className="mt-2 text-xs text-[#00A35C] font-medium">点击查看完整资料</p>
    </button>
  );
}
