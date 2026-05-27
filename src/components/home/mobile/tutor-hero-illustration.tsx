import Image from "next/image";
import { cn } from "@/lib/utils";

/** 首页 Banner 右侧商业插画 */
export function TutorHeroIllustration({ className }: { className?: string }) {
  return (
    <Image
      src="/tutor-hero.png"
      alt=""
      width={72}
      height={88}
      className={cn("object-contain", className)}
      aria-hidden
      priority
    />
  );
}
