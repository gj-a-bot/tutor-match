-- 平台公告：管理员向家长/大学生推送，用户确认后不再显示，7 天未确认自动过期

CREATE TABLE IF NOT EXISTS public.platform_announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  target_roles user_role[] NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT platform_announcements_target_roles_check CHECK (
    target_roles <@ ARRAY['parent', 'tutor']::user_role[]
    AND cardinality(target_roles) >= 1
  )
);

CREATE TABLE IF NOT EXISTS public.platform_announcement_reads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  announcement_id UUID NOT NULL REFERENCES public.platform_announcements(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (announcement_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_platform_announcements_expires
  ON public.platform_announcements (expires_at DESC);

CREATE INDEX IF NOT EXISTS idx_platform_announcement_reads_user
  ON public.platform_announcement_reads (user_id, announcement_id);

ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcement_reads ENABLE ROW LEVEL SECURITY;

-- 家长/大学生可读未过期且面向自己角色的公告
CREATE POLICY platform_announcements_select_target
  ON public.platform_announcements
  FOR SELECT
  TO authenticated
  USING (
    expires_at > NOW()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = ANY (platform_announcements.target_roles)
        AND p.is_banned IS NOT TRUE
    )
  );

CREATE POLICY platform_announcement_reads_select_own
  ON public.platform_announcement_reads
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY platform_announcement_reads_insert_own
  ON public.platform_announcement_reads
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());
