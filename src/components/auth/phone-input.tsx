"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { normalizePhone } from "@/lib/auth/phone-auth";

export interface PhoneInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  autoComplete?: string;
}

/** 微信风格手机号输入：自动过滤空格与非数字 */
export function PhoneInput({
  id,
  value,
  onChange,
  placeholder = "请输入手机号",
  disabled,
  className,
  autoComplete = "tel",
}: PhoneInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = normalizePhone(e.target.value).slice(0, 11);
    onChange(digits);
  };

  return (
    <div
      className={cn(
        "flex h-12 items-center gap-2 rounded-xl border border-gray-200/80 bg-[#f7f7f7] px-4 transition-shadow",
        "focus-within:border-[#00BE6E]/40 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00BE6E]/20",
        disabled && "opacity-60",
        className
      )}
    >
      <span className="shrink-0 text-sm font-medium text-gray-500">+86</span>
      <span className="h-4 w-px shrink-0 bg-gray-200" aria-hidden />
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete={autoComplete}
        disabled={disabled}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        maxLength={11}
        className="min-w-0 flex-1 bg-transparent text-base text-[#1a1a1a] outline-none placeholder:text-gray-400"
      />
    </div>
  );
}
