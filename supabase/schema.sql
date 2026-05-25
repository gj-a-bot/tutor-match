-- 家教兼职平台 - Supabase 数据库 Schema
-- 在 Supabase SQL Editor 中执行此文件

-- 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 用户角色枚举
CREATE TYPE user_role AS ENUM ('parent', 'tutor', 'admin');
CREATE TYPE content_status AS ENUM ('pending', 'approved', 'rejected', 'banned');
CREATE TYPE unlock_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE teaching_mode AS ENUM ('online', 'offline', 'both');

-- 用户资料表（扩展 auth.users）
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  role user_role NOT NULL DEFAULT 'parent',
  display_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  wechat TEXT,
  qq TEXT,
  city TEXT,
  is_banned BOOLEAN DEFAULT FALSE,
  contact_unlocked BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 家教简历
CREATE TABLE public.tutor_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  school TEXT NOT NULL,
  major TEXT,
  grade TEXT,
  gender TEXT,
  subjects TEXT[] NOT NULL DEFAULT '{}',
  experience TEXT,
  bio TEXT,
  hourly_rate INTEGER NOT NULL DEFAULT 0,
  available_times TEXT,
  regions TEXT[] DEFAULT '{}',
  teaching_mode teaching_mode DEFAULT 'both',
  tags TEXT[] DEFAULT '{}',
  avatar_url TEXT,
  certificate_urls TEXT[] DEFAULT '{}',
  status content_status DEFAULT 'pending',
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 家长需求
CREATE TABLE public.parent_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  grade TEXT NOT NULL,
  region TEXT NOT NULL,
  teaching_mode teaching_mode DEFAULT 'both',
  budget_min INTEGER,
  budget_max INTEGER,
  lesson_frequency INTEGER,
  lesson_hours DECIMAL(4, 2),
  expected_duration TEXT,
  duration_weeks INTEGER,
  duration_type TEXT,
  hourly_rate INTEGER,
  estimated_total_price DECIMAL(10, 2),
  platform_service_fee DECIMAL(10, 2),
  tutor_expected_income DECIMAL(10, 2),
  schedule TEXT,
  description TEXT NOT NULL,
  status content_status DEFAULT 'pending',
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 收藏
CREATE TABLE public.favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, tutor_id)
);

-- 聊天会话
CREATE TABLE public.chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_profile_id UUID REFERENCES public.tutor_profiles(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.parent_requests(id) ON DELETE SET NULL,
  last_message TEXT,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, tutor_id)
);

-- 聊天参与者（用于已读状态）
CREATE TABLE public.chat_participants (
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (chat_id, user_id)
);

-- 消息
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  content_masked TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 联系方式解锁申请
CREATE TABLE public.unlock_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status unlock_status DEFAULT 'pending',
  admin_note TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 举报
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  status content_status DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 管理员操作日志
CREATE TABLE public.admin_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 平台收入记录（示例）
CREATE TABLE public.platform_revenue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  amount DECIMAL(10, 2) NOT NULL,
  source TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_tutor_profiles_subjects ON public.tutor_profiles USING GIN(subjects);
CREATE INDEX idx_tutor_profiles_tags ON public.tutor_profiles USING GIN(tags);
CREATE INDEX idx_tutor_profiles_status ON public.tutor_profiles(status);
CREATE INDEX idx_tutor_profiles_rate ON public.tutor_profiles(hourly_rate);
CREATE INDEX idx_parent_requests_subject ON public.parent_requests(subject);
CREATE INDEX idx_parent_requests_status ON public.parent_requests(status);
CREATE INDEX idx_messages_chat ON public.messages(chat_id, created_at DESC);
CREATE INDEX idx_chats_participants ON public.chats(parent_id, tutor_id);

-- updated_at 触发器
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tutor_profiles_updated_at BEFORE UPDATE ON public.tutor_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER parent_requests_updated_at BEFORE UPDATE ON public.parent_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 新用户注册时创建 profile（必须 SET search_path，否则注册会报 Database error）
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  selected_role public.user_role;
  user_email TEXT;
  user_display_name TEXT;
  meta_role TEXT;
