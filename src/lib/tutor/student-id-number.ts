/** 学号固定 10 位纯数字，例如 2024402181 */
export const STUDENT_ID_NUMBER_LENGTH = 10;

const STUDENT_ID_NUMBER_RE = /^\d{10}$/;

export function validateStudentIdNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "请填写学号";
  if (!/^\d+$/.test(trimmed)) {
    return "学号只能包含数字";
  }
  if (trimmed.length !== STUDENT_ID_NUMBER_LENGTH) {
    return `学号必须为 ${STUDENT_ID_NUMBER_LENGTH} 位数字，例如 2024402181`;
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
  return (
    STUDENT_ID_NUMBER_RE.test(number) &&
    !!profile.student_id_url?.trim()
  );
}
