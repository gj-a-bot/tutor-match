"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  STUDENT_ID_ACCEPT,
  STUDENT_ID_MAX_BYTES,
  normalizeStudentIdFileForUpload,
} from "@/lib/tutor/student-id-image";

export interface StudentIdImageUploadProps {
  /** 远程预览地址（如 signed URL） */
  remotePreviewUrl?: string | null;
  disabled?: boolean;
  onFileChange: (file: File | null) => void;
  /** 用户点击删除且当前为已上传的远程图时触发 */
  onRemoteClear?: () => void;
}

export function StudentIdImageUpload({
  remotePreviewUrl = null,
  disabled = false,
  onFileChange,
  onRemoteClear,
}: StudentIdImageUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [showRemote, setShowRemote] = useState(!!remotePreviewUrl);

  useEffect(() => {
    setShowRemote(!!remotePreviewUrl && !localFile);
  }, [remotePreviewUrl, localFile]);

  useEffect(() => {
    return () => {
      if (localPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  const clearLocal = useCallback(() => {
    if (localPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(localPreview);
    }
    setLocalPreview(null);
    setLocalFile(null);
    onFileChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [localPreview, onFileChange]);

  const applyFile = useCallback(
    async (file: File) => {
      setProcessing(true);
      setError("");
      try {
        const normalized = await normalizeStudentIdFileForUpload(file);
        if (localPreview?.startsWith("blob:")) {
          URL.revokeObjectURL(localPreview);
        }
        const url = URL.createObjectURL(normalized);
        setLocalPreview(url);
        setLocalFile(normalized);
        setShowRemote(false);
        onFileChange(normalized);
        if (inputRef.current) inputRef.current.value = "";
      } catch (err) {
        setError(err instanceof Error ? err.message : "无法处理该图片");
        onFileChange(null);
      } finally {
        setProcessing(false);
      }
    },
    [localPreview, onFileChange]
  );

  const openPicker = () => {
    if (disabled || processing) return;
    inputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void applyFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled || processing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void applyFile(file);
  };

  const handleRemove = () => {
    setError("");
    if (localFile) {
      clearLocal();
      return;
    }
    if (showRemote && remotePreviewUrl) {
      setShowRemote(false);
      onRemoteClear?.();
    }
  };

  const previewSrc = localPreview ?? (showRemote ? remotePreviewUrl : null);
  const hasPreview = !!previewSrc;

  return (
    <div className="space-y-2" data-no-pull>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={STUDENT_ID_ACCEPT}
        className="sr-only"
        disabled={disabled || processing}
        onChange={handleInputChange}
      />

      {hasPreview ? (
        <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
          <div className="relative aspect-[16/10] w-full max-h-64">
            <Image
              src={previewSrc!}
              alt="学生证预览"
              fill
              className="object-contain p-2"
              unoptimized
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="absolute right-2 top-2 gap-1 shadow-md"
            disabled={disabled || processing}
            onClick={handleRemove}
          >
            <Trash2 className="h-4 w-4" />
            删除
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled || processing ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker();
            }
          }}
          onClick={openPicker}
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled && !processing) setDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !processing) setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragOver(false);
          }}
          onDrop={handleDrop}
          className={cn(
            "flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors touch-manipulation",
            dragOver
              ? "border-[#00BE6E] bg-[#E8FFF3]"
              : "border-gray-200 bg-gray-50 hover:border-[#00BE6E]/50 hover:bg-[#E8FFF3]/40",
            (disabled || processing) &&
              "pointer-events-none cursor-not-allowed opacity-60"
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
            {processing ? (
              <Loader2 className="h-6 w-6 animate-spin text-[#00A35C]" />
            ) : (
              <ImagePlus className="h-6 w-6 text-[#00A35C]" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-boss-dark">
              {processing ? "正在处理图片…" : "点击上传学生证照片"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              支持 JPG、PNG、WEBP（iPhone 相册会自动转换），单张不超过{" "}
              {STUDENT_ID_MAX_BYTES / 1024 / 1024}MB
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs text-gray-600 shadow-sm">
            <Upload className="h-3.5 w-3.5" />
            选择图片
          </span>
        </div>
      )}

      {hasPreview && !disabled && (
        <button
          type="button"
          className="min-h-[44px] text-sm text-[#00A35C] hover:underline disabled:opacity-50 touch-manipulation"
          disabled={processing}
          onClick={openPicker}
        >
          重新选择图片
        </button>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
