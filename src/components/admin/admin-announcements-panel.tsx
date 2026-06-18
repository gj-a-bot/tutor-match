"use client";

import { useCallback, useEffect, useState } from "react";
import { Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { ANNOUNCEMENT_TTL_DAYS } from "@/lib/platform/announcements";
import type { AnnouncementTargetRole } from "@/lib/platform/announcements";

interface AdminAnnouncementRow {
  id: string;
  title: string;
  content: string;
  target_roles: AnnouncementTargetRole[];
  published_at: string;
  expires_at: string;
  read_count: number;
}

const ROLE_LABELS: Record<AnnouncementTargetRole, string> = {
  parent: "家长",
  tutor: "大学生",
};

export function AdminAnnouncementsPanel() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetParent, setTargetParent] = useState(true);
  const [targetTutor, setTargetTutor] = useState(true);
  const [list, setList] = useState<AdminAnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/announcements");
    if (!res.ok) {
      setError("加载公告列表失败");
      setLoading(false);
      return;
    }
    const data = await res.json();
    setList(data.announcements ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePublish = async () => {
    setError("");
    setSuccess("");
    const targetRoles: AnnouncementTargetRole[] = [];
    if (targetParent) targetRoles.push("parent");
    if (targetTutor) targetRoles.push("tutor");

    setSubmitting(true);
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, targetRoles }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "发布失败");
      return;
    }

    setTitle("");
    setContent("");
    setSuccess("公告已发布，目标用户登录后将看到弹窗");
    void load();
  };

  return (
    <Box className="space-y-6">
      <Box className="rounded-xl border bg-white p-4 sm:p-6 shadow-card">
        <div className="mb-4 flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#00BE6E]" />
          <h2 className="text-lg font-semibold text-boss-dark">发布平台公告</h2>
        </div>
        <p className="mb-4 text-sm text-gray-500">
          面向选定用户类型弹出小窗；用户点击「确认收到」后不再显示。未确认的用户将在{" "}
          {ANNOUNCEMENT_TTL_DAYS} 天后自动不再展示。适用于活动通知、重要规则变更等。
        </p>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              标题
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：五一活动 · VIP 会员限时优惠"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#00BE6E] focus:outline-none focus:ring-1 focus:ring-[#00BE6E]"
              maxLength={80}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              正文
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="活动详情、注意事项…"
              rows={5}
              className="w-full resize-y rounded-lg border border-gray-200 px-3 py-2 text-sm leading-relaxed focus:border-[#00BE6E] focus:outline-none focus:ring-1 focus:ring-[#00BE6E]"
              maxLength={2000}
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">接收对象</p>
            <div className="flex flex-wrap gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={targetParent}
                  onChange={(e) => setTargetParent(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-[#00BE6E] focus:ring-[#00BE6E]"
                />
                家长
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={targetTutor}
                  onChange={(e) => setTargetTutor(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-[#00BE6E] focus:ring-[#00BE6E]"
                />
                大学生（学习伙伴）
              </label>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-lg bg-[#E8FFF3] px-3 py-2 text-sm text-[#00A35C]">
              {success}
            </p>
          )}

          <Button
            variant="boss"
            disabled={submitting || !title.trim() || !content.trim()}
            onClick={() => void handlePublish()}
          >
            {submitting ? "发布中…" : "发布公告"}
          </Button>
        </div>
      </Box>

      <Box>
        <h3 className="mb-3 text-base font-semibold text-boss-dark">最近公告</h3>
        {loading ? (
          <p className="text-sm text-gray-400">加载中…</p>
        ) : list.length === 0 ? (
          <p className="text-sm text-gray-500">暂无公告</p>
        ) : (
          <div className="space-y-3">
            {list.map((item) => {
              const expired = new Date(item.expires_at) <= new Date();
              return (
                <Box
                  key={item.id}
                  className="rounded-xl border bg-white p-4 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-boss-dark">{item.title}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600 line-clamp-3">
                        {item.content}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      {item.target_roles.map((r) => (
                        <Badge key={r} variant="gray">
                          {ROLE_LABELS[r]}
                        </Badge>
                      ))}
                      <Badge variant={expired ? "gray" : "green"}>
                        {expired ? "已过期" : "展示中"}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    发布 {formatDate(item.published_at)} · 截止{" "}
                    {formatDate(item.expires_at)} · 已确认 {item.read_count} 人
                  </p>
                </Box>
              );
            })}
          </div>
        )}
      </Box>
    </Box>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
