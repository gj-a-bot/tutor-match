import { sniffImageMime } from "@/lib/tutor/student-id-image";

export const ORG_CERT_MAX_BYTES = 5 * 1024 * 1024;

export const ORG_CERT_ACCEPT =
  "image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export type OrgCertDocKind = "license" | "authorization";

export function inferOrgCertMime(file: File): string | null {
  if (file.type) {
    const t = file.type === "image/jpg" ? "image/jpeg" : file.type;
    if (ALLOWED_MIME.has(t)) return t;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return null;
}

export function sniffPdf(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function sniffOrgCertMime(bytes: Uint8Array): string | null {
  if (sniffPdf(bytes)) return "application/pdf";
  const image = sniffImageMime(bytes);
  return image;
}

export function validateOrgCertFile(file: File): string | null {
  if (file.size > ORG_CERT_MAX_BYTES) {
    return "文件大小不能超过 5MB";
  }
  if (!inferOrgCertMime(file)) {
    return "仅支持 JPG、PNG、WEBP 或 PDF";
  }
  return null;
}

export function validateOrgCertBytes(bytes: Uint8Array): string | null {
  if (bytes.byteLength > ORG_CERT_MAX_BYTES) {
    return "文件大小不能超过 5MB";
  }
  if (!sniffOrgCertMime(bytes)) {
    return "仅支持 JPG、PNG、WEBP 或 PDF";
  }
  return null;
}

export function orgCertStoragePath(
  userId: string,
  kind: OrgCertDocKind,
  mimeType: string
): string {
  const ext =
    mimeType === "application/pdf"
      ? "pdf"
      : mimeType === "image/png"
        ? "png"
        : mimeType === "image/webp"
          ? "webp"
          : "jpg";
  const name = kind === "license" ? "business-license" : "authorization-letter";
  return `${userId}/${name}.${ext}`;
}
