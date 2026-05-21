-- 需求生命周期、大学生接单状态、家长点评、防重复派遣

-- ========== 枚举 ==========
DO $$ BEGIN
  CREATE TYPE public.request_lifecycle_status AS ENUM (
    'open', 'matching', 'assigned', 'in_progress', 'completed', 'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.tutor_current_status AS ENUM (
    'available', 'assigned', 'busy', 'offline'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ========== parent_requests ==========
ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS lifecycle_status public.request_lifecycle_status DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS assigned_tutor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS matching_started_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_parent_requests_lifecycle
  ON public.parent_requests(lifecycle_status)
  WHERE status = 'approved';

-- 已审核通过的需求默认 open（尚未有 lifecycle 的）
UPDATE public.parent_requests
SET lifecycle_status = 'open'
WHERE status = 'approved'
  AND (lifecycle_status IS NULL OR lifecycle_status = 'open');

UPDATE public.parent_requests
SET lifecycle_status = 'cancelled'
WHERE status = 'rejected';

-- ========== tutor_profiles ==========
ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS current_status public.tutor_current_status DEFAULT 'available',
  ADD COLUMN IF NOT EXISTS active_order_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_order_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_concurrent_orders INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS response_speed_label TEXT DEFAULT '较快',
  ADD COLUMN IF NOT EXISTS avg_rating DECIMAL(3,2);

-- 同步历史 completed 计数（与 order_count 对齐）
UPDATE public.tutor_profiles tp
SET completed_order_count = COALESCE(tp.order_count, 0)
WHERE completed_order_count = 0 AND COALESCE(tp.order_count, 0) > 0;

-- ========== orders 扩展 ==========
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- ========== 家长点评（仅 VIP 可提交，应用层校验）==========
CREATE TABLE IF NOT EXISTS public.tutor_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_profile_id UUID REFERENCES public.tutor_profiles(id) ON DELETE SET NULL,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(order_id, parent_id)
);

CREATE INDEX IF NOT EXISTS idx_tutor_reviews_tutor ON public.tutor_reviews(tutor_user_id, created_at DESC);

-- ========== 同步大学生展示状态 ==========
CREATE OR REPLACE FUNCTION public.sync_tutor_current_status(p_tutor_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_active INTEGER;
  v_max INTEGER;
  v_offline BOOLEAN;
  v_new public.tutor_current_status;
BEGIN
  SELECT active_order_count, max_concurrent_orders, (current_status = 'offline')
  INTO v_active, v_max, v_offline
  FROM public.tutor_profiles
  WHERE user_id = p_tutor_user_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_offline THEN
    RETURN;
  END IF;

  IF v_active >= v_max THEN
    v_new := 'busy';
  ELSIF v_active > 0 THEN
    v_new := 'assigned';
  ELSE
    v_new := 'available';
  END IF;

  UPDATE public.tutor_profiles
  SET current_status = v_new, updated_at = NOW()
  WHERE user_id = p_tutor_user_id AND current_status IS DISTINCT FROM v_new;
END;
$$;

-- ========== RLS：需求公开展示仅 open ==========
DROP POLICY IF EXISTS "request_select_approved" ON public.parent_requests;
CREATE POLICY "request_select_approved" ON public.parent_requests
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      status = 'approved'
      AND lifecycle_status = 'open'
    )
  );

-- applications：禁止向已关闭需求投递（插入时校验 open）
DROP POLICY IF EXISTS "applications_insert_tutor" ON public.applications;
CREATE POLICY "applications_insert_tutor" ON public.applications
  FOR INSERT
  WITH CHECK (
    tutor_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.parent_requests r
      WHERE r.id = request_id
        AND r.status = 'approved'
        AND r.lifecycle_status = 'open'
    )
  );

-- tutor_reviews
ALTER TABLE public.tutor_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tutor_reviews_select" ON public.tutor_reviews;
CREATE POLICY "tutor_reviews_select" ON public.tutor_reviews
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "tutor_reviews_insert_vip" ON public.tutor_reviews;
CREATE POLICY "tutor_reviews_insert_vip" ON public.tutor_reviews
  FOR INSERT
  WITH CHECK (
    parent_id = auth.uid()
    AND public.is_vip_parent(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND o.parent_id = auth.uid()
        AND o.status = 'completed'
        AND o.tutor_id = tutor_user_id
    )
  );

DROP POLICY IF EXISTS "tutor_reviews_admin" ON public.tutor_reviews;
CREATE POLICY "tutor_reviews_admin" ON public.tutor_reviews
  FOR ALL USING (public.is_admin());
