"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  AuthPolicySheet,
  type AuthPolicySlug,
} from "@/components/auth/auth-policy-sheet";

const LINK_CLASS =
  "text-[#B8860B] hover:text-[#9A7209] hover:underline font-medium";

export interface AuthLegalConsentProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  id?: string;
  className?: string;
}

function PolicyLink({
  children,
  onOpen,
}: {
  children: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className={LINK_CLASS}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpen();
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {children}
    </button>
  );
}

/**
 * 登录/注册页协议勾选（圆形勾选 + 弹层阅读协议）
 */
export function AuthLegalConsent({
  checked,
  onCheckedChange,
  id = "auth-legal-consent",
  className,
}: AuthLegalConsentProps) {
  const [policySlug, setPolicySlug] = useState<AuthPolicySlug | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);

  const openPolicy = (slug: AuthPolicySlug) => {
    setPolicySlug(slug);
    setPolicyOpen(true);
  };

  return (
    <>
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-start gap-2.5 text-left text-sm leading-relaxed text-[#1a1a1a]",
          className
        )}
      >
        <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onCheckedChange(e.target.checked)}
            className="peer sr-only"
          />
          <span
            className={cn(
              "flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 transition-colors",
              "border-[#B8860B] bg-white",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-[#B8860B]/40 peer-focus-visible:ring-offset-1",
              checked && "border-[#B8860B] bg-[#B8860B]"
            )}
            aria-hidden
          >
            {checked && (
              <svg
                viewBox="0 0 12 12"
                className="h-2.5 w-2.5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M2 6l3 3 5-5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          我已阅读并同意
          <PolicyLink onOpen={() => openPolicy("user-agreement")}>
            《优学家教用户协议》
          </PolicyLink>
          <PolicyLink onOpen={() => openPolicy("privacy-policy")}>
            《优学家教用户隐私协议》
          </PolicyLink>
        </span>
      </label>

      <AuthPolicySheet
        slug={policySlug}
        open={policyOpen}
        onOpenChange={setPolicyOpen}
      />
    </>
  );
}
