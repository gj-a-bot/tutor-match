import type { SupabaseClient } from "@supabase/supabase-js";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  inferOrgCertMime,
  orgCertStoragePath,
  sniffOrgCertMime,
  validateOrgCertBytes,
  validateOrgCertFile,
  type OrgCertDocKind,
} from "@/lib/org/org-cert-document";

export function parseOrgCertFormFile(
  formData: FormData,
  field: string
): { blob: Blob; fileName: string } | null {
  const entry = formData.get(field);
  if (!entry || typeof entry === "string") return null;
  if (!(entry instanceof Blob) || entry.size === 0) return null;
  const fileName = entry instanceof File && entry.name ? entry.name : `${field}.jpg`;
  return { blob: entry, fileName };
}

export async function uploadOrgCertToStorage(
  supabase: SupabaseClient,
  userId: string,
  kind: OrgCertDocKind,
  blob: Blob,
  fileName: string
): Promise<{ path: string; error?: string }> {
  const pseudoFile =
    blob instanceof File ? blob : new File([blob], fileName, { type: blob.type || "" });

  const validationError = validateOrgCertFile(pseudoFile);
  if (validationError) {
    return { path: "", error: validationError };
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const bytesError = validateOrgCertBytes(bytes);
  if (bytesError) {
    return { path: "", error: bytesError };
  }

  const sniffed = sniffOrgCertMime(bytes);
  const uploadMime = sniffed ?? inferOrgCertMime(pseudoFile) ?? "image/jpeg";
  const path = orgCertStoragePath(userId, kind, uploadMime);

  const { error } = await supabase.storage.from("org-certifications").upload(path, bytes, {
    upsert: true,
    contentType: uploadMime,
    cacheControl: "3600",
  });

  if (error) {
    return { path: "", error: error.message || "上传失败" };
  }

  return { path };
}

export async function uploadOrgCertWithFallback(
  userClient: SupabaseClient,
  userId: string,
  kind: OrgCertDocKind,
  blob: Blob,
  fileName: string
): Promise<{ path: string; error?: string }> {
  const first = await uploadOrgCertToStorage(userClient, userId, kind, blob, fileName);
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

  return uploadOrgCertToStorage(admin, userId, kind, blob, fileName);
}

export async function signedOrgCertUrl(
  supabase: SupabaseClient,
  path: string
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from("org-certifications")
    .createSignedUrl(path, 3600);
  if (error) return null;
  return data?.signedUrl ?? null;
}
