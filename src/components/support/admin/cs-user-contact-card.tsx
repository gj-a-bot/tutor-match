"use client";

import { Phone, Mail, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type CsUserContact = {
  email?: string | null;
  phone?: string | null;
  wechat?: string | null;
  qq?: string | null;
  displayName?: string | null;
};

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: typeof Phone;
  label: string;
  value?: string | null;
  href?: string;
}) {
  if (!value?.trim()) return null;
  const content = (
    <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-[#1a1a1a]">
      <Icon className="h-4 w-4 shrink-0 text-[#00A35C]" />
      <span className="shrink-0 text-gray-500 w-10">{label}</span>
      <span className="truncate font-medium">{value}</span>
    </span>
  );
  if (href) {
    return (
      <a href={href} className="block rounded-lg px-2 py-1.5 active:bg-amber-100/80">
        {content}
      </a>
    );
  }
  return <div className="rounded-lg px-2 py-1.5">{content}</div>;
}

export function CsUserContactCard({
  contact,
  className,
}: {
  contact: CsUserContact | null;
  className?: string;
}) {
  if (!contact) return null;

  const hasAny =
    contact.phone || contact.wechat || contact.qq || contact.email;
  if (!hasAny) {
    return (
      <div
        className={cn(
          "border-b bg-amber-50/60 px-3 py-2 text-xs text-amber-800",
          className
        )}
      >
        该用户尚未填写联系方式（手机 / 微信 / QQ）
      </div>
    );
  }

  return (
    <div
      className={cn(
        "shrink-0 border-b bg-amber-50/80 px-2 py-2",
        className
      )}
    >
      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-amber-900/70">
        用户联系方式（仅客服可见）
      </p>
      <ContactRow icon={Phone} label="手机" value={contact.phone} href={contact.phone ? `tel:${contact.phone}` : undefined} />
      <ContactRow icon={MessageCircle} label="微信" value={contact.wechat} />
      <ContactRow icon={MessageCircle} label="QQ" value={contact.qq} />
      <ContactRow icon={Mail} label="邮箱" value={contact.email} href={contact.email ? `mailto:${contact.email}` : undefined} />
    </div>
  );
}
