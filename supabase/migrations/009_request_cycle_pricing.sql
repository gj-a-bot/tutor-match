-- 周期制学习订单 + 平台服务费（15%）

DO $$ BEGIN
  CREATE TYPE public.request_duration_type AS ENUM ('short_term', 'long_term');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.parent_requests
  ADD COLUMN IF NOT EXISTS lesson_frequency INTEGER,
  ADD COLUMN IF NOT EXISTS lesson_hours DECIMAL(4, 2),
  ADD COLUMN IF NOT EXISTS expected_duration TEXT,
  ADD COLUMN IF NOT EXISTS duration_weeks INTEGER,
  ADD COLUMN IF NOT EXISTS duration_type public.request_duration_type,
  ADD COLUMN IF NOT EXISTS hourly_rate INTEGER,
  ADD COLUMN IF NOT EXISTS estimated_total_price DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS platform_service_fee DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS tutor_expected_income DECIMAL(10, 2);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS lesson_frequency INTEGER,
  ADD COLUMN IF NOT EXISTS lesson_hours DECIMAL(4, 2),
  ADD COLUMN IF NOT EXISTS duration_weeks INTEGER,
  ADD COLUMN IF NOT EXISTS expected_duration TEXT,
  ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10, 2);

COMMENT ON COLUMN public.parent_requests.lesson_frequency IS '每周上课次数';
COMMENT ON COLUMN public.parent_requests.lesson_hours IS '每次课时（小时）';
COMMENT ON COLUMN public.parent_requests.duration_weeks IS '预计持续周数，用于费用计算';
COMMENT ON COLUMN public.parent_requests.estimated_total_price IS '预计总费用（含平台服务费基数）';
COMMENT ON COLUMN public.parent_requests.platform_service_fee IS '平台服务保障费（总费用×5%，历史数据可能为15%）';
COMMENT ON COLUMN public.parent_requests.tutor_expected_income IS '大学生预计到手收入';
