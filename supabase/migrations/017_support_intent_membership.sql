-- VIP 会员开通客服意图
DO $$ BEGIN
  ALTER TYPE public.support_intent ADD VALUE 'membership_upgrade';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
