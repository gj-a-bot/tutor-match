-- 管理员撤单：下架公开展示，保留数据供后台追溯

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS admin_withdrawn_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_withdrawn_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_withdraw_note TEXT;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS admin_withdrawn_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_withdrawn_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_withdraw_note TEXT;

CREATE INDEX IF NOT EXISTS idx_parent_requests_not_withdrawn
  ON public.parent_requests(created_at DESC)
  WHERE status = 'approved' AND admin_withdrawn_at IS NULL;

-- 公开展示：未撤单的需求
DROP POLICY IF EXISTS "request_select_approved" ON public.parent_requests;
CREATE POLICY "request_select_approved" ON public.parent_requests
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      status = 'approved'
      AND admin_withdrawn_at IS NULL
      AND lifecycle_status IN (
        'open', 'matching', 'assigned', 'in_progress', 'completed', 'cancelled'
      )
    )
  );
