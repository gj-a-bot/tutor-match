import type { ParentRequest } from "@/types/database";

export function isOrgRequest(
  request: Pick<ParentRequest, "is_org_request"> | null | undefined
): boolean {
  return request?.is_org_request === true;
}
