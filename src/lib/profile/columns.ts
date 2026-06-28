/** profiles 表查询字段（与 Supabase 实际列保持一致） */
export const PROFILE_SELECT_COLUMNS =
  "id,email,role,display_name,avatar_url,phone,wechat,qq,city,is_banned,contact_unlocked,parent_membership,parent_contact_quota,parent_quota_period,vip_expires_at,trial_lesson_used,replacement_count,replacement_contact_bonus,proactive_contact_frozen,ban_until,org_verified,org_cert_status,org_name,org_cert_submitted_at,org_cert_reviewed_at,created_at,updated_at" as const;

export const TUTOR_PUBLIC_COLUMNS =
  "id,user_id,name,school,major,grade,gender,subjects,experience,bio,hourly_rate,available_times,regions,teaching_mode,tags,avatar_url,certificate_urls,status,view_count,school_verified,reputation_score,order_count,completion_rate,created_at" as const;
