import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(rate: number) {
  return `¥${rate}/小时`;
}

export function formatBudget(min?: number | null, max?: number | null) {
  if (min && max) return `¥${min}-${max}/小时`;
  if (min) return `¥${min}起/小时`;
  if (max) return `最高¥${max}/小时`;
  return "面议";
}
