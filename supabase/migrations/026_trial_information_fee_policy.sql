-- 试课信息费政策：发布时家长确认；试课不满意时 50% 平台 / 50% 退还家长

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS trial_fee_policy_ack_at TIMESTAMPTZ;

COMMENT ON COLUMN public.parent_requests.trial_fee_policy_ack_at IS
  '家长发布需求时确认试课信息费结算规则的时间';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS information_fee_amount DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS trial_unsatisfied_settled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS trial_platform_retention DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS trial_parent_refund DECIMAL(10, 2);

COMMENT ON COLUMN public.orders.information_fee_amount IS
  '关联需求的信息费（平台保证金），试课不满意结算基数';
COMMENT ON COLUMN public.orders.trial_platform_retention IS
  '试课不满意：平台保留的信息费';
COMMENT ON COLUMN public.orders.trial_parent_refund IS
  '试课不满意：退还家长的信息费';
