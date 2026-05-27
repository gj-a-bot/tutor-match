import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LOGO_SRC = "/log.png";

const sizeClass = {
  /** 移动端首页 / 学生端顶栏（h-12 导航内） */
  mobile: "h-8 w-auto max-w-[108px]",
  /** 桌面与平板主导航（h-12 sm:h-16 顶栏内） */
  nav: "h-9 w-auto max-w-[124px] sm:h-11 sm:max-w-[148px]",
} as const;

export type SiteLogoSize = keyof typeof sizeClass;

interface SiteLogoProps {
  href?: string;
  size?: SiteLogoSize;
  className?: string;
  /** 首页顶栏等首屏区域优先加载 */
  priority?: boolean;
}

export function SiteLogo({
  href = "/",
  size = "nav",
  className,
  priority = false,
}: SiteLogoProps) {
  const image = (
    <Image
      src={LOGO_SRC}
      alt="优学家教"
      width={296}
      height={320}
      priority={priority}
      className={cn(sizeClass[size], "object-contain object-left", className)}
    />
  );

  if (!href) {
    return <span className="inline-flex shrink-0 items-center">{image}</span>;
  }

  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BE6E]/40"
      aria-label="优学家教首页"
    >
      {image}
    </Link>
  );
}
