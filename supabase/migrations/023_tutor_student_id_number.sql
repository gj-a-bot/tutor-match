-- 大学生学号（注册与学生证认证必填）
ALTER TABLE tutor_profiles

。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。。3

  ADD COLUMN IF NOT EXISTS student_id_number TEXT;

COMMENT ON COLUMN tutor_profiles.student_id_number IS '学号，10 位纯数字，注册与学生证认证时填写';
