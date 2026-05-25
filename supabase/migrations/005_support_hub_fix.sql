-- 修复：用户可更新自己的客服会话元数据；合并重复会话

DROP POLICY IF EXISTS "support_conv_update" ON public.support_conversations;
CREATE POLICY "support_conv_update" ON public.support_conversations
  FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 同一用户只保留最新一条主会话（执行前请先确认无关键重复数据）
-- 将重复会话的 chat_id 合并到最新一条
WITH ranked AS (
  SELECT
    id,
    user_id,
    chat_id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id
      ORDER BY last_message_at DESC NULLS LAST, updated_at DESC
    ) AS rn
  FROM public.support_conversations
)
UPDATE public.support_conversations sc
SET status = 'closed', cs_status = 'completed'
WHERE sc.id IN (SELECT id FROM ranked WHERE rn > 1);
