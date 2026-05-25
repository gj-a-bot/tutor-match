"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  className?: string;
}

export function NumberStepper({
  value,
  onChange,
  min = 1,
  max = 40,
  step = 1,
  unit,
  disabled,
  className,
}: NumberStepperProps) {
  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50/80 px-3 py-2",
        className
      )}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={dec}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#1a1a1a] shadow-sm active:scale-95 disabled:opacity-40"
        aria-label="减少"
      >
        <Minus className="h-5 w-5" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col items-center">
        <span className="text-2xl font-bold tabular-nums text-[#1a1a1a]">{value}</span>
        {unit && <span className="text-xs text-gray-500">{unit}</span>}
      </div>
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={inc}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00BE6E] text-white shadow-sm active:scale-95 disabled:opacity-40"
        aria-label="增加"
      >
        <Plus className="h-5 w-5" />
      </button>
    </div>
  );
}
