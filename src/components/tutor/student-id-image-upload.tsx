"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  STUDENT_ID_ACCEPT,
  STUDENT_ID_MAX_BYTES,
  validateStudentIdImage,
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
    (file: File) => {
      const validationError = validateStudentIdImage(file);
      if (validationError) {
        setError(validationError);
        return;
      }
      setError("");
      if (localPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(localPreview);
      }
      const url = URL.createObjectURL(file);
      setLocalPreview(url);
      setLocalFile(file);
      setShowRemote(false);
      onFileChange(file);
      if (inputRef.current) inputRef.current.value = "";
    },
    [localPreview, onFileChange]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) applyFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) applyFile(file);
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
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={STUDENT_ID_ACCEPT}
        className="sr-only"
        disabled={disabled}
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
            disabled={disabled}
            onClick={handleRemove}
          >
            <Trash2 className="h-4 w-4" />
            删除
          </Button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled) setDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragOver(false);
          }}
          onDrop={handleDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors",
            dragOver
              ? "border-[#00BE6E] bg-[#E8FFF3]"
              : "border-gray-200 bg-gray-50/80 hover:border-[#00BE6E]/50 hover:bg-[#E8FFF3]/40",
            disabled && "pointer-events-none cursor-not-allowed opacity-60"
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
            <ImagePlus className="h-6 w-6 text-[#00A35C]" />
          </div>
          <div>
            <p className="text-sm font-medium text-boss-dark">
              点击或拖拽上传学生证照片
            </p>
            <p className="mt-1 text-xs text-gray-500">
              支持 JPG、PNG，单张不超过 {STUDENT_ID_MAX_BYTES / 1024 / 1024}MB
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs text-gray-600 shadow-sm">
            <Upload className="h-3.5 w-3.5" />
            选择图片
          </span>
        </label>
      )}

      {hasPreview && !disabled && (
        <button
          type="button"
          className="text-sm text-[#00A35C] hover:underline"
          onClick={() => inputRef.current?.click()}
        >
          重新选择图片
        </button>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
