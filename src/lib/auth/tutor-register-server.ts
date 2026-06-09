import type { SupabaseClient } from "@supabase/supabase-js";
import {
  normalizeStudentIdNumber,
  validateStudentIdNumber,
} from "@/lib/tutor/student-id-number";
import {
  parseStudentIdFormFile,
  uploadStudentIdToStorage,
} from "@/lib/tutor/student-id-upload-server";

export type TutorRegistrationInput = {
  userId: string;
  displayName: string;
  school: string;
  studentIdNumber: string;
  studentIdBlob: Blob;
  studentIdFileName: string;
};

export function validateTutorRegistrationFields(input: {
  school?: string;
  studentIdNumber?: string;
  hasStudentIdFile: boolean;
}): string | null {
  const school = input.school?.trim() ?? "";
  if (!school) return "请填写学校名称";

  const numberError = validateStudentIdNumber(input.studentIdNumber ?? "");
  if (numberError) return numberError;

  if (!input.hasStudentIdFile) {
    return "请上传学生证照片（JPG/PNG，5MB 以内）";
  }

  return null;
}

/** 注册成功后写入学号、学校与学生证（待客服审核） */
export async function createTutorRegistrationProfile(
  admin: SupabaseClient,
  input: TutorRegistrationInput
): Promise<{ ok: boolean; error?: string }> {
  const school = input.school.trim();
  const studentIdNumber = normalizeStudentIdNumber(input.studentIdNumber);

  const fieldError = validateTutorRegistrationFields({
    school,
    studentIdNumber,
    hasStudentIdFile: true,
  });
  if (fieldError) return { ok: false, error: fieldError };

  const { path, error: uploadError } = await uploadStudentIdToStorage(
    admin,
    input.userId,
    input.studentIdBlob,
    input.studentIdFileName
  );

  if (uploadError || !path) {
    return { ok: false, error: uploadError ?? "学生证上传失败" };
  }

  const payload = {
    user_id: input.userId,
    name: input.displayName.trim() || school,
    school,
    student_id_number: studentIdNumber,
    student_id_url: path,
    school_verified: false,
    subjects: [] as string[],
    hourly_rate: 0,
  };

  const { data: existing } = await admin
    .from("tutor_profiles")
    .select("id")
    .eq("user_id", input.userId)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await admin
      .from("tutor_profiles")
      .update(payload)
      .eq("id", existing.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await admin.from("tutor_profiles").insert(payload);
    if (error) return { ok: false, error: error.message };
  }

  return { ok: true };
}

export function parseTutorRegistrationForm(formData: FormData): {
  school: string;
  studentIdNumber: string;
  file: { blob: Blob; fileName: string } | null;
} {
  const school = String(formData.get("school") ?? "").trim();
  const studentIdNumber = String(formData.get("studentIdNumber") ?? "").trim();
  const file = parseStudentIdFormFile(formData);
  return { school, studentIdNumber, file };
}
