"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { ADMIN_PAGE_SIZE } from "@/lib/constants/pagination";
import type { TutorProfile } from "@/types/database";

export function AdminTutorsWithdrawPanel() {
  const [tutors, setTutors] = useState<TutorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [showWithdrawn, setShowWithdrawn] = useState(false);
  const [q, setQ] = useState("");
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      withdrawn: showWithdrawn ? "1" : "0",
    });
    if (q.trim()) params.set("q", q.trim());

    const res = await fetch(`/api/admin/tutors?${params}`);
    if (!res.ok) {
      setTutors([]);
      setLoading(false);
      return;
    }
    const data = await res.json();
    setTutors(data.tutors ?? []);
    setHasMore(Boolean(data.hasMore));
    setLoading(false);
  }, [page, showWithdrawn, q]);

  useEffect(() => {
    load();
  }, [load]);

  const withdraw = async (id: string) => {
    if (
      !confirm(
        "确认下架该学长？将从首页和「找学长」列表移除，家长无法再选到他。本人仍可登录查看自己的资料。"
      )
    ) {
      return;
    }
    setWithdrawingId(id);
    const res = await fetch(`/api/admin/tutors/${id}/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: noteById[id] || "" }),
    });
    setWithdrawingId(null);
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "下架失败");
      return;
    }
    alert("已下架");
    load();
  };

  return (
    <Box>
      <p className="mb-4 text-sm text-gray-500">
        适用于学长注册后不再接单、担心被家长选中的情况。下架后不在首页和找学长页展示，数据仍保留在后台；待审投递会自动拒绝。
      </p>

      <Box className="mb-4 flex flex-wrap gap-2">
        <Input
          placeholder="搜索姓名、学校…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs min-h-[40px]"
        />
        <Button variant="outline" size="sm" onClick={() => { setPage(1); load(); }}>
          搜索
        </Button>
        <Button
          variant={showWithdrawn ? "boss" : "outline"}
          size="sm"
          onClick={() => {
            setShowWithdrawn((v) => !v);
            setPage(1);
          }}
        >
          {showWithdrawn ? "查看在架学长" : "查看已下架"}
        </Button>
      </Box>

      {loading ? (
        <p className="text-sm text-gray-400">加载中…</p>
      ) : tutors.length === 0 ? (
        <p className="text-sm text-gray-400">
          {showWithdrawn ? "暂无已下架记录" : "暂无在架学长"}
        </p>
      ) : (
        <Box className="space-y-3">
          {tutors.map((t) => (
            <Box
              key={t.id}
              className={`rounded-xl border p-4 ${showWithdrawn ? "bg-gray-50 opacity-80" : "bg-white"}`}
            >
              <Box className="flex flex-wrap items-start justify-between gap-2">
                <Box className="min-w-0">
                  <Box className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-boss-dark">
                      {t.name} · {t.school}
                    </span>
                    {showWithdrawn && <Badge variant="gray">已下架</Badge>}
                  </Box>
                  <p className="mt-1 text-sm text-gray-500">
                    {t.subjects?.join("、") ?? "—"} · ¥{t.hourly_rate}/时
                  </p>
                  {t.admin_withdraw_note && (
                    <p className="mt-2 text-xs text-amber-700">
                      下架备注：{t.admin_withdraw_note}
                    </p>
                  )}
                </Box>
                {!showWithdrawn && (
                  <Box className="flex w-full flex-col gap-2 sm:w-56">
                    <Input
                      placeholder="下架备注（选填）"
                      value={noteById[t.id] ?? ""}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      className="min-h-[36px] text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      disabled={withdrawingId === t.id}
                      onClick={() => withdraw(t.id)}
                    >
                      {withdrawingId === t.id ? "处理中…" : "下架学长"}
                    </Button>
                  </Box>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {(page > 1 || hasMore) && (
        <Box className="mt-4 flex justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            上一页
          </Button>
          <span className="self-center text-sm text-gray-500">第 {page} 页</span>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasMore}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </Button>
        </Box>
      )}
    </Box>
  );
}