BEGIN
  meta_role := NEW.raw_user_meta_data->>'role';
  IF meta_role IN ('parent', 'tutor', 'admin') THEN
    selected_role := meta_role::public.user_role;
  ELSE
    selected_role := 'parent'::public.user_role;
  END IF;

  user_email := COALESCE(
    NULLIF(TRIM(NEW.email), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'email'), ''),
    NEW.id::text || '@users.local'
  );

  user_display_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), ''),
    split_part(user_email, '@', 1),
    '用户'
  );

  INSERT INTO public.profiles (id, email, role, display_name)
  VALUES (NEW.id, user_email, selected_role, user_display_name)
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;

-- 启用 Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chats;

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unlock_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_revenue ENABLE ROW LEVEL SECURITY;

-- 辅助函数：是否管理员
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_banned = FALSE
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 辅助函数：联系方式是否已解锁（双方任一解锁申请通过）
CREATE OR REPLACE FUNCTION public.contact_unlocked_for(user_a UUID, user_b UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.unlock_requests ur
    JOIN public.chats c ON c.id = ur.chat_id
    WHERE ur.status = 'approved'
      AND (
        (ur.requester_id = user_a AND ur.target_id = user_b)
        OR (ur.requester_id = user_b AND ur.target_id = user_a)
      )
  ) OR public.is_admin();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- profiles 策略
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_admin_update" ON public.profiles FOR UPDATE
  USING (public.is_admin());
CREATE POLICY "profiles_admin_delete" ON public.profiles FOR DELETE
  USING (public.is_admin());

-- tutor_profiles 策略
CREATE POLICY "tutor_select_approved" ON public.tutor_profiles FOR SELECT
  USING (status = 'approved' OR user_id = auth.uid() OR public.is_admin());
CREATE POLICY "tutor_insert_own" ON public.tutor_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutor_update_own" ON public.tutor_profiles FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "tutor_delete_own" ON public.tutor_profiles FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- parent_requests 策略
CREATE POLICY "request_select_approved" ON public.parent_requests FOR SELECT
  USING (status = 'approved' OR user_id = auth.uid() OR public.is_admin());
CREATE POLICY "request_insert_own" ON public.parent_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "request_update_own" ON public.parent_requests FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "request_delete_own" ON public.parent_requests FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- favorites
CREATE POLICY "favorites_own" ON public.favorites FOR ALL
  USING (auth.uid() = user_id);

-- chats
CREATE POLICY "chats_participants" ON public.chats FOR SELECT
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());
CREATE POLICY "chats_insert" ON public.chats FOR INSERT
  WITH CHECK (parent_id = auth.uid() OR tutor_id = auth.uid());
CREATE POLICY "chats_update" ON public.chats FOR UPDATE
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

-- chat_participants
CREATE POLICY "chat_participants_own" ON public.chat_participants FOR ALL
  USING (user_id = auth.uid() OR public.is_admin());

-- messages
CREATE POLICY "messages_select" ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.chats c
      WHERE c.id = chat_id AND (c.parent_id = auth.uid() OR c.tutor_id = auth.uid())
    ) OR public.is_admin()
  );
CREATE POLICY "messages_insert" ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.chats c
      WHERE c.id = chat_id AND (c.parent_id = auth.uid() OR c.tutor_id = auth.uid())
    )
  );

-- unlock_requests
CREATE POLICY "unlock_select" ON public.unlock_requests FOR SELECT
  USING (requester_id = auth.uid() OR target_id = auth.uid() OR public.is_admin());
CREATE POLICY "unlock_insert" ON public.unlock_requests FOR INSERT
  WITH CHECK (requester_id = auth.uid());
CREATE POLICY "unlock_admin" ON public.unlock_requests FOR UPDATE
  USING (public.is_admin());

-- reports
CREATE POLICY "reports_insert" ON public.reports FOR INSERT
  WITH CHECK (reporter_id = auth.uid());
CREATE POLICY "reports_admin" ON public.reports FOR ALL
  USING (public.is_admin());

-- admin_logs & revenue
CREATE POLICY "admin_logs_admin" ON public.admin_logs FOR ALL USING (public.is_admin());
CREATE POLICY "revenue_admin" ON public.platform_revenue FOR ALL USING (public.is_admin());
