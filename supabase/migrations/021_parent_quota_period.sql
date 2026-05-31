-- 家长联系额度重置周期（若已执行 018 可跳过，本文件幂等）
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS parent_quota_period TEXT;

COMMENT ON COLUMN public.profiles.parent_quota_period IS '联系额度重置周期 YYYY-MM';
