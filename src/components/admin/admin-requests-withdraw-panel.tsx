"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";
import { ADMIN_PAGE_SIZE } from "@/lib/constants/pagination";
import type { ParentRequest } from "@/types/database";

export function AdminRequestsWithdrawPanel() {
  const [requests, setRequests] = useState<ParentRequest[]>([]);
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

    const res = await fetch(`/api/admin/requests?${params}`);
    if (!res.ok) {
      setRequests([]);
      setLoading(false);
      return;
    }
    const data = await res.json();
    setRequests(data.requests ?? []);
    setHasMore(Boolean(data.hasMore));
    setLoading(false);
  }, [page, showWithdrawn, q]);

  useEffect(() => {
    load();
  }, [load]);

  const withdraw = async (id: string) => {
    if (
      !confirm(
        "确认撤单？该需求将从「找需求」等公开列表下架，关联进行中的订单将一并撤销。"
      )
    ) {
      return;
    }
    setWithdrawingId(id);
    const res = await fetch(`/api/admin/requests/${id}/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: noteById[id] || "" }),
    });
    setWithdrawingId(null);
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "撤单失败");
      return;
    }
    alert("已撤单下架");
    load();
  };

  return (
    <Box>
      <p className="mb-4 text-sm text-gray-500">
        撤单后需求不再在找需求页展示，数据仍保留在后台供追溯。进行中的学长接单数会自动回滚。
      </p>

      <Box className="mb-4 flex flex-wrap gap-2">
        <Input
          placeholder="搜索科目、年级…"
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
          {showWithdrawn ? "查看在架需求" : "查看已撤单"}
        </Button>
      </Box>

      {loading ? (
        <p className="text-sm text-gray-400">加载中…</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-gray-400">
          {showWithdrawn ? "暂无已撤单记录" : "暂无在架需求"}
        </p>
      ) : (
        <Box className="space-y-3">
          {requests.map((r) => (
            <Box
              key={r.id}
              className={`rounded-xl border p-4 ${showWithdrawn ? "bg-gray-50 opacity-80" : "bg-white"}`}
            >
              <Box className="flex flex-wrap items-start justify-between gap-2">
                <Box className="min-w-0">
                  <Box className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-boss-dark">
                      {r.subject} · {r.grade}
                    </span>
                    <RequestLifecycleBadge lifecycle={r.lifecycle_status} compact />
                    {showWithdrawn && (
                      <Badge variant="gray">已撤单</Badge>
                    )}
                  </Box>
                  <p className="mt-1 text-sm text-gray-500">{r.region}</p>
                  <p className="mt-1 text-xs text-gray-400 line-clamp-2">{r.description}</p>
                  {r.admin_withdraw_note && (
                    <p className="mt-2 text-xs text-amber-700">
                      撤单备注：{r.admin_withdraw_note}
                    </p>
                  )}
                </Box>
                {!showWithdrawn && (
                  <Box className="flex w-full flex-col gap-2 sm:w-56">
                    <Input
                      placeholder="撤单备注（选填）"
                      value={noteById[r.id] ?? ""}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      className="min-h-[36px] text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      disabled={withdrawingId === r.id}
                      onClick={() => withdraw(r.id)}
                    >
                      {withdrawingId === r.id ? "处理中…" : "撤单下架"}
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
