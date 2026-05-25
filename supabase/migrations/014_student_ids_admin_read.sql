-- 管理员审核学生证时可读取 storage

DROP POLICY IF EXISTS "student_ids_admin_select" ON storage.objects;
CREATE POLICY "student_ids_admin_select"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-ids'
  AND public.is_admin()
);
