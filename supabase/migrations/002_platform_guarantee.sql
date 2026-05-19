-- 学习互助平台：会员制 + 托管订单 + 防私下交易 + 信誉体系
-- 在 Supabase SQL Editor 执行（可重复执行部分使用 IF NOT EXISTS）

-- ========== 枚举 ==========
DO $$ BEGIN
  CREATE TYPE public.parent_membership AS ENUM ('free', 'vip');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled', 'disputed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.escrow_status AS ENUM ('pending', 'held', 'released', 'refunded');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM ('pending', 'reviewing', 'accepted', 'rejected', 'withdrawn');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.support_intent AS ENUM (
    'general', 'contact_tutor', 'contact_parent', 'match_request', 'complaint', 'order_help'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.conversation_status AS ENUM ('open', 'assigned', 'resolved', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.violation_category AS ENUM (
    'private_contact', 'no_show', 'late_leave', 'malicious_cancel', 'malicious_complaint', 'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.penalty_action AS ENUM (
    'warning', 'fee_deduct_30', 'ban_7d', 'ban_30d', 'ban_permanent', 'revoke_vip'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ========== profiles 扩展 ==========
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS parent_membership public.parent_membership DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS vip_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS trial_lesson_used BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS replacement_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ban_until TIMESTAMPTZ;

-- ========== tutor_profiles 扩展 ==========
ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS student_id_url TEXT,
  ADD COLUMN IF NOT EXISTS school_verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS reputation_score INTEGER DEFAULT 100,
  ADD COLUMN IF NOT EXISTS order_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completion_rate DECIMAL(5,2) DEFAULT 100,
  ADD COLUMN IF NOT EXISTS no_show_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS suspended_until TIMESTAMPTZ;

-- ========== chats：仅客服/订单/系统会话（003 将 TEXT 升级为 chat_type ENUM）==========
ALTER TABLE public.chats
  ADD COLUMN IF NOT EXISTS chat_type TEXT DEFAULT 'support',
  ADD COLUMN IF NOT EXISTS support_conversation_id UUID;

-- ========== 平台配置 ==========
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.platform_settings (key, value)
VALUES ('platform_fee_rate', '0.15'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ========== 简历投递 ==========
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.parent_requests(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_profile_id UUID REFERENCES public.tutor_profiles(id) ON DELETE SET NULL,
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cover_message TEXT,
  status public.application_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(request_id, tutor_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_parent ON public.applications(parent_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_tutor ON public.applications(tutor_id, status);

-- ========== 客服撮合会话 ==========
CREATE TABLE IF NOT EXISTS public.support_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  intent public.support_intent NOT NULL DEFAULT 'general',
  status public.conversation_status DEFAULT 'open',
  related_tutor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  related_request_id UUID REFERENCES public.parent_requests(id) ON DELETE SET NULL,
  related_application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  chat_id UUID REFERENCES public.chats(id) ON DELETE SET NULL,
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_conv_user ON public.support_conversations(user_id, status);

-- ========== 管理员分配跟进 ==========
CREATE TABLE IF NOT EXISTS public.admin_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  tutor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_id UUID,
  notes TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========== 订单与托管 ==========
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_id UUID REFERENCES public.parent_requests(id) ON DELETE SET NULL,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  platform_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
  tutor_income DECIMAL(10, 2) NOT NULL DEFAULT 0,
  lesson_count INTEGER DEFAULT 1,
  is_trial BOOLEAN DEFAULT FALSE,
  status public.order_status DEFAULT 'pending',
  escrow_status public.escrow_status DEFAULT 'pending',
  support_conversation_id UUID REFERENCES public.support_conversations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_parent ON public.orders(parent_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_tutor ON public.orders(tutor_id, status);

-- ========== 信誉 / 违规 / 处罚 ==========
CREATE TABLE IF NOT EXISTS public.user_reputation (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 100,
  violation_count INTEGER DEFAULT 0,
  completed_orders INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.violations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category public.violation_category NOT NULL,
  description TEXT NOT NULL,
  related_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penalties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  violation_id UUID REFERENCES public.violations(id) ON DELETE SET NULL,
  action public.penalty_action NOT NULL,
  reason TEXT,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========== 投诉（VIP 家长） ==========
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  status public.content_status DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========== 触发器：新用户信誉分 ==========
CREATE OR REPLACE FUNCTION public.ensure_user_reputation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_reputation (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_reputation ON public.profiles;
CREATE TRIGGER on_profile_reputation
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.ensure_user_reputation();

-- ========== 辅助函数 ==========
CREATE OR REPLACE FUNCTION public.is_vip_parent(user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = user_id
      AND p.role = 'parent'
      AND p.parent_membership = 'vip'
      AND (p.vip_expires_at IS NULL OR p.vip_expires_at > NOW())
      AND p.is_banned = FALSE
      AND (p.ban_until IS NULL OR p.ban_until < NOW())
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_account_active(user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = user_id
      AND p.is_banned = FALSE
      AND (p.ban_until IS NULL OR p.ban_until < NOW())
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ========== RLS ==========
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reputation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.penalties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

-- platform_settings: 所有人可读费率，仅管理员可写
DROP POLICY IF EXISTS "settings_select" ON public.platform_settings;
CREATE POLICY "settings_select" ON public.platform_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "settings_admin" ON public.platform_settings;
CREATE POLICY "settings_admin" ON public.platform_settings FOR ALL USING (public.is_admin());

-- applications
DROP POLICY IF EXISTS "applications_select" ON public.applications;
CREATE POLICY "applications_select" ON public.applications FOR SELECT USING (
  tutor_id = auth.uid() OR parent_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "applications_insert_tutor" ON public.applications;
CREATE POLICY "applications_insert_tutor" ON public.applications FOR INSERT
  WITH CHECK (tutor_id = auth.uid());
DROP POLICY IF EXISTS "applications_update" ON public.applications;
CREATE POLICY "applications_update" ON public.applications FOR UPDATE
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

-- support_conversations
DROP POLICY IF EXISTS "support_conv_select" ON public.support_conversations;
CREATE POLICY "support_conv_select" ON public.support_conversations FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "support_conv_insert" ON public.support_conversations;
CREATE POLICY "support_conv_insert" ON public.support_conversations FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- admin_assignments: 仅管理员
DROP POLICY IF EXISTS "admin_assign_admin" ON public.admin_assignments;
CREATE POLICY "admin_assign_admin" ON public.admin_assignments FOR ALL USING (public.is_admin());

-- orders
DROP POLICY IF EXISTS "orders_select" ON public.orders;
CREATE POLICY "orders_select" ON public.orders FOR SELECT USING (
  parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "orders_insert" ON public.orders;
CREATE POLICY "orders_insert" ON public.orders FOR INSERT
  WITH CHECK (parent_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "orders_update" ON public.orders;
CREATE POLICY "orders_update" ON public.orders FOR UPDATE
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

-- reputation / violations / penalties
DROP POLICY IF EXISTS "reputation_select" ON public.user_reputation;
CREATE POLICY "reputation_select" ON public.user_reputation FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "reputation_admin" ON public.user_reputation;
CREATE POLICY "reputation_admin" ON public.user_reputation FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "violations_select" ON public.violations;
CREATE POLICY "violations_select" ON public.violations FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "violations_admin" ON public.violations;
CREATE POLICY "violations_admin" ON public.violations FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "penalties_select" ON public.penalties;
CREATE POLICY "penalties_select" ON public.penalties FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "penalties_admin" ON public.penalties;
CREATE POLICY "penalties_admin" ON public.penalties FOR ALL USING (public.is_admin());

-- complaints: VIP 家长可发起
DROP POLICY IF EXISTS "complaints_select" ON public.complaints;
CREATE POLICY "complaints_select" ON public.complaints FOR SELECT USING (
  parent_id = auth.uid() OR public.is_admin()
);
DROP POLICY IF EXISTS "complaints_insert" ON public.complaints;
CREATE POLICY "complaints_insert" ON public.complaints FOR INSERT
  WITH CHECK (parent_id = auth.uid() AND public.is_vip_parent(auth.uid()));

DROP POLICY IF EXISTS "complaints_admin" ON public.complaints;
CREATE POLICY "complaints_admin" ON public.complaints FOR UPDATE USING (public.is_admin());

-- 禁止用户间直接建聊（仅允许与管理员客服会话）
-- 通过应用层拦截；DB 层 chats_insert 保留但 chat_type 应为 support

ALTER PUBLICATION supabase_realtime ADD TABLE public.support_conversations;
