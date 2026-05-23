export interface ParentRequestFormValues {
  subject: string;
  grade: string;
  region: string;
  hourly_rate: string;
  lesson_frequency_text: string;
  expected_duration_text: string;
  detailed_address: string;
  description: string;
}

export function isParentRequestFormComplete(form: ParentRequestFormValues): boolean {
  const hourlyRate = parseInt(form.hourly_rate, 10);
  return (
    Boolean(form.subject?.trim()) &&
    Boolean(form.grade?.trim()) &&
    Boolean(form.region?.trim()) &&
    Boolean(form.description?.trim()) &&
    Boolean(form.lesson_frequency_text?.trim()) &&
    Boolean(form.expected_duration_text?.trim()) &&
    Boolean(form.detailed_address?.trim()) &&
    Boolean(form.hourly_rate?.trim()) &&
    !Number.isNaN(hourlyRate) &&
    hourlyRate > 0
  );
}

const REQUIRED_FIELD_MESSAGE = "请填写好必填选项";

/** 将 Supabase / 网络错误转为用户可读文案 */
export function mapParentRequestSubmitError(err: unknown): string {
  if (!err) return REQUIRED_FIELD_MESSAGE;

  const message =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message: unknown }).message)
        : String(err);

  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "";

  const lower = message.toLowerCase();

  if (
    code === "23502" ||
    lower.includes("null value") ||
    lower.includes("not-null") ||
    lower.includes("violates") ||
    lower.includes("required")
  ) {
    return REQUIRED_FIELD_MESSAGE;
  }

  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("load failed") ||
    lower.includes("timeout") ||
    lower.includes("networkerror")
  ) {
    return "网络异常，请检查网络后重试";
  }

  if (message.startsWith("TypeError:") || message.startsWith("Error:")) {
    return "提交失败，请稍后重试";
  }

  return message || "提交失败，请稍后重试";
}

export { REQUIRED_FIELD_MESSAGE };
