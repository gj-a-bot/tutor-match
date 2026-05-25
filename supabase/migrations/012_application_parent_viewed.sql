-- 家长是否已查看学生投递（用于学生端展示「待查看」）
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS parent_viewed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_applications_parent_viewed
  ON public.applications(request_id, parent_viewed_at)
  WHERE parent_viewed_at IS NULL;
