-- 家长会员：VIP 需求优先展示、月度联系额度周期
ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS featured_priority INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_parent_requests_featured
  ON public.parent_requests(featured_priority DESC, created_at DESC)
  WHERE status = 'approved' AND lifecycle_status = 'open';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS parent_quota_period TEXT;

COMMENT ON COLUMN public.parent_requests.featured_priority IS 'VIP 家长发布的需求置顶权重';
COMMENT ON COLUMN public.profiles.parent_quota_period IS '联系额度重置周期 YYYY-MM';
