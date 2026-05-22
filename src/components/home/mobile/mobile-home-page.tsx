"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  Headphones,
  Zap,
  BookOpen,
  Shield,
  Wallet,
  ChevronRight,
  FileEdit,
  UserCheck,
  Home,
  ClipboardList,
} from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { AuthGatedLink } from "@/components/auth/auth-gated-link";
import { useLoginRequired } from "@/components/auth/login-required-dialog";
import { HomeTutorSlideCard } from "@/components/home/mobile/home-tutor-slide-card";
import { TutorHeroIllustration } from "@/components/home/mobile/tutor-hero-illustration";
import type { ParentRequest, TutorProfile } from "@/types/database";
import type { UserRole } from "@/types/database";

const HOT_TAGS = ["数学", "英语", "考研", "专升本", "编程", "一对一辅导"] as const;

const FLOW_STEPS = [
  { icon: FileEdit, label: "发布需求" },
  { icon: UserCheck, label: "匹配老师" },
  { icon: Home, label: "上门辅导" },
  { icon: Shield, label: "平台保障" },
] as const;

const ADVANTAGES = [
  { icon: Zap, title: "响应快", lines: ["超多大学生在线接单", "最快1天内联系家长"] },
  { icon: BookOpen, title: "科目全", lines: ["小学/初中/高中", "英语/数学/编程/考研"] },
  { icon: Shield, title: "更靠谱", lines: ["客服审核+学校认证", "平台信用体系保障"] },
  { icon: Wallet, title: "更划算", lines: ["比机构便宜30%-50%", "大学生一对一辅导"] },
] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

