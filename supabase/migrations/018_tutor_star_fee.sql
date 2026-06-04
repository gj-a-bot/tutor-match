-- 大学生星级抽佣：VIP 家长评分平均后向下取整，0 星抽 10% … 5 星抽 5%

ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS star_level INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.tutor_profiles.star_level IS 'VIP 家长评星均值向下取整（0=暂无评价，1-5）';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tutor_star_level INTEGER,
  ADD COLUMN IF NOT EXISTS tutor_fee_rate DECIMAL(5, 4);

COMMENT ON COLUMN public.orders.tutor_star_level IS '结算时大学生星级快照';
COMMENT ON COLUMN public.orders.tutor_fee_rate IS '结算时大学生抽佣比例快照（0~1）';

-- 家长端保证金展示比例
UPDATE public.platform_settings
SET value = '0.10'::jsonb
WHERE key = 'platform_fee_rate';

INSERT INTO public.platform_settings (key, value)
VALUES ('platform_fee_rate', '0.10'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
