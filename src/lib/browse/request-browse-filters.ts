import type { ReadonlyURLSearchParams } from "next/navigation";
import type { RequestBrowseFilters } from "@/lib/platform/request-browse-query";

export function requestFiltersFromSearchParams(
  sp: URLSearchParams | ReadonlyURLSearchParams | Record<string, string | undefined>
): RequestBrowseFilters {
  const get = (k: string) => {
    if (sp instanceof URLSearchParams || "get" in sp) {
      return (sp as URLSearchParams).get(k) || undefined;
    }
    return (sp as Record<string, string | undefined>)[k];
  };
  const audience = get("audience") || get("orgAudience");
  return {
    q: get("q"),
    subject: get("subject"),
    grade: get("grade"),
    region: get("region"),
    mode: get("mode"),
    lifecycle: get("lifecycle"),
    orgAudience:
      audience === "parent" || audience === "tutor" || audience === "any"
        ? audience
        : undefined,
  };
}

export function requestFiltersKey(filters: RequestBrowseFilters): string {
  return JSON.stringify(filters);
}
