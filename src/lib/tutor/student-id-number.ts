/** 学号最大长度（不强制纯数字，按产品要求） */
export const STUDENT_ID_MAX_LENGTH = 32;

const CONTROL_CHAR_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;

export function validateStudentIdNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "请填写学号";
  if (trimmed.length > STUDENT_ID_MAX_LENGTH) {
    return `学号不能超过 ${STUDENT_ID_MAX_LENGTH} 个字符`;
  }
  if (CONTROL_CHAR_RE.test(trimmed)) {
    return "学号包含非法字符";
  }
  return null;
}

export function normalizeStudentIdNumber(value: string): string {
  return value.trim();
}

/** 注册/认证是否已提交学号与学生证 */
export function isTutorStudentVerificationSubmitted(
  profile: { student_id_number?: string | null; student_id_url?: string | null } | null | undefined
): boolean {
  if (!profile) return false;
  const number = normalizeStudentIdNumber(profile.student_id_number ?? "");
  return number.length > 0 && !!profile.student_id_url?.trim();
}
