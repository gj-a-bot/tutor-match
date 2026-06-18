-- 试课不满意：换人 / 退出 两种处理方式

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS replacement_contact_bonus INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS proactive_contact_frozen BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.profiles.replacement_contact_bonus IS
  '试课不满意换人后赠送的免费主动联系次数（不扣月度额度）';
COMMENT ON COLUMN public.profiles.proactive_contact_frozen IS
  '试课不满意退出后，普通家长不可再主动联系，仅可等学生投递';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS trial_outcome TEXT;

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_trial_outcome_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_trial_outcome_check
  CHECK (trial_outcome IS NULL OR trial_outcome IN ('replace', 'exit'));

COMMENT ON COLUMN public.orders.trial_outcome IS
  '试课不满意处理方式：replace=换人，exit=退出';
