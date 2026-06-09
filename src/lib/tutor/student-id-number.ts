/** 学号格式：4–20 位字母或数字 */
const STUDENT_ID_NUMBER_RE = /^[A-Za-z0-9]{4,20}$/;

export function validateStudentIdNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "请填写学号";
  if (!STUDENT_ID_NUMBER_RE.test(trimmed)) {
    return "学号为 4–20 位字母或数字";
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
  return (
    !!normalizeStudentIdNumber(profile.student_id_number ?? "") &&
    !!profile.student_id_url?.trim()
  );
}
