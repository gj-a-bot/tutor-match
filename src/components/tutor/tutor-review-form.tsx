"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function TutorReviewForm({
  tutorUserId,
  tutorProfileId,
}: {
  tutorUserId: string;
  tutorProfileId: string;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [orderId, setOrderId] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const submit = async () => {
    if (!orderId.trim()) {
      setMsg("请填写已完成订单号");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/tutor-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderId.trim(),
          tutorUserId,
          tutorProfileId,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "提交失败");
      } else {
        setMsg("感谢评价");
      }
    } catch {
      setMsg("网络错误");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <p className="text-sm font-medium">发表评价</p>
      <input
        className="w-full rounded-lg border px-3 py-2 text-sm"
        placeholder="订单 ID（完成订单后由客服提供或在我的订单中查看）"
        value={orderId}
        onChange={(e) => setOrderId(e.target.value)}
      />
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={`text-lg ${n <= rating ? "text-amber-400" : "text-gray-300"}`}
            onClick={() => setRating(n)}
          >
            ★
          </button>
        ))}
      </div>
      <Textarea
        placeholder="选填评价内容"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
      />
      <Button variant="boss" size="sm" onClick={submit} disabled={loading}>
        {loading ? "提交中…" : "提交评价"}
      </Button>
      {msg && <p className="text-xs text-gray-500">{msg}</p>}
    </div>
  );
}
