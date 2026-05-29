-- 家长发布需求：小孩性别
ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS child_gender TEXT;

COMMENT ON COLUMN public.parent_requests.child_gender IS '学生（小孩）性别：男/女/不愿透露';
