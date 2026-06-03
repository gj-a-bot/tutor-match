-- 修复 AI 会话 RLS：允许用户插入自己的会话

DROP POLICY IF EXISTS "ai_sessions_own" ON public.ai_chat_sessions;

CREATE POLICY "ai_sessions_select" ON public.ai_chat_sessions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "ai_sessions_insert" ON public.ai_chat_sessions
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "ai_sessions_update" ON public.ai_chat_sessions
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "ai_sessions_delete" ON public.ai_chat_sessions
  FOR DELETE USING (user_id = auth.uid() OR public.is_admin());
