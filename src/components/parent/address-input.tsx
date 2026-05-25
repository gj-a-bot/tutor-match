"use client";

import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddressInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/** 类似美团地址填写的多行地址输入 */
export function AddressInput({
  value,
  onChange,
  disabled,
  className,
}: AddressInputProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm focus-within:border-[#00BE6E] focus-within:ring-2 focus-within:ring-[#00BE6E]/20",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/80 px-3 py-2.5">
        <MapPin className="h-5 w-5 shrink-0 text-[#00BE6E]" />
        <span className="text-sm font-medium text-[#1a1a1a]">上课地点</span>
      </div>
      <textarea
        required
        rows={3}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="请填写详细地址，例如：&#10;贵州省贵阳市观山湖区 XX 路 XX 小区 X 栋&#10;可补充门牌号、附近地标，方便大学生上门"
        className="w-full resize-none border-0 bg-transparent px-3 py-3 text-base leading-relaxed text-[#1a1a1a] placeholder:text-gray-400 focus:outline-none min-h-[88px]"
      />
      <p className="px-3 pb-2.5 text-[11px] text-gray-400">
        线下辅导请尽量写清区县与小区；线上请注明「线上授课」
      </p>
    </div>
  );
}
