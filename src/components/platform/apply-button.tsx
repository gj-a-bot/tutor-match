"use client";

import { useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Box } from "@/components/ui/box";

interface ApplyButtonProps {
  requestId: string;
  tutorProfileId: string;
}

export function ApplyButton({ requestId, tutorProfileId }: ApplyButtonProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          tutorProfileId,
          coverMessage: message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "投递失败");
        setLoading(false);
        return;
      }
      setDone(true);
      setOpen(false);
    } catch {
      setError("网络错误");
    }
    setLoading(false);
  };

  if (done) {
    return <p className="text-sm text-[#00A35C]">已投递，请等待平台与家长反馈</p>;
  }

  return (
    <div>
      {!open ? (
        <Button variant="boss" size="lg" onClick={() => setOpen(true)}>
          <Send className="mr-2 h-5 w-5" />
          投递简历
        </Button>
      ) : (
        <div className="space-y-3 rounded-xl border bg-boss-light p-4">
          <Textarea
            placeholder="简要介绍您的学习方向与可配合时间（请勿留联系方式）"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
          />
          <div className="flex gap-2">
            <Button variant="boss" onClick={submit} disabled={loading}>
              {loading ? "提交中…" : "确认投递"}
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
          </div>
        </div>
      )}
      {error && (
        <Box className="mt-2">
          <p className="text-sm text-destructive">{error}</p>
          {(error.includes("简历") || error.includes("审核")) && (
            <Link href="/tutor/edit" className="mt-1 inline-block text-sm text-[#00A35C] hover:underline">
              {error.includes("审核中") ? "查看简历状态" : "去填写简历"}
            </Link>
          )}
        </Box>
      )}
    </div>
  );
}
