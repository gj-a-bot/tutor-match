"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Box } from "@/components/ui/box";
import { StudentIdImageUpload } from "@/components/tutor/student-id-image-upload";
import {
  deleteStudentIdImage,
  resolveStudentIdPreviewUrl,
  uploadStudentIdImage,
} from "@/lib/tutor/student-id-storage";
import type { TutorProfile } from "@/types/database";

interface StudentVerificationFormProps {
  tutorProfile: TutorProfile | null;
  onSuccess?: (message: string) => void;
}

export function StudentVerificationForm({
  tutorProfile,
  onSuccess,
}: StudentVerificationFormProps) {
  const { user } = useUser();
  const supabase = createClient();
  const [school, setSchool] = useState(tutorProfile?.school ?? "");
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
  const [remotePreviewUrl, setRemotePreviewUrl] = useState<string | null>(null);
  const [clearRemote, setClearRemote] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setSchool(tutorProfile?.school ?? "");
  }, [tutorProfile?.school]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tutorProfile?.student_id_url) {
        setRemotePreviewUrl(null);
        return;
      }
      const url = await resolveStudentIdPreviewUrl(
        supabase,
        tutorProfile.student_id_url
      );
      if (!cancelled) setRemotePreviewUrl(url);
    })();
    return () => {
      cancelled = true;
    };
  }, [tutorProfile?.student_id_url, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError("");
    setMessage("");

    const hasExisting =
      !!tutorProfile?.student_id_url && !clearRemote;
    if (!studentIdFile && !hasExisting) {
      setError("请上传学生证照片");
      return;
    }

    if (!school.trim()) {
      setError("请填写学校名称");
      return;
    }

    setSaving(true);
    try {
      let studentIdPath: string | null = tutorProfile?.student_id_url ?? null;

      if (clearRemote && !studentIdFile) {
        await deleteStudentIdImage(supabase, studentIdPath);
        studentIdPath = null;
      }

      if (studentIdFile) {
        if (studentIdPath) {
          await deleteStudentIdImage(supabase, studentIdPath);
        }
        studentIdPath = await uploadStudentIdImage(supabase, user.id, studentIdFile);
      }

      const payload = {
        school: school.trim(),
        student_id_url: studentIdPath,
        school_verified: false,
      };

      const { error: saveError } = tutorProfile
        ? await supabase
            .from("tutor_profiles")
            .update(payload)
            .eq("id", tutorProfile.id)
        : await supabase.from("tutor_profiles").insert({
            user_id: user.id,
            name: school.trim(),
            school: school.trim(),
            subjects: [],
            hourly_rate: 0,
            ...payload,
          });

      if (saveError) {
        setError(saveError.message);
        return;
      }

      setStudentIdFile(null);
      setClearRemote(false);
      if (studentIdPath) {
        const preview = await resolveStudentIdPreviewUrl(supabase, studentIdPath);
        setRemotePreviewUrl(preview);
      } else {
        setRemotePreviewUrl(null);
      }

      const successMsg = "学生认证信息已提交，平台将在审核通过后展示「学校已认证」标识。";
      setMessage(successMsg);
      onSuccess?.(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Box className="rounded-lg bg-[#E8FFF3] p-4 text-sm text-[#00A35C]">
        上传学生证用于核实在校身份，信息仅用于平台审核，不会公开展示证件原图。
      </Box>

      <Box className="space-y-2">
        <Label htmlFor="verify-school">学校 *</Label>
        <Input
          id="verify-school"
          required
          value={school}
          onChange={(e) => setSchool(e.target.value)}
          placeholder="与学生证上的学校一致"
        />
      </Box>

      <Box className="space-y-2">
        <Label>学生证照片 *</Label>
        <StudentIdImageUpload
          remotePreviewUrl={remotePreviewUrl}
          disabled={saving}
          onFileChange={(file) => {
            setStudentIdFile(file);
            if (file) setClearRemote(false);
          }}
          onRemoteClear={() => setClearRemote(true)}
        />
      </Box>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-[#00A35C]">{message}</p>}

      <Button type="submit" variant="boss" disabled={saving}>
        {saving ? "提交中…" : "提交认证"}
      </Button>
    </form>
  );
}
