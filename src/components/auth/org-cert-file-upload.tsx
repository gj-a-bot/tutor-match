"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { FileText, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  ORG_CERT_ACCEPT,
  ORG_CERT_MAX_BYTES,
  inferOrgCertMime,
} from "@/lib/org/org-cert-document";

export interface OrgCertFileUploadProps {
  label: string;
  disabled?: boolean;
  file?: File | null;
  onFileChange: (file: File | null) => void;
}

export function OrgCertFileUpload({
  label,
  disabled = false,
  file: controlledFile,
  onFileChange,
}: OrgCertFileUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(controlledFile ?? null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState(false);

  useEffect(() => {
    if (controlledFile === undefined) return;
    if (controlledFile === file) return;
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    if (!controlledFile) {
      setFile(null);
      setPreviewUrl(null);
      setIsPdf(false);
      return;
    }
    const pdf = inferOrgCertMime(controlledFile) === "application/pdf";
    setIsPdf(pdf);
    setFile(controlledFile);
    setPreviewUrl(pdf ? null : URL.createObjectURL(controlledFile));
  }, [controlledFile]); // eslint-disable-line react-hooks/exhaustive-deps

  const clear = useCallback(() => {
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setFile(null);
    setIsPdf(false);
    onFileChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [onFileChange, previewUrl]);

  const applyFile = useCallback(
    (next: File) => {
      setError("");
      if (next.size > ORG_CERT_MAX_BYTES) {
        setError("文件大小不能超过 5MB");
        onFileChange(null);
        return;
      }
      if (!inferOrgCertMime(next)) {
        setError("仅支持 JPG、PNG、WEBP 或 PDF");
        onFileChange(null);
        return;
      }

      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }

      const pdf = inferOrgCertMime(next) === "application/pdf";
      setIsPdf(pdf);
      setFile(next);
      if (!pdf) {
        setPreviewUrl(URL.createObjectURL(next));
      } else {
        setPreviewUrl(null);
      }
      onFileChange(next);
      if (inputRef.current) inputRef.current.value = "";
    },
    [onFileChange, previewUrl]
  );

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (picked) applyFile(picked);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const picked = e.dataTransfer.files?.[0];
    if (picked) applyFile(picked);
  };

  const hasFile = !!file;

  return (
    <div className="space-y-2" data-no-pull>
      <p className="text-sm font-medium text-boss-dark">{label}</p>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ORG_CERT_ACCEPT}
        className="sr-only"
        disabled={disabled}
        onChange={handleInputChange}
      />

      {hasFile ? (
        <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
          {isPdf ? (
            <div className="flex items-center gap-3 px-4 py-6">
              <FileText className="h-10 w-10 shrink-0 text-[#00A35C]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-boss-dark">{file!.name}</p>
                <p className="text-xs text-gray-500">PDF 已选择</p>
              </div>
            </div>
          ) : (
            <div className="relative aspect-[16/10] w-full max-h-48">
              <Image
                src={previewUrl!}
                alt={`${label}预览`}
                fill
                className="object-contain p-2"
                unoptimized
              />
            </div>
          )}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="absolute right-2 top-2 gap-1 shadow-md"
            disabled={disabled}
            onClick={clear}
          >
            <Trash2 className="h-4 w-4" />
            删除
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker();
            }
          }}
          onClick={openPicker}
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
            "flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors touch-manipulation",
            dragOver
              ? "border-[#00BE6E] bg-[#E8FFF3]"
              : "border-gray-200 bg-gray-50 hover:border-[#00BE6E]/50 hover:bg-[#E8FFF3]/40",
            disabled && "pointer-events-none cursor-not-allowed opacity-60"
          )}
        >
          <ImagePlus className="h-6 w-6 text-[#00A35C]" />
          <p className="text-sm text-gray-600">点击或拖拽上传</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs text-gray-600 shadow-sm">
            <Upload className="h-3.5 w-3.5" />
            JPG / PNG / PDF，≤ {ORG_CERT_MAX_BYTES / 1024 / 1024}MB
          </span>
        </div>
      )}

      {hasFile && !disabled && (
        <button
          type="button"
          className="min-h-[44px] text-sm text-[#00A35C] hover:underline disabled:opacity-50 touch-manipulation"
          onClick={openPicker}
        >
          重新选择文件
        </button>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
