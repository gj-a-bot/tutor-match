"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MessageCirclePlus, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { safeFetchJson } from "@/lib/api/request";
import { cn } from "@/lib/utils";
import {
  adminSearchPrimaryLabel,
  adminSearchSecondaryLabel,
  type AdminSearchProfile,
} from "@/lib/admin/search-profiles";

interface CsUserPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConversationReady: (conversationId: string) => void;
}

export function CsUserPicker({
  open,
  onOpenChange,
  onConversationReady,
}: CsUserPickerProps) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminSearchProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const reqIdRef = useRef(0);

  const loadUsers = useCallback(async (q: string) => {
    const id = ++reqIdRef.current;
    setSearching(true);
    setError("");

    const path = q.trim()
      ? `/api/admin/users/search?q=${encodeURIComponent(q.trim())}`
      : "/api/admin/users/search?recent=1";

    const { data, error: fetchErr } = await safeFetchJson<{ users: AdminSearchProfile[] }>(
      path,
      undefined,
      { label: "搜索用户", timeoutMs: 20000, retries: 1 }
    );

    if (id !== reqIdRef.current) return;

    setSearching(false);
    if (fetchErr) {
      setError(fetchErr.message);
      setUsers([]);
      return;
    }
    setUsers(data?.users ?? []);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setUsers([]);
      setError("");
      return;
    }
    const delay = query.trim() ? 350 : 0;
    const t = setTimeout(() => {
      void loadUsers(query);
    }, delay);
    return () => clearTimeout(t);
  }, [open, query, loadUsers]);

  const startChat = async (userId: string) => {
    setStartingId(userId);
    setError("");
    const { data, error: postErr } = await safeFetchJson<{
      conversationId: string;
    }>(
      "/api/admin/support/conversations",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      },
      { label: "发起会话", timeoutMs: 25000, retries: 1 }
    );
    setStartingId(null);
    if (postErr || !data?.conversationId) {
      setError(postErr?.message ?? "发起会话失败");
      return;
    }
    onOpenChange(false);
    onConversationReady(data.conversationId);
  };

  const showEmpty = !searching && !error && users.length === 0 && query.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>联系用户</DialogTitle>
          <DialogDescription>
            可搜简历姓名、账号昵称、手机号、学校、微信/QQ、机构名；结果会同时显示手机号与账号昵称，方便核对。
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="姓名 / 昵称 / 手机 / 学校 / 微信…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>
        {error && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-destructive">{error}</p>
            <button
              type="button"
              className="shrink-0 text-xs text-[#00BE6E] underline"
              onClick={() => void loadUsers(query)}
            >
              重试
            </button>
          </div>
        )}
        <div className="max-h-64 overflow-y-auto rounded-lg border">
          {searching && (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-gray-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              加载中…
            </p>
          )}
          {!searching && !query.trim() && users.length > 0 && (
            <p className="border-b bg-gray-50 px-3 py-1.5 text-[11px] text-gray-500">
              最近注册用户（可直接点击联系）
            </p>
          )}
          {showEmpty && (
            <p className="py-8 text-center text-sm text-gray-400">未找到匹配用户</p>
          )}
          {!searching &&
            users.map((u) => {
              const primary = adminSearchPrimaryLabel(u);
              const secondary = adminSearchSecondaryLabel(u);
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={startingId === u.id}
                  className={cn(
                    "flex w-full items-center gap-3 border-b px-3 py-3 text-left last:border-0 hover:bg-gray-50 active:bg-gray-100",
                    startingId === u.id && "opacity-60"
                  )}
                  onClick={() => void startChat(u.id)}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8FFF3] text-sm font-bold text-[#009A59]">
                    {primary.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[#1a1a1a]">{primary}</span>
                    <span className="block truncate text-xs text-gray-500">{secondary}</span>
                  </span>
                  {startingId === u.id ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gray-400" />
                  ) : (
                    <MessageCirclePlus className="h-4 w-4 shrink-0 text-[#00BE6E]" />
                  )}
                </button>
              );
            })}
        </div>
        <Button type="button" variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
          取消
        </Button>
      </DialogContent>
    </Dialog>
  );
}
