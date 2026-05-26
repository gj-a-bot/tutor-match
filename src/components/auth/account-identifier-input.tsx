"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { normalizePhone } from "@/lib/auth/phone-auth";

export interface AccountIdentifierInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 手机号 / 邮箱双模式输入：
 * - 不含 @：仅数字，最多 11 位（手机号）
 * - 含 @：按邮箱输入
 */
export function AccountIdentifierInput({
  id,
  value,
  onChange,
  disabled,
  className,
}: AccountIdentifierInputProps) {
  const isEmail = value.includes("@");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw.includes("@")) {
      onChange(raw.replace(/\s/g, ""));
      return;
    }
    onChange(normalizePhone(raw).slice(0, 11));
  };

  const wrapperClass = cn(
    "flex h-12 items-center gap-2 rounded-xl border border-gray-200/80 bg-[#f7f7f7] px-4 transition-shadow",
    "focus-within:border-[#00BE6E]/40 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00BE6E]/20",
    disabled && "opacity-60",
    className
  );

  if (isEmail) {
    return (
      <div className={wrapperClass}>
        <input
          id={id}
          type="email"
          inputMode="email"
          autoComplete="email"
          disabled={disabled}
          value={value}
          onChange={handleChange}
          placeholder="you@example.com"
          className="min-w-0 flex-1 bg-transparent text-base text-[#1a1a1a] outline-none placeholder:text-gray-400"
        />
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      <span className="shrink-0 text-sm font-medium text-gray-500">+86</span>
      <span className="h-4 w-px shrink-0 bg-gray-200" aria-hidden />
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        disabled={disabled}
        value={value}
        onChange={handleChange}
        placeholder="11 位手机号"
        maxLength={11}
        className="min-w-0 flex-1 bg-transparent text-base text-[#1a1a1a] outline-none placeholder:text-gray-400"
      />
    </div>
  );
}
