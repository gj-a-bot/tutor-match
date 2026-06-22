"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Box } from "@/components/ui/box";
import { StudentIdImageUpload } from "@/components/tutor/student-id-image-upload";
import { safeFetchJson } from "@/lib/api/request";
import {
  normalizeStudentIdNumber,
  validateStudentIdNumber,
  STUDENT_ID_MAX_LENGTH,
} from "@/lib/tutor/student-id-number";
import type { TutorProfile } from "@/types/database";

interface StudentVerificationFormProps {
  tutorProfile: TutorProfile | null;
  /** 与简历页学校字段同步 */
  defaultSchool?: string;
  onSchoolChange?: (school: string) => void;
  onSuccess?: (message: string) => void;
}

export function StudentVerificationForm({
  tutorProfile,
  defaultSchool,
  onSchoolChange,
  onSuccess,
}: StudentVerificationFormProps) {
  const { user } = useUser();
  const [school, setSchool] = useState(
    tutorProfile?.school ?? defaultSchool ?? ""
  );
  const [studentIdNumber, setStudentIdNumber] = useState(
    tutorProfile?.student_id_number ?? ""
  );
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
  const [remotePreviewUrl, setRemotePreviewUrl] = useState<string | null>(null);
  const [clearRemote, setClearRemote] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (defaultSchool !== undefined) {
      setSchool(defaultSchool);
    } else if (tutorProfile?.school) {
      setSchool(tutorProfile.school);
    }
  }, [defaultSchool, tutorProfile?.school]);

  useEffect(() => {
    if (tutorProfile?.student_id_number) {
      setStudentIdNumber(tutorProfile.student_id_number);
    }
  }, [tutorProfile?.student_id_number]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tutorProfile?.student_id_url || clearRemote) {
        if (!studentIdFile) setRemotePreviewUrl(null);
        return;
      }
      const { data } = await safeFetchJson<{ url: string | null }>(
        "/api/tutor/student-id/preview",
        undefined,
        { label: "加载学生证", timeoutMs: 15000 }
      );
      if (!cancelled) setRemotePreviewUrl(data?.url ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [tutorProfile?.student_id_url, clearRemote, studentIdFile]);

  const handleSchoolChange = (value: string) => {
    setSchool(value);
    onSchoolChange?.(value);
  };

  const submitVerification = async () => {
    if (!user) return;

    setError("");
    setMessage("");

    const hasExisting =
      !!tutorProfile?.student_id_url && !clearRemote;

    if (!studentIdFile && !hasExisting) {
      setError("请上传学生证照片（JPG/PNG，5MB 以内）");
      return;
    }

    if (!school.trim()) {
      setError("请填写学校名称");
      return;
    }

    const numberError = validateStudentIdNumber(studentIdNumber);
    if (numberError) {
      setError(numberError);
      return;
    }

    setSaving(true);
    try {
      const body = new FormData();
      body.append("school", school.trim());
      body.append("studentIdNumber", normalizeStudentIdNumber(studentIdNumber));
      if (studentIdFile) {
        body.append("file", studentIdFile);
      }

      const res = await fetch("/api/tutor/student-id", {
        method: "POST",
        body,
        credentials: "include",
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        previewUrl?: string | null;
        success?: boolean;
        schoolOnly?: boolean;
      };

      if (!res.ok) {
        setError(data.error || `保存失败（${res.status}），请检查网络后重试`);
        return;
      }

      setStudentIdFile(null);
      setClearRemote(false);
      if (data.previewUrl) {
        setRemotePreviewUrl(data.previewUrl);
      }

      const successMsg = data.schoolOnly
        ? "学校信息已保存。"
        : "学生证已上传并保存，平台审核通过后将显示「学校已认证」。";
      setMessage(successMsg);
      onSuccess?.(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4" data-no-pull>
      <Box className="rounded-lg bg-[#E8FFF3] p-3 text-sm text-[#00A35C]">
        上传学生证用于核实在校身份，仅平台审核使用，不会向家长公开展示证件原图。
      </Box>

      <Box className="space-y-2">
        <Label htmlFor="verify-school">学校 *</Label>
        <Input
          id="verify-school"
          required
          className="min-h-[48px] rounded-xl"
          value={school}
          onChange={(e) => handleSchoolChange(e.target.value)}
          placeholder="与学生证上的学校一致"
        />
      </Box>

      <Box className="space-y-2">
        <Label htmlFor="verify-student-id-number">学号 *</Label>
        <Input
          id="verify-student-id-number"
          required
          className="min-h-[48px] rounded-xl"
          value={studentIdNumber}
          onChange={(e) =>
            setStudentIdNumber(
              normalizeStudentIdNumber(e.target.value).slice(0, STUDENT_ID_MAX_LENGTH)
            )
          }
          placeholder="请填写学生证上的学号"
          maxLength={STUDENT_ID_MAX_LENGTH}
          autoComplete="off"
        />
      </Box>

      <Box className="space-y-2">
        <Label>学生证照片 *</Label>
        <StudentIdImageUpload
          remotePreviewUrl={remotePreviewUrl}
          disabled={saving}
          onFileChange={(file) => {
            setStudentIdFile(file);
            if (file) {
              setClearRemote(false);
              setError("");
            }
          }}
          onRemoteClear={() => {
            setClearRemote(true);
            setRemotePreviewUrl(null);
          }}
        />
        <p className="text-xs text-gray-500">
          请拍摄或上传清晰、完整的学生证正面照片，确保学校名称可见。
        </p>
      </Box>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-[#00A35C]">{message}</p>}

      <Button
        type="button"
        variant="boss"
        className="min-h-[48px] w-full sm:w-auto"
        disabled={saving}
        onClick={() => void submitVerification()}
      >
        {saving ? "保存中…" : "保存学生认证"}
      </Button>
    </div>
  );
}
