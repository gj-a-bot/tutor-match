-- 需求自由文本字段 + 大学生浏览/感兴趣记录

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS lesson_frequency_text TEXT,
  ADD COLUMN IF NOT EXISTS expected_duration_text TEXT,
  ADD COLUMN IF NOT EXISTS detailed_address TEXT;

CREATE TABLE IF NOT EXISTS public.request_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.parent_requests(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  interested BOOLEAN NOT NULL DEFAULT FALSE,
  applied BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(request_id, tutor_id)
);

CREATE INDEX IF NOT EXISTS idx_request_views_request
  ON public.request_views(request_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_request_views_tutor
  ON public.request_views(tutor_id, viewed_at DESC);

CREATE TRIGGER request_views_updated_at
  BEFORE UPDATE ON public.request_views
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE public.request_views ENABLE ROW LEVEL SECURITY;

-- 大学生：记录自己的浏览/感兴趣
DROP POLICY IF EXISTS "request_views_insert_tutor" ON public.request_views;
CREATE POLICY "request_views_insert_tutor" ON public.request_views
  FOR INSERT
  WITH CHECK (tutor_id = auth.uid());

DROP POLICY IF EXISTS "request_views_update_tutor" ON public.request_views;
CREATE POLICY "request_views_update_tutor" ON public.request_views
  FOR UPDATE
  USING (tutor_id = auth.uid())
  WITH CHECK (tutor_id = auth.uid());

-- 家长：查看与自己需求相关的记录
DROP POLICY IF EXISTS "request_views_select_parent" ON public.request_views;
CREATE POLICY "request_views_select_parent" ON public.request_views
  FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.parent_requests r
      WHERE r.id = request_id AND r.user_id = auth.uid()
    )
  );

-- 大学生：查看自己的记录
DROP POLICY IF EXISTS "request_views_select_tutor" ON public.request_views;
CREATE POLICY "request_views_select_tutor" ON public.request_views
  FOR SELECT
  USING (tutor_id = auth.uid() OR public.is_admin());

-- 管理员全权
DROP POLICY IF EXISTS "request_views_admin" ON public.request_views;
CREATE POLICY "request_views_admin" ON public.request_views
  FOR ALL USING (public.is_admin());
