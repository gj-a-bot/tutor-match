import type { OrgRequestAudience, ParentRequest } from "@/types/database";

export function isOrgRequest(
  request: Pick<ParentRequest, "is_org_request"> | null | undefined
): boolean {
  return request?.is_org_request === true;
}

export function getOrgRequestAudience(
  request: Pick<ParentRequest, "is_org_request" | "org_audience"> | null | undefined
): OrgRequestAudience | null {
  if (!isOrgRequest(request)) return null;
  return request?.org_audience === "parent" ? "parent" : "tutor";
}

export function isOrgRecruitmentRequest(
  request: Pick<ParentRequest, "is_org_request" | "org_audience"> | null | undefined
): boolean {
  return getOrgRequestAudience(request) === "tutor";
}

export function isOrgParentFacingRequest(
  request: Pick<ParentRequest, "is_org_request" | "org_audience"> | null | undefined
): boolean {
  return getOrgRequestAudience(request) === "parent";
}

export function parseOrgRequestAudience(
  value: unknown
): OrgRequestAudience | null {
  if (value === "parent" || value === "tutor") return value;
  return null;
}
