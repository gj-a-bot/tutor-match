export const STUDENT_ID_MAX_BYTES = 5 * 1024 * 1024;

export const STUDENT_ID_ACCEPT =
  "image/jpeg,image/png,image/jpg,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/jpg",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export function inferStudentIdMime(file: File): string | null {
  if (file.type) {
    const t = file.type === "image/jpg" ? "image/jpeg" : file.type;
    if (ALLOWED_TYPES.has(t)) return t;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".heic")) return "image/heic";
  if (lower.endsWith(".heif")) return "image/heif";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return null;
}

export type SniffedImageMime = "image/jpeg" | "image/png" | "image/webp";

/** 根据文件头识别 JPEG / PNG / WEBP（不信任客户端 MIME） */
export function sniffImageMime(bytes: Uint8Array): SniffedImageMime | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function validateStudentIdImage(file: File): string | null {
  if (file.size > STUDENT_ID_MAX_BYTES) {
    return "图片大小不能超过 5MB";
  }
  const mime = inferStudentIdMime(file);
  if (!mime) {
    return "仅支持 JPG、PNG、WEBP 格式";
  }
  return null;
}

export function validateStudentIdBytes(bytes: Uint8Array): string | null {
  if (bytes.byteLength > STUDENT_ID_MAX_BYTES) {
    return "图片大小不能超过 5MB";
  }
  if (!sniffImageMime(bytes)) {
    return "仅支持 JPG、PNG、WEBP 格式";
  }
  return null;
}

export function studentIdStoragePath(userId: string, mimeType: string): string {
  const normalized = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
  const ext =
    normalized === "image/png"
      ? "png"
      : normalized === "image/webp"
        ? "webp"
        : "jpg";
  return `${userId}/student-id.${ext}`;
}

/** 将相册图片转为 JPEG，兼容 HEIC/WEBP 及部分机型空 MIME */
export async function normalizeStudentIdFileForUpload(file: File): Promise<File> {
  const sizeError = validateStudentIdImage(file);
  if (sizeError) {
    throw new Error(sizeError);
  }

  const mime = inferStudentIdMime(file);
  if (mime === "image/jpeg" || mime === "image/png") {
    if (mime === file.type || !file.type) {
      return new File([file], ensureStudentIdFileName(file.name, mime), {
        type: mime,
        lastModified: file.lastModified,
      });
    }
    return file;
  }

  if (typeof document === "undefined") {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (bitmap) {
      const maxEdge = 2048;
      const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
      const width = Math.round(bitmap.width * scale);
      const height = Math.round(bitmap.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("无法处理图片");
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9);
      });
      if (!blob) throw new Error("图片转换失败");
      return new File([blob], ensureStudentIdFileName(file.name, "image/jpeg"), {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
    }

    const converted = await new Promise<File>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const maxEdge = 2048;
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("无法处理图片"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(
                new Error(
                  "无法识别该图片格式，请换一张 JPG/PNG，或在相册中先「存储为 JPEG」"
                )
              );
              return;
            }
            resolve(
              new File([blob], ensureStudentIdFileName(file.name, "image/jpeg"), {
                type: "image/jpeg",
                lastModified: Date.now(),
              })
            );
          },
          "image/jpeg",
          0.9
        );
      };
      img.onerror = () => {
        reject(
          new Error(
            "无法识别该图片格式，请换一张 JPG/PNG，或在相册中先「存储为 JPEG」"
          )
        );
      };
      img.src = objectUrl;
    });
    return converted;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function ensureStudentIdFileName(name: string, mime: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "student-id";
  if (mime === "image/png") return `${base}.png`;
  return `${base}.jpg`;
}

/** 判断是否为 Storage 对象路径（非完整 URL） */
export function isStudentIdStoragePath(value: string): boolean {
  return !value.startsWith("http://") && !value.startsWith("https://");
}
