-- 机构需求受众：面向大学生招聘 / 面向家长展示

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS org_audience TEXT;

COMMENT ON COLUMN public.parent_requests.org_audience IS
  '机构需求受众：tutor=招聘兼职（大学生可见），parent=机构服务（家长可见）；非机构需求为 NULL';

-- 历史机构需求默认视为面向大学生的招聘帖
UPDATE public.parent_requests
SET org_audience = 'tutor'
WHERE is_org_request = TRUE
  AND org_audience IS NULL;

CREATE INDEX IF NOT EXISTS idx_parent_requests_org_audience
  ON public.parent_requests(org_audience)
  WHERE is_org_request = TRUE;
