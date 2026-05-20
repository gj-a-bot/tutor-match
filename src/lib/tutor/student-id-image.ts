export const STUDENT_ID_MAX_BYTES = 5 * 1024 * 1024;

export const STUDENT_ID_ACCEPT = "image/jpeg,image/png";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);

export function validateStudentIdImage(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "仅支持 JPG、PNG 格式";
  }
  if (file.size > STUDENT_ID_MAX_BYTES) {
    return "图片大小不能超过 5MB";
  }
  return null;
}

export function studentIdStoragePath(userId: string, mimeType: string): string {
  const ext = mimeType === "image/png" ? "png" : "jpg";
  return `${userId}/student-id.${ext}`;
}

/** 判断是否为 Storage 对象路径（非完整 URL） */
export function isStudentIdStoragePath(value: string): boolean {
  return !value.startsWith("http://") && !value.startsWith("https://");
}
