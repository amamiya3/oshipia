CREATE OR REPLACE FUNCTION public.iche_challenge_withdraw(p_user_id uuid, p_phase text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE blocked boolean; paths jsonb; n integer;
BEGIN
 IF p_phase NOT IN ('prepare','finish') OR p_user_id IS NULL THEN RAISE EXCEPTION 'withdraw_invalid'; END IF;
 -- Lock the exact verified caller's Auth row. Prevent concurrent admin membership creation and deletion.
 PERFORM 1 FROM auth.users WHERE id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'withdraw_missing'; END IF;
 IF EXISTS(SELECT 1 FROM public.iche_admins WHERE user_id=p_user_id) THEN RAISE EXCEPTION 'withdraw_admin_protected'; END IF;
 PERFORM 1 FROM iche_challenge_private.profiles WHERE user_id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'withdraw_missing'; END IF;
 -- A challenge-only account must not own data outside this feature. Staging lacks these tables.
 IF to_regclass('public.iche_applications') IS NOT NULL THEN
  EXECUTE 'select exists(select 1 from public.iche_applications where applicant_id=$1 or reviewed_by=$1)' INTO blocked USING p_user_id;
  IF blocked THEN RAISE EXCEPTION 'withdraw_other_data'; END IF;
 END IF;
 IF to_regclass('public.iche_collections') IS NOT NULL THEN
  EXECUTE 'select exists(select 1 from public.iche_collections where user_id=$1)' INTO blocked USING p_user_id;
  IF blocked THEN RAISE EXCEPTION 'withdraw_other_data'; END IF;
 END IF;
 IF to_regclass('public.iche_favorites') IS NOT NULL THEN
  EXECUTE 'select exists(select 1 from public.iche_favorites where user_id=$1)' INTO blocked USING p_user_id;
  IF blocked THEN RAISE EXCEPTION 'withdraw_other_data'; END IF;
 END IF;
 IF to_regclass('public.iche_admin_notes') IS NOT NULL THEN
  EXECUTE 'select exists(select 1 from public.iche_admin_notes where author_id=$1)' INTO blocked USING p_user_id;
  IF blocked THEN RAISE EXCEPTION 'withdraw_admin_protected'; END IF;
 END IF;
 IF to_regclass('public.iche_audit') IS NOT NULL THEN
  EXECUTE 'select exists(select 1 from public.iche_audit where actor_id=$1)' INTO blocked USING p_user_id;
  IF blocked THEN RAISE EXCEPTION 'withdraw_admin_protected'; END IF;
 END IF;
 IF EXISTS(SELECT 1 FROM storage.objects WHERE owner_id=p_user_id::text AND (bucket_id<>'iche-challenge-memories' OR split_part(name,'/',1)<>p_user_id::text)) THEN RAISE EXCEPTION 'withdraw_other_data'; END IF;
 IF EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='iche-challenge-memories' AND split_part(name,'/',1)=p_user_id::text AND owner_id IS DISTINCT FROM p_user_id::text) THEN RAISE EXCEPTION 'withdraw_other_data'; END IF;
 SELECT coalesce(jsonb_agg(name ORDER BY name),'[]'::jsonb) INTO paths FROM storage.objects WHERE bucket_id='iche-challenge-memories' AND owner_id=p_user_id::text AND split_part(name,'/',1)=p_user_id::text;
 IF p_phase='prepare' THEN
   UPDATE iche_challenge_private.profiles SET suspended=true,is_public=false WHERE user_id=p_user_id;
   RETURN jsonb_build_object('paths',paths);
 END IF;
 IF jsonb_array_length(paths)>0 THEN RAISE EXCEPTION 'withdraw_photo_pending'; END IF;
 IF NOT EXISTS(SELECT 1 FROM iche_challenge_private.profiles WHERE user_id=p_user_id AND suspended AND NOT is_public) THEN RAISE EXCEPTION 'withdraw_not_prepared'; END IF;
 -- Cascades only the caller's auth-linked challenge data; other data was protected above.
 DELETE FROM auth.users WHERE id=p_user_id;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'withdraw_missing'; END IF;
 RETURN jsonb_build_object('deleted',true);
END $$;
REVOKE ALL ON FUNCTION public.iche_challenge_withdraw(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.iche_challenge_withdraw(uuid,text) TO service_role;