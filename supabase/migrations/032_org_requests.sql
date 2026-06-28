-- 机构认证家长：简化需求发布（仅标题 + 描述）

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS is_org_request BOOLEAN DEFAULT FALSE;

COMMENT ON COLUMN public.parent_requests.is_org_request IS '机构认证家长发布的简化需求，不含时薪/周期等字段';

CREATE INDEX IF NOT EXISTS idx_parent_requests_org
  ON public.parent_requests(is_org_request)
  WHERE is_org_request = TRUE;
