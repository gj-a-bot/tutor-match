-- 管理员下架学长：从首页/找学长列表隐藏，保留数据供后台追溯

ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS admin_withdrawn_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_withdrawn_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_withdraw_note TEXT;

CREATE INDEX IF NOT EXISTS idx_tutor_profiles_not_withdrawn
  ON public.tutor_profiles(created_at DESC)
  WHERE status = 'approved' AND admin_withdrawn_at IS NULL;

-- 公开展示：未下架且已审核通过的学长
DROP POLICY IF EXISTS "tutor_select_approved" ON public.tutor_profiles;
CREATE POLICY "tutor_select_approved" ON public.tutor_profiles
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (status = 'approved' AND admin_withdrawn_at IS NULL)
  );
