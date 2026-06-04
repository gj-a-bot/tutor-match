import { SiteLogo } from "@/components/layout/site-logo";

/**
 * 纯静态欢迎壳：不依赖 Supabase / API，用于 loading 与冷启动占位。
 * 与移动端首页 Hero 视觉一致，避免白屏。
 */
export function HomeStaticWelcomeShell() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#f5f5f5] pb-24 md:pb-8">
      <header className="sticky top-0 z-40 border-b border-[#F9A825]/25 bg-gradient-to-b from-[#FFE082]/95 via-[#FFD54F]/92 to-[#FFD54F]/88 px-3 py-2 backdrop-blur-md safe-area-pt md:hidden">
        <div className="flex items-center justify-between gap-2">
          <SiteLogo size="mobile" priority />
          <div className="h-7 w-14 animate-pulse rounded-full bg-white/70" />
        </div>
      </header>

      <div className="page-container !py-0 md:!py-6">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-3 pt-2.5 md:px-0 md:pt-0">
          <section className="overflow-hidden rounded-2xl border border-[#FDC816]/40 shadow-sm md:rounded-2xl md:bg-gradient-to-br md:from-[#FFE082] md:via-[#FFD54F] md:to-[#FFCA28] md:p-8 md:shadow-md">
            <div className="bg-[#FDC816] p-3 md:bg-transparent md:p-0">
              <h1 className="text-[17px] font-black leading-[1.2] text-[#1a1a1a] md:text-3xl">
                找大学生家教
                <span className="md:block">像叫网约车一样省心</span>
              </h1>
              <p className="mt-1.5 text-[10px] leading-snug text-[#5c4d00] md:mt-2 md:text-gray-700 md:text-base">
                大学生一对一辅导 · 平台审核 · 客服撮合
              </p>
              <p className="mt-3 text-[11px] text-[#5c4d00]/80 md:mt-4 md:text-sm text-gray-600">
                正在为你准备内容…
              </p>
              <div className="mt-4 h-10 w-full max-w-xl animate-pulse rounded-full bg-white/80 md:mt-6" />
            </div>
          </section>

          <div className="space-y-2.5 md:space-y-4">
            <div className="h-24 animate-pulse rounded-2xl bg-white/90 md:h-28" />
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-white/80 md:h-24" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
