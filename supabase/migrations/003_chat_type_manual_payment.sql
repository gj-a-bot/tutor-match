-- chat_type 枚举 + 人工收款审核流程
-- 在 Supabase SQL Editor 执行（需先执行 002_platform_guarantee.sql）

-- ========== chat_type 枚举 ==========
DO $$ BEGIN
  CREATE TYPE public.chat_type AS ENUM ('support', 'order', 'system');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 将 TEXT 列迁移为 ENUM（兼容已执行 002 的库）
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'chats' AND column_name = 'chat_type'
      AND udt_name = 'text'
  ) THEN
    UPDATE public.chats
    SET chat_type = 'support'
    WHERE chat_type IS NULL
       OR chat_type NOT IN ('support', 'order', 'system');

    ALTER TABLE public.chats ALTER COLUMN chat_type DROP DEFAULT;
    ALTER TABLE public.chats
      ALTER COLUMN chat_type TYPE public.chat_type
      USING chat_type::public.chat_type;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'chats' AND column_name = 'chat_type'
  ) THEN
    ALTER TABLE public.chats
      ADD COLUMN chat_type public.chat_type NOT NULL DEFAULT 'support';
  END IF;
END $$;

ALTER TABLE public.chats
  ALTER COLUMN chat_type SET DEFAULT 'support'::public.chat_type;

ALTER TABLE public.chats
  ALTER COLUMN chat_type SET NOT NULL;

ALTER TABLE public.chats
  ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_chats_type ON public.chats(chat_type);
CREATE INDEX IF NOT EXISTS idx_chats_order ON public.chats(order_id) WHERE order_id IS NOT NULL;

-- 历史客服会话：参与者含管理员则标记为 support
UPDATE public.chats c
SET chat_type = 'support'::public.chat_type
WHERE c.chat_type IS DISTINCT FROM 'support'::public.chat_type
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id IN (c.parent_id, c.tutor_id) AND p.role = 'admin'
  );

-- ========== 人工收款状态 ==========
DO $$ BEGIN
  CREATE TYPE public.manual_payment_status AS ENUM (
    'none',
    'match_confirmed',
    'awaiting_payment',
    'payment_submitted',
    'payment_confirmed'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.support_conversations
  ADD COLUMN IF NOT EXISTS payment_status public.manual_payment_status DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS match_amount DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS match_lesson_count INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS match_schedule TEXT,
  ADD COLUMN IF NOT EXISTS match_teaching_mode public.teaching_mode,
  ADD COLUMN IF NOT EXISTS match_notes TEXT,
  ADD COLUMN IF NOT EXISTS matched_tutor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payment_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL;

-- ========== 订单：人工到账 / 结算 ==========
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS payment_reference TEXT,
  ADD COLUMN IF NOT EXISTS payment_confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS settled_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_note TEXT;

-- 平台收款码（人工配置，非支付 SDK）
INSERT INTO public.platform_settings (key, value)
VALUES
  ('payment_qr_wechat', '{"url":"","note":"微信收款码图片 URL"}'::jsonb),
  ('payment_qr_alipay', '{"url":"","note":"支付宝收款码图片 URL"}'::jsonb),
  ('payment_instructions', '"请使用微信或支付宝扫码付款，付款后点击「我已付款」等待客服确认。"'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- admin_assignments.order_id 外键（若表已存在）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'admin_assignments_order_id_fkey'
  ) THEN
    ALTER TABLE public.admin_assignments
      ADD CONSTRAINT admin_assignments_order_id_fkey
      FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL;
  END IF;
EXCEPTION WHEN others THEN NULL;
END $$;
