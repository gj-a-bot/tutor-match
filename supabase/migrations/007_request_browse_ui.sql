-- 找需求页：报名数、关闭时间、公开展示多状态需求

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS applicant_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;

-- 回填报名人数（待处理/审核中/已接受）
UPDATE public.parent_requests pr
SET applicant_count = sub.cnt
FROM (
  SELECT request_id, COUNT(*)::INTEGER AS cnt
  FROM public.applications
  WHERE status IN ('pending', 'reviewing', 'accepted')
  GROUP BY request_id
) sub
WHERE pr.id = sub.request_id;

-- 回填关闭时间
UPDATE public.parent_requests
SET closed_at = COALESCE(assigned_at, updated_at)
WHERE lifecycle_status IN ('assigned', 'in_progress', 'completed', 'cancelled')
  AND closed_at IS NULL;

-- 同步报名人数
CREATE OR REPLACE FUNCTION public.sync_request_applicant_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request_id UUID;
BEGIN
  v_request_id := COALESCE(NEW.request_id, OLD.request_id);
  IF v_request_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  UPDATE public.parent_requests
  SET applicant_count = (
    SELECT COUNT(*)::INTEGER
    FROM public.applications a
    WHERE a.request_id = v_request_id
      AND a.status IN ('pending', 'reviewing', 'accepted')
  ),
  updated_at = NOW()
  WHERE id = v_request_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_request_applicant_count ON public.applications;
CREATE TRIGGER trg_sync_request_applicant_count
  AFTER INSERT OR UPDATE OF status, request_id OR DELETE
  ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_request_applicant_count();

-- 状态变更时写入 closed_at
CREATE OR REPLACE FUNCTION public.set_request_closed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.lifecycle_status IN ('assigned', 'in_progress', 'completed', 'cancelled')
     AND (OLD.lifecycle_status IS NULL
          OR OLD.lifecycle_status NOT IN ('assigned', 'in_progress', 'completed', 'cancelled')) THEN
    NEW.closed_at := COALESCE(NEW.closed_at, NOW());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_request_closed_at ON public.parent_requests;
CREATE TRIGGER trg_set_request_closed_at
  BEFORE UPDATE OF lifecycle_status ON public.parent_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_request_closed_at();

-- RLS：已审核需求多状态可读（找需求列表 + 详情）
DROP POLICY IF EXISTS "request_select_approved" ON public.parent_requests;
CREATE POLICY "request_select_approved" ON public.parent_requests
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      status = 'approved'
      AND lifecycle_status IN (
        'open', 'matching', 'assigned', 'in_progress', 'completed', 'cancelled'
      )
    )
  );
