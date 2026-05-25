-- 客服中台：一用户一会话 + 未读/状态/消息元数据

DO $$ BEGIN
  CREATE TYPE public.cs_queue_status AS ENUM ('pending', 'replied', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.support_conversations
  ADD COLUMN IF NOT EXISTS last_message TEXT,
  ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS unread_count_user INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unread_count_admin INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cs_status public.cs_queue_status DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_support_conv_cs_status ON public.support_conversations(cs_status, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_conv_last_at ON public.support_conversations(last_message_at DESC NULLS LAST);

-- 每用户仅一条主客服会话（历史重复数据需人工合并后再加唯一约束）
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_support_conv_user_unique ON public.support_conversations(user_id);

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS message_type TEXT NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS metadata JSONB;

CREATE INDEX IF NOT EXISTS idx_messages_type ON public.messages(message_type) WHERE message_type <> 'text';

-- 同步已有会话的最后消息
UPDATE public.support_conversations sc
SET
  last_message = c.last_message,
  last_message_at = c.last_message_at
FROM public.chats c
WHERE sc.chat_id = c.id
  AND sc.last_message IS NULL;
