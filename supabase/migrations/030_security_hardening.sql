-- 安全加固：profiles RLS 收紧 + 敏感字段防篡改

-- ========== 防止普通用户篡改 role / VIP / 封禁状态 ==========
CREATE OR REPLACE FUNCTION public.profiles_guard_sensitive_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    NEW.role := OLD.role;
  END IF;
  IF NEW.parent_membership IS DISTINCT FROM OLD.parent_membership THEN
    NEW.parent_membership := OLD.parent_membership;
  END IF;
  IF NEW.vip_expires_at IS DISTINCT FROM OLD.vip_expires_at THEN
    NEW.vip_expires_at := OLD.vip_expires_at;
  END IF;
  IF NEW.is_banned IS DISTINCT FROM OLD.is_banned THEN
    NEW.is_banned := OLD.is_banned;
  END IF;
  IF NEW.ban_until IS DISTINCT FROM OLD.ban_until THEN
    NEW.ban_until := OLD.ban_until;
  END IF;
  IF NEW.contact_unlocked IS DISTINCT FROM OLD.contact_unlocked THEN
    NEW.contact_unlocked := OLD.contact_unlocked;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_sensitive_update ON public.profiles;
CREATE TRIGGER profiles_guard_sensitive_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_guard_sensitive_update();

-- ========== profiles SELECT：由「全员可读」改为最小必要 ==========
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
CREATE POLICY "profiles_select_admin"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_admin());

-- 聊天对端：仅会话参与者可读对方 profile（展示昵称/头像等）
DROP POLICY IF EXISTS "profiles_select_chat_peer" ON public.profiles;
CREATE POLICY "profiles_select_chat_peer"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chats c
      WHERE (
        (c.parent_id = auth.uid() AND c.tutor_id = profiles.id)
        OR (c.tutor_id = auth.uid() AND c.parent_id = profiles.id)
      )
    )
  );

-- 已审核需求发布者：大学生浏览需求详情时可读家长基础信息
DROP POLICY IF EXISTS "profiles_select_request_owner" ON public.profiles;
CREATE POLICY "profiles_select_request_owner"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_requests pr
      WHERE pr.user_id = profiles.id
        AND pr.status = 'approved'
        AND pr.admin_withdrawn_at IS NULL
    )
  );
