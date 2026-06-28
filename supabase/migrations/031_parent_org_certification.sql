-- 家长机构认证：营业执照 + 授权委托书

DO $$ BEGIN
  CREATE TYPE public.org_cert_status AS ENUM ('none', 'pending', 'approved', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS org_cert_status public.org_cert_status DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS org_name TEXT,
  ADD COLUMN IF NOT EXISTS org_license_path TEXT,
  ADD COLUMN IF NOT EXISTS org_authorization_path TEXT,
  ADD COLUMN IF NOT EXISTS org_verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS org_cert_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS org_cert_reviewed_at TIMESTAMPTZ;

-- Storage：机构认证材料（私有）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'org-certifications',
  'org-certifications',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "org_cert_insert_own" ON storage.objects;
CREATE POLICY "org_cert_insert_own"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'org-certifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "org_cert_select_own" ON storage.objects;
CREATE POLICY "org_cert_select_own"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'org-certifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "org_cert_update_own" ON storage.objects;
CREATE POLICY "org_cert_update_own"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'org-certifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'org-certifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "org_cert_delete_own" ON storage.objects;
CREATE POLICY "org_cert_delete_own"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'org-certifications'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "org_cert_admin_select" ON storage.objects;
CREATE POLICY "org_cert_admin_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'org-certifications'
    AND public.is_admin()
  );

-- 非 admin 不可篡改机构认证审核结果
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
  IF NEW.org_verified IS DISTINCT FROM OLD.org_verified THEN
    NEW.org_verified := OLD.org_verified;
  END IF;
  IF NEW.org_cert_status IS DISTINCT FROM OLD.org_cert_status THEN
    NEW.org_cert_status := OLD.org_cert_status;
  END IF;
  IF NEW.org_cert_reviewed_at IS DISTINCT FROM OLD.org_cert_reviewed_at THEN
    NEW.org_cert_reviewed_at := OLD.org_cert_reviewed_at;
  END IF;

  RETURN NEW;
END;
$$;
