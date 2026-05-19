-- ============================================================
-- 修复注册报错: Database error saving new user
-- 在 Supabase Dashboard → SQL Editor 中执行本文件
-- ============================================================

-- 1. email 允许为空（部分登录方式下 auth.users.email 可能为空）
ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;

-- 2. 允许用户注册后自行写入 profile（触发器失败时的兜底）
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- 3. 拆分 admin 策略，避免 FOR ALL 干扰 INSERT
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;

DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "profiles_admin_delete" ON public.profiles;
CREATE POLICY "profiles_admin_delete" ON public.profiles
  FOR DELETE
  USING (public.is_admin());

-- 4. 修复新用户触发器（必须 SET search_path，否则枚举/表解析失败）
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
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'handle_new_user failed for %: %', NEW.id, SQLERRM;
    RAISE;
END;
$$;

-- 5. 重建触发器（兼容不同 PG 版本）
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 若上面报错，请改用下面这行（二选一）:
-- FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. 确保函数权限
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
