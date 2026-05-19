import { privacyPolicy } from "@/lib/policies/privacy-policy";
import { safetyNotice } from "@/lib/policies/safety-notice";
import { userAgreement } from "@/lib/policies/user-agreement";
import type { PolicyDocument } from "@/lib/policies/types";

export const POLICIES: Record<string, PolicyDocument> = {
  "user-agreement": userAgreement,
  "safety-notice": safetyNotice,
  "privacy-policy": privacyPolicy,
};

export const POLICY_SLUGS = Object.keys(POLICIES);
