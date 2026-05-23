-- 学生证图片 Storage（JPG/PNG，用户仅能操作自己的目录）

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-ids',
  'student-ids',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "student_ids_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'student-ids'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "student_ids_select_own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-ids'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "student_ids_update_own"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'student-ids'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'student-ids'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "student_ids_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'student-ids'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
