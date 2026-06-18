-- 简历有效字数：简介 + 经验（去空白），用于首页/找学长同热度或同评分时的展示排序
ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS resume_char_count integer
  GENERATED ALWAYS AS (
    char_length(
      regexp_replace(
        coalesce(bio, '') || coalesce(experience, ''),
        '\s',
        '',
        'g'
      )
    )
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_tutor_profiles_browse_display_sort
  ON public.tutor_profiles (
    status,
    avg_rating DESC NULLS LAST,
    resume_char_count DESC,
    created_at DESC
  )
  WHERE status = 'approved' AND admin_withdrawn_at IS NULL;
