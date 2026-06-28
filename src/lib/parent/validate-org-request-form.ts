export interface OrgRequestFormValues {
  title: string;
  description: string;
}

export const ORG_REQUEST_TITLE_MAX = 80;
export const ORG_REQUEST_DESCRIPTION_MAX = 5000;

export function isOrgRequestFormComplete(form: OrgRequestFormValues): boolean {
  const title = form.title?.trim() ?? "";
  const description = form.description?.trim() ?? "";
  return (
    title.length >= 2 &&
    title.length <= ORG_REQUEST_TITLE_MAX &&
    description.length >= 10 &&
    description.length <= ORG_REQUEST_DESCRIPTION_MAX
  );
}

export function validateOrgRequestForm(form: OrgRequestFormValues): string | null {
  const title = form.title?.trim() ?? "";
  const description = form.description?.trim() ?? "";
  if (!title) return "请填写需求标题";
  if (title.length < 2) return "需求标题至少 2 个字";
  if (title.length > ORG_REQUEST_TITLE_MAX) {
    return `需求标题不能超过 ${ORG_REQUEST_TITLE_MAX} 字`;
  }
  if (!description) return "请填写需求详情";
  if (description.length < 10) return "需求详情至少 10 个字，请尽量写清楚";
  if (description.length > ORG_REQUEST_DESCRIPTION_MAX) {
    return `需求详情不能超过 ${ORG_REQUEST_DESCRIPTION_MAX} 字`;
  }
  return null;
}

export const ORG_REQUEST_REQUIRED_MESSAGE = "请填写需求标题和详情";