/** 统一模块顶栏：黄渐变标题区 + 白底内容区 */
function SectionBlock({
  title,
  subtitle,
  children,
  bodyClassName = "bg-white p-3",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#FFE082]/40 shadow-sm">
      <div className="bg-gradient-to-r from-[#FFE082] via-[#FFD54F] to-[#FFECB3] px-3 py-2">
        <h2 className="text-[13px] font-bold leading-tight text-[#1a1a1a]">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-[10px] leading-snug text-[#5c4d00]">{subtitle}</p>
        )}
      </div>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

interface MobileHomePageProps {
  tutors: TutorProfile[];
  requests: ParentRequest[];
  registeredTutorCount: number;
  initialRole: UserRole | null;
}

export function MobileHomePage({
  tutors,
  requests,
  registeredTutorCount,
  initialRole,
}: MobileHomePageProps) {
  const router = useRouter();
  const { openLogin } = useLoginRequired();
  const { user, profile, authLoading } = useUser();
  const [query, setQuery] = useState("");

  const role = profile?.role ?? initialRole;
  const isGuest = !user && !authLoading;
  const isParent = role === "parent" || role === "admin";
  const isTutor = role === "tutor";

  const tutorCount = registeredTutorCount;

  const onSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const q = query.trim();
      const path = q ? `/tutors?q=${encodeURIComponent(q)}` : "/tutors";
      if (isGuest) {
        openLogin(path);
        return;
      }
      router.push(path);
    },
    [query, isGuest, openLogin, router]
  );

  const onHotTag = (tag: string) => {
    const path = `/tutors?q=${encodeURIComponent(tag)}`;
    if (isGuest) {
      openLogin(path);
      return;
    }
    router.push(path);
  };

  const publishHref = "/requests/new";
  const tutorMarketHref = "/requests";

  return (
    <div className="md:hidden pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
      {/* 顶部导航：仅保留客服入口 */}
      <header className="sticky top-0 z-40 border-b border-[#F9A825]/25 bg-gradient-to-b from-[#FFE082]/95 via-[#FFD54F]/92 to-[#FFD54F]/88 px-3 py-2 backdrop-blur-md safe-area-pt">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex min-w-0 items-center gap-1.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1a1a1a] text-xs font-black text-[#FFD54F]">
              教
            </div>
            <span className="truncate text-[15px] font-bold text-[#1a1a1a]">优学家教</span>
          </Link>
          {isGuest ? (
            <Link
              href="/auth/login"
              className="shrink-0 rounded-full bg-[#1a1a1a] px-2.5 py-1 text-[11px] font-semibold text-white active:scale-95"
            >
              登录
            </Link>
          ) : (
            <Link
              href="/messages"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/95 shadow-sm active:scale-95"
              aria-label="联系客服"
            >
              <Headphones className="h-4 w-4 text-[#1a1a1a]" />
            </Link>
          )}
        </div>
      </header>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05 } } }}
        className="space-y-2.5 px-3 pt-2.5"
      >
        {/* Hero：插画仅在标题行，不压住搜索区 */}
        <motion.section variants={fadeUp} className="overflow-hidden rounded-2xl border border-[#FFE082]/40 shadow-sm">
          <div className="bg-gradient-to-br from-[#FFE082] via-[#FFD54F] to-[#FFCA28] p-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h1 className="text-[17px] font-black leading-[1.2] text-[#1a1a1a]">
                  找大学生家教
                  <br />
                  像叫网约车一样省心
                </h1>
                <p className="mt-1.5 text-[10px] leading-snug text-[#5c4d00]">
                  大学生一对一辅导 · 平台审核 · 客服撮合
                </p>
              </div>
              <TutorHeroIllustration className="h-[88px] w-[72px] shrink-0" />
            </div>

            <form onSubmit={onSearch} className="mt-2.5">
              <div className="flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm">
                <Search className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索科目 / 年级 / 城区"
                  className="min-w-0 flex-1 bg-transparent text-[12px] text-[#1a1a1a] outline-none placeholder:text-gray-400"
                />
              </div>
            </form>

            <div className="mt-2 flex gap-1.5 overflow-x-auto scrollbar-hide">
              {HOT_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onHotTag(tag)}
                  className="shrink-0 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-medium text-[#5c4d00] active:scale-95"
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-0.5 overflow-x-auto scrollbar-hide rounded-xl bg-white/85 p-1.5">
              {FLOW_STEPS.map((step, i) => (
                <div key={step.label} className="flex shrink-0 items-center gap-0.5">
                  <div className="flex items-center gap-0.5 rounded-md bg-[#FFF8E1] px-1.5 py-0.5">
                    <step.icon className="h-3 w-3 text-[#F9A825]" />
                    <span className="whitespace-nowrap text-[9px] font-semibold text-[#1a1a1a]">
                      {step.label}
                    </span>
                  </div>
                  {i < FLOW_STEPS.length - 1 && (
                    <ChevronRight className="h-2.5 w-2.5 shrink-0 text-[#F9A825]" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* 核心 CTA */}
        <motion.div variants={fadeUp}>
          <SectionBlock
            title="快速找老师"
            subtitle={
              tutorCount > 0
                ? `平台已注册 ${tutorCount} 位大学生老师 · 最快1天响应`
                : "大学生老师持续入驻中 · 发布需求即可匹配"
            }
          >
            {isParent || isGuest ? (
              <AuthGatedLink href={publishHref} className="block">
                <motion.div
                  whileTap={{ scale: 0.98 }}
                  className="flex h-10 w-full items-center justify-center rounded-xl bg-[#FFD54F] text-[13px] font-bold text-[#1a1a1a] shadow-sm"
                >
                  去发布家教需求
                </motion.div>
              </AuthGatedLink>
            ) : isTutor ? (
              <AuthGatedLink href={tutorMarketHref} className="block">
                <motion.div
                  whileTap={{ scale: 0.98 }}
                  className="flex h-10 w-full items-center justify-center rounded-xl bg-[#FFD54F] text-[13px] font-bold text-[#1a1a1a] shadow-sm"
                >
                  去接单赚钱
                </motion.div>
              </AuthGatedLink>
            ) : null}
            <p className="mt-2 text-center text-[9px] text-gray-500">
              平台确认信息后可优先匹配老师
            </p>
            <AuthGatedLink
              href={isTutor ? tutorMarketHref : "/tutors"}
              className="mt-1.5 flex items-center justify-end gap-0.5 text-[10px] font-semibold text-[#5c4d00]"
            >
              查看详情 <ChevronRight className="h-3 w-3" />
            </AuthGatedLink>
          </SectionBlock>
        </motion.div>

        {isTutor && (
          <motion.div variants={fadeUp}>
            <SectionBlock title="大学生工作台" subtitle="完善资料 · 浏览需求">
              <div className="grid grid-cols-2 gap-2">
                <AuthGatedLink href="/tutor/edit">
                  <div className="rounded-xl border border-[#FFE082]/50 bg-[#FFFDE7] p-2.5 active:scale-[0.98]">
                    <ClipboardList className="mb-1 h-4 w-4 text-[#F9A825]" />
                    <p className="text-[12px] font-bold text-[#1a1a1a]">完善简历</p>
                    <p className="text-[9px] text-gray-500">审核后更易接单</p>
                  </div>
                </AuthGatedLink>
                <AuthGatedLink href="/requests">
                  <div className="rounded-xl border border-[#FFE082]/50 bg-[#FFFDE7] p-2.5 active:scale-[0.98]">
                    <FileEdit className="mb-1 h-4 w-4 text-[#F9A825]" />
                    <p className="text-[12px] font-bold text-[#1a1a1a]">需求市场</p>
                    <p className="text-[9px] text-gray-500">浏览家长需求</p>
                  </div>
                </AuthGatedLink>
              </div>
            </SectionBlock>
          </motion.div>
        )}

        <motion.div variants={fadeUp}>
          <SectionBlock
            title="为什么家长都在这里找家教"
            subtitle="平台审核 · 大学生认证 · 更放心"
          >
            <div className="grid grid-cols-2 gap-1.5">
              {ADVANTAGES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#FFE082]/30 bg-[#FFFDE7] p-2.5"
                >
                  <item.icon className="mb-1 h-4 w-4 text-[#F9A825]" />
                  <p className="text-[12px] font-bold text-[#1a1a1a]">{item.title}</p>
                  {item.lines.map((line) => (
                    <p key={line} className="mt-0.5 text-[9px] leading-snug text-gray-500">
                      {line}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </SectionBlock>
        </motion.div>

        {tutors.length > 0 && (isGuest || isParent || !isTutor) && (
          <motion.div variants={fadeUp}>
            <SectionBlock title="热门大学生老师" subtitle="平台推荐 · 已审核">
              <div className="-mx-1 flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
                {tutors.map((tutor) => (
                  <HomeTutorSlideCard key={tutor.id} tutor={tutor} requireAuth={isGuest} />
                ))}
              </div>
            </SectionBlock>
          </motion.div>
        )}

        {isTutor && requests.length > 0 && (
          <motion.div variants={fadeUp}>
            <SectionBlock title="最新家教需求" subtitle="抢先投递 · 提高接单率">
              <div className="-mx-1 flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
                {requests.map((req) => (
                  <Link
                    key={req.id}
                    href={`/requests/${req.id}`}
                    className="w-[168px] shrink-0 rounded-xl border border-[#FFE082]/40 bg-[#FFFDE7] p-2.5 active:scale-[0.98]"
                  >
                    <p className="text-[12px] font-bold text-[#1a1a1a]">
                      {req.subject} · {req.grade}
                    </p>
                    <p className="mt-0.5 text-[10px] text-gray-500">{req.region}</p>
                    <p className="mt-1.5 text-[12px] font-bold text-[#F9A825]">
                      ¥{req.hourly_rate ?? req.budget_max ?? "面议"}/时
                    </p>
                  </Link>
                ))}
              </div>
            </SectionBlock>
          </motion.div>
        )}

        <motion.footer variants={fadeUp} className="py-3 text-center">
          {isTutor ? (
            <>
              <p className="text-[12px] font-semibold text-gray-600">做家教 上优学</p>
              <p className="mt-0.5 text-[10px] text-gray-400">—— 单多 · 钱快 · 人靠谱 ——</p>
            </>
          ) : (
            <>
              <p className="text-[12px] font-semibold text-gray-600">找家教 上优学</p>
              <p className="mt-0.5 text-[10px] text-gray-400">—— 真保障 · 真辅导 · 真靠谱 ——</p>
            </>
          )}
        </motion.footer>
      </motion.div>
    </div>
  );
}
