-- 需求起止日期 + 平台服务费 5%

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE;

COMMENT ON COLUMN public.parent_requests.start_date IS '辅导开始日期';
COMMENT ON COLUMN public.parent_requests.end_date IS '辅导结束日期';
COMMENT ON COLUMN public.parent_requests.lesson_hours IS '每周上课小时数';

COMMENT ON COLUMN public.parent_requests.platform_service_fee IS '平台服务保障费（总费用×5%）';

UPDATE public.platform_settings
SET value = '0.05'::jsonb
WHERE key = 'platform_fee_rate';

INSERT INTO public.platform_settings (key, value)
VALUES ('platform_fee_rate', '0.05'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
