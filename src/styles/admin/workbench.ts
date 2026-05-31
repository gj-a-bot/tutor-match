import { cn } from "@/lib/utils";

export const wb = {
  section: "space-y-8",
  sectionTitle: "mb-3 font-semibold text-boss-dark",
  hint: "mb-4 text-xs text-gray-500 leading-relaxed",
  ticket: "rounded-xl border bg-white p-4 shadow-card",
  ticketVip: "rounded-xl border-2 border-amber-200 bg-amber-50/30 p-4 shadow-card",
  collectBar: "mt-3 rounded-xl border border-[#00BE6E]/20 bg-[#F6FFFB] p-3",
  block: "rounded-lg border bg-gray-50 p-3 sm:col-span-2",
  blockParent: "rounded-lg border border-[#E8FFF3] bg-[#E8FFF3]/40 p-3 sm:col-span-2",
  warn: "rounded-lg border border-amber-200 bg-amber-50 p-3 sm:col-span-2 text-sm text-amber-800",
  danger: "rounded-lg border border-red-200 bg-red-50 p-3 sm:col-span-2 text-sm text-red-800",
  metaGrid: "mt-3 grid gap-2 sm:grid-cols-2",
  orderList: "divide-y rounded-xl border bg-white",
  orderRow: "flex flex-wrap items-center justify-between gap-2 p-4",
  toolbarSticky: "shrink-0 border-b bg-white px-3 py-3",
  toolbarInner: "rounded-2xl border border-[#00BE6E]/25 bg-[#F6FFFB] p-3",
} as const;

export function wbCn(...parts: Array<string | false | null | undefined>) {
  return cn(...parts);
}
