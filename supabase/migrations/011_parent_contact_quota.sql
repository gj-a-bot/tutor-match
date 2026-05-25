-- 普通家长主动联系客服撮合额度（默认 1 次）

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS parent_contact_quota INTEGER NOT NULL DEFAULT 1;

COMMENT ON COLUMN public.profiles.parent_contact_quota IS '普通家长剩余可主动联系大学生次数（VIP 不限）';

UPDATE public.profiles
SET parent_contact_quota = 1
WHERE role = 'parent' AND (parent_contact_quota IS NULL OR parent_contact_quota < 0);
