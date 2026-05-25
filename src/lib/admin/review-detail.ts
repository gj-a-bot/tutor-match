import { createAdminClient } from "@/lib/supabase/admin";
import { isStudentIdStoragePath } from "@/lib/tutor/student-id-image";

export async function signedStorageUrl(
  bucket: string,
  path: string,
  expiresIn = 3600
): Promise<string | null> {
  if (!path || path.startsWith("http://") || path.startsWith("https://")) {
    return path || null;
  }
  const db = createAdminClient();
  const { data, error } = await db.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) {
    console.warn(`signedStorageUrl ${bucket}:`, error.message);
    return null;
  }
  return data?.signedUrl ?? null;
}

export async function resolveStudentIdPreview(
  stored: string | null | undefined
): Promise<string | null> {
  if (!stored) return null;
  if (!isStudentIdStoragePath(stored)) return stored;
  return signedStorageUrl("student-ids", stored);
}

export async function resolveCertificateUrls(urls: string[] | null | undefined) {
  if (!urls?.length) return [];
  const out: string[] = [];
  for (const u of urls) {
    if (!u) continue;
    if (u.startsWith("http://") || u.startsWith("https://")) {
      out.push(u);
      continue;
    }
    const signed = await signedStorageUrl("certificates", u);
    if (signed) out.push(signed);
  }
  return out;
}
