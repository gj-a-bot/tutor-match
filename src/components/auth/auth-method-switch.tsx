"use client";

import { cn } from "@/lib/utils";

export type AuthMethod = "phone" | "email";

interface AuthMethodSwitchProps {
  method: AuthMethod;
  onChange: (method: AuthMethod) => void;
  className?: string;
}

/** 手机号（默认） / 邮箱旧账号 切换 */
export function AuthMethodSwitch({ method, onChange, className }: AuthMethodSwitchProps) {
  return (
    <div
      className={cn(
        "flex rounded-xl bg-gray-100/90 p-1",
        className
      )}
      role="tablist"
      aria-label="登录方式"
    >
      <button
        type="button"
        role="tab"
        aria-selected={method === "phone"}
        onClick={() => onChange("phone")}
        className={cn(
          "flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all",
          method === "phone"
            ? "bg-white text-[#00A35C] shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        )}
      >
        手机号
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={method === "email"}
        onClick={() => onChange("email")}
        className={cn(
          "flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all",
          method === "email"
            ? "bg-white text-[#00A35C] shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        )}
      >
        邮箱（旧账号）
      </button>
    </div>
  );
}
