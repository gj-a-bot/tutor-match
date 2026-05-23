"use client";

import { useEffect, useState } from "react";
import { Headphones, CheckCircle2, Users } from "lucide-react";
import { safeFetchJson } from "@/lib/api/request";

interface Stats {
  pendingToday: number;
  dealsToday: number;
  onlineUsers: number;
}

export function CsStatsBar() {
  const [stats, setStats] = useState<Stats>({
    pendingToday: 0,
    dealsToday: 0,
    onlineUsers: 0,
  });

  useEffect(() => {
    const load = async () => {
      const { data } = await safeFetchJson<Stats>("/api/admin/support/stats", undefined, {
        label: "加载统计",
        timeoutMs: 8000,
      });
      if (data) setStats(data);
    };
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30000);
    return () => clearInterval(t);
  }, []);

  const items = [
    {
      label: "待处理",
      value: stats.pendingToday,
      icon: Headphones,
      color: "text-[#00BE6E]",
      bg: "bg-[#E8FFF3]",
    },
    {
      label: "今日成交",
      value: stats.dealsToday,
      icon: CheckCircle2,
      color: "text-[#F9A825]",
      bg: "bg-[#FFF8E1]",
    },
    {
      label: "当前活跃",
      value: stats.onlineUsers,
      icon: Users,
      color: "text-[#00838F]",
      bg: "bg-[#E0F7FA]",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 border-b bg-white px-3 py-2.5 sm:gap-3 sm:px-4">
      {items.map((item) => (
        <div
          key={item.label}
          className={`flex items-center gap-2 rounded-xl px-2.5 py-2 shadow-sm ${item.bg} sm:px-3`}
        >
          <item.icon className={`h-4 w-4 shrink-0 ${item.color}`} />
          <div className="min-w-0">
            <p className="text-[10px] text-gray-500 sm:text-xs">{item.label}</p>
            <p className={`text-base font-bold leading-tight sm:text-lg ${item.color}`}>
              {item.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
