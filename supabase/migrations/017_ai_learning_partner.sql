-- AI 学习伙伴系统
-- 新增: AI对话、能力画像、智能匹配、学习进展报告

-- 枚举类型
DO $$ BEGIN
  CREATE TYPE public.ai_message_role AS ENUM ('user', 'assistant', 'system');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.report_period AS ENUM ('weekly', 'biweekly', 'monthly');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================
-- 表 1: ai_chat_sessions — AI 对话会话
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ai_chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  grade TEXT,
  title TEXT,
  message_count INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_sessions_user
  ON public.ai_chat_sessions(user_id, last_message_at DESC);

ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_sessions_own" ON public.ai_chat_sessions;
CREATE POLICY "ai_sessions_own" ON public.ai_chat_sessions FOR ALL
  USING (user_id = auth.uid() OR public.is_admin());

-- ============================================================
-- 表 2: ai_chat_messages — 对话消息
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.ai_chat_sessions(id) ON DELETE CASCADE,
  role public.ai_message_role NOT NULL,
  content TEXT NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_session
  ON public.ai_chat_messages(session_id, created_at);

ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_messages_select" ON public.ai_chat_messages;
CREATE POLICY "ai_messages_select" ON public.ai_chat_messages FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.ai_chat_sessions s
            WHERE s.id = session_id AND s.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "ai_messages_insert" ON public.ai_chat_messages;
CREATE POLICY "ai_messages_insert" ON public.ai_chat_messages FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.ai_chat_sessions s
            WHERE s.id = session_id AND s.user_id = auth.uid())
  );

-- ============================================================
-- 表 3: student_ability_profiles — 学生能力画像
-- ============================================================
CREATE TABLE IF NOT EXISTS public.student_ability_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  grade TEXT,
  knowledge_points JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT,
  weak_points TEXT[] DEFAULT '{}',
  strong_points TEXT[] DEFAULT '{}',
  learning_style TEXT,
  total_interactions INTEGER NOT NULL DEFAULT 0,
  profile_version INTEGER NOT NULL DEFAULT 1,
  last_analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_user_id, subject)
);

CREATE INDEX IF NOT EXISTS idx_ability_subject
  ON public.student_ability_profiles(subject);
CREATE INDEX IF NOT EXISTS idx_ability_weak
  ON public.student_ability_profiles USING GIN(weak_points);
CREATE INDEX IF NOT EXISTS idx_ability_student
  ON public.student_ability_profiles(student_user_id);

ALTER TABLE public.student_ability_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ability_select" ON public.student_ability_profiles;
CREATE POLICY "ability_select" ON public.student_ability_profiles FOR SELECT
  USING (
    student_user_id = auth.uid()
    OR parent_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "ability_system_write" ON public.student_ability_profiles;
CREATE POLICY "ability_system_write" ON public.student_ability_profiles FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ability_system_update" ON public.student_ability_profiles;
CREATE POLICY "ability_system_update" ON public.student_ability_profiles FOR UPDATE
  USING (public.is_admin());

-- ============================================================
-- 表 4: ai_match_recommendations — 匹配推荐记录
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ai_match_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ability_profile_id UUID REFERENCES public.student_ability_profiles(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  recommended_tutors JSONB NOT NULL DEFAULT '[]'::jsonb,
  match_count INTEGER NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days')
);

CREATE INDEX IF NOT EXISTS idx_match_recommend_student
  ON public.ai_match_recommendations(student_user_id, created_at DESC);

ALTER TABLE public.ai_match_recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "match_rec_select" ON public.ai_match_recommendations;
CREATE POLICY "match_rec_select" ON public.ai_match_recommendations FOR SELECT
  USING (
    student_user_id = auth.uid()
    OR parent_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "match_rec_system" ON public.ai_match_recommendations;
CREATE POLICY "match_rec_system" ON public.ai_match_recommendations FOR ALL
  USING (public.is_admin());

-- ============================================================
-- 表 5: learning_progress_reports — 学习进展报告
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_progress_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period public.report_period NOT NULL DEFAULT 'weekly',
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  report_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  overall_summary TEXT,
  ai_sessions_count INTEGER DEFAULT 0,
  questions_asked INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_user_id, parent_user_id, period_start, period)
);

CREATE INDEX IF NOT EXISTS idx_progress_parent
  ON public.learning_progress_reports(parent_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_progress_student
  ON public.learning_progress_reports(student_user_id, period_start DESC);

ALTER TABLE public.learning_progress_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "progress_select" ON public.learning_progress_reports;
CREATE POLICY "progress_select" ON public.learning_progress_reports FOR SELECT
  USING (
    parent_user_id = auth.uid()
    OR student_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "progress_system" ON public.learning_progress_reports;
CREATE POLICY "progress_system" ON public.learning_progress_reports FOR ALL
  USING (public.is_admin());

-- ============================================================
-- updated_at 触发器
-- ============================================================
CREATE TRIGGER ai_chat_sessions_updated_at
  BEFORE UPDATE ON public.ai_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER student_ability_profiles_updated_at
  BEFORE UPDATE ON public.student_ability_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 平台配置 (AI 相关)
-- ============================================================
INSERT INTO public.platform_settings (key, value)
VALUES
  ('ai_daily_limit_free', '10'::jsonb),
  ('ai_daily_limit_vip', '100'::jsonb),
  ('ai_max_tokens_per_msg', '2000'::jsonb),
  ('ai_ability_min_interactions', '5'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_chat_messages;
