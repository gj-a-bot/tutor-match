import type { SupabaseClient } from "@supabase/supabase-js";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  inferStudentIdMime,
  sniffImageMime,
  studentIdStoragePath,
  validateStudentIdBytes,
  validateStudentIdImage,
} from "@/lib/tutor/student-id-image";

export function parseStudentIdFormFile(
  formData: FormData
): { blob: Blob; fileName: string } | null {
  const entry = formData.get("file");
  if (!entry || typeof entry === "string") return null;
  if (!(entry instanceof Blob) || entry.size === 0) return null;
  const fileName =
    entry instanceof File && entry.name ? entry.name : "student-id.jpg";
  return { blob: entry, fileName };
}

export function resolveUploadMime(blob: Blob, fileName: string): string {
  const pseudoFile =
    blob instanceof File
      ? blob
      : new File([blob], fileName, { type: blob.type || "" });
  const inferred = inferStudentIdMime(pseudoFile);
  const contentType = inferred ?? "image/jpeg";
  if (contentType === "image/png") return "image/png";
  return "image/jpeg";
}

export function mapStorageUploadError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("bucket") && lower.includes("not found")) {
    return "存储桶未创建，请在 Supabase 执行迁移 013_student_id_storage.sql";
  }
  if (lower.includes("mime") || lower.includes("content type")) {
    return "图片格式不被接受，请换一张 JPG 或 PNG 后重试";
  }
  if (lower.includes("payload too large") || lower.includes("file size")) {
    return "图片过大，请压缩到 5MB 以内";
  }
  return message || "上传失败，请稍后重试";
}

export async function uploadStudentIdToStorage(
  supabase: SupabaseClient,
  userId: string,
  blob: Blob,
  fileName: string
): Promise<{ path: string; error?: string }> {
  const pseudoFile =
    blob instanceof File
      ? blob
      : new File([blob], fileName, { type: blob.type || "" });

  const validationError = validateStudentIdImage(pseudoFile);
  if (validationError) {
    return { path: "", error: validationError };
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const bytesError = validateStudentIdBytes(bytes);
  if (bytesError) {
    return { path: "", error: bytesError };
  }

  const sniffed = sniffImageMime(bytes);
  const uploadMime = sniffed ?? resolveUploadMime(blob, fileName);
  const path = studentIdStoragePath(userId, uploadMime);

  const { error } = await supabase.storage.from("student-ids").upload(path, bytes, {
    upsert: true,
    contentType: uploadMime,
    cacheControl: "3600",
  });

  if (error) {
    return { path: "", error: mapStorageUploadError(error.message) };
  }

  return { path };
}

/** 登录用户上传；若 Storage 策略拒绝且已配置 service role，则回退管理员上传 */
export async function uploadStudentIdWithFallback(
  userClient: SupabaseClient,
  userId: string,
  blob: Blob,
  fileName: string
): Promise<{ path: string; error?: string }> {
  const first = await uploadStudentIdToStorage(userClient, userId, blob, fileName);
  if (!first.error) return first;

  const lower = first.error.toLowerCase();
  const policyBlocked =
    lower.includes("policy") ||
    lower.includes("denied") ||
    lower.includes("unauthorized") ||
    lower.includes("403");

  if (!policyBlocked) return first;

  const admin = tryCreateAdminClient();
  if (!admin) return first;

  return uploadStudentIdToStorage(admin, userId, blob, fileName);
}

export async function signedStudentIdUrl(
  supabase: SupabaseClient,
  path: string
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from("student-ids")
    .createSignedUrl(path, 3600);
  if (error) return null;
  return data?.signedUrl ?? null;
}
