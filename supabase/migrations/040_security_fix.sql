-- 040 安全修复
-- 覆盖问题：
--   #1 注册可自选 role='admin'（绕过网页直接注册管理员）
--   #3 tutor_profiles / parent_requests 属主可自行将 status 改为 'approved'、
--      自行置 school_verified=true、自行清除 admin_withdrawn_at
--
-- 未在本文档处理：
--   #2 手机号已注册时覆写他人资料 -> 代码修复（src/lib/auth/phone-register-server.ts）
--   #4 profiles_select_request_owner 泄露家长整行资料 -> 需与服务端接口/页面一同调整，
--      直接 DROP 会打断需求详情页，故未纳入本迁移
--
-- 执行方式：在测试库先跑，并验证「注册 / 发布 / 后台审核 / 后台下架」四条流程，
-- 最后检查文末查出的管理员名单。

-- ============================================================================
-- #1 注册不可自选 admin
--    与线上定义的差异仅有两处：允许的 meta_role 去掉 'admin'；冲突时不再覆盖已有 role。
--    机构账号不受影响：profiles.role 枚举仅 parent/tutor/admin，机构身份走 account_type。
-- ============================================================================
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
  IF meta_role IN ('parent', 'tutor') THEN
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
    -- 不覆盖已有 role：避免重复触发时把既有权限改写
    display_name = EXCLUDED.display_name,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

-- ============================================================================
-- #3 审核字段防自改
--    仅拦截前端直连（anon / authenticated）。服务端 service_role / postgres 与
--    管理员（is_admin）不受影响 —— 后台审核、下架写库依赖这一放行条件。
--    采用 RAISE 而非静默回写 NEW := OLD，避免前端误以为保存成功。
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_review_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  n JSONB := to_jsonb(NEW);
  o JSONB := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE '{}'::jsonb END;
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF n->>'status' = 'approved' AND o->>'status' IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION '审核状态只能由管理员设置';
  END IF;

  IF TG_TABLE_NAME = 'tutor_profiles' AND n->>'school_verified' = 'true'
     AND o->>'school_verified' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION '学校认证只能由管理员设置';
  END IF;

  IF TG_OP = 'UPDATE' AND o->>'admin_withdrawn_at' IS NOT NULL
     AND n->>'admin_withdrawn_at' IS DISTINCT FROM o->>'admin_withdrawn_at' THEN
    RAISE EXCEPTION '下架状态只能由管理员修改';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_review_fields ON public.tutor_profiles;
CREATE TRIGGER guard_review_fields BEFORE INSERT OR UPDATE ON public.tutor_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_fields();

DROP TRIGGER IF EXISTS guard_review_fields ON public.parent_requests;
CREATE TRIGGER guard_review_fields BEFORE INSERT OR UPDATE ON public.parent_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_fields();

-- ============================================================================
-- 执行后检查：有没有不认识的管理员
-- 如有非本人账号，立即降权并排查注册入口日志。
-- ============================================================================
SELECT id, email, phone, created_at FROM public.profiles WHERE role = 'admin';
