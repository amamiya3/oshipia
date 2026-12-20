CREATE OR REPLACE FUNCTION iche_challenge_private.set_visibility(p_public boolean, p_idol_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 if p_public is null then raise exception 'invalid_visibility'; end if;
 if p_public and not exists(select 1 from auth.users au join auth.identities ai on ai.user_id=au.id where au.id=u and not au.is_anonymous and ai.provider='google') then raise exception 'google_link_required' using errcode='42501'; end if;
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if p_idol_id is null then update iche_challenge_private.profiles set is_public=p_public where user_id=u;
 else update iche_challenge_private.oshis set is_public=p_public where user_id=u and idol_id=p_idol_id;
 if not found then raise exception 'oshi_not_registered'; end if; end if;
 return iche_challenge_private.state();
end $function$;