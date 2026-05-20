import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isStudentIdStoragePath,
  studentIdStoragePath,
  validateStudentIdImage,
} from "@/lib/tutor/student-id-image";

const BUCKET = "student-ids";

export async function uploadStudentIdImage(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<string> {
  const validationError = validateStudentIdImage(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const path = studentIdStoragePath(userId, file.type);
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type,
    cacheControl: "3600",
  });

  if (error) {
    throw new Error(error.message);
  }

  return path;
}

export async function deleteStudentIdImage(
  supabase: SupabaseClient,
  storedValue: string | null | undefined
): Promise<void> {
  if (!storedValue || !isStudentIdStoragePath(storedValue)) return;

  await supabase.storage.from(BUCKET).remove([storedValue]);
}

export async function resolveStudentIdPreviewUrl(
  supabase: SupabaseClient,
  storedValue: string | null | undefined
): Promise<string | null> {
  if (!storedValue) return null;
  if (!isStudentIdStoragePath(storedValue)) return storedValue;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storedValue, 3600);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
