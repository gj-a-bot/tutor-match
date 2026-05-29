"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface CsMobileContextPanelProps {
  /** 收起时显示的摘要，如「数学 · 初一 · 待付款」 */
  summary?: string | null;
  children: ReactNode;
  className?: string;
  /** 默认收起，避免挡住聊天输入区 */
  defaultOpen?: boolean;
}

/** 移动端客服：需求/订单/收款条一键折叠 */
export function CsMobileContextPanel({
  summary,
  children,
  className,
  defaultOpen = false,
}: CsMobileContextPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const label = summary?.trim() || "需求与订单信息";

  return (
    <div className={cn("shrink-0 border-b bg-[#f5f6f8] md:hidden", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full min-h-[44px] items-center justify-between gap-2 px-3 py-2.5 text-left active:bg-gray-100"
        aria-expanded={open}
      >
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-gray-700">
          {open ? "收起需求与订单" : label}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-gray-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open ? <div className="max-h-[42vh] overflow-y-auto overscroll-y-contain">{children}</div> : null}
    </div>
  );
}
