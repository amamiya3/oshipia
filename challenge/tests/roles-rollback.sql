insert into auth.users(id,aud,role) values ('fa19d210-beb5-4a32-ad18-be2ab7ac0001','authenticated','authenticated');
create temp table challenge_test_ids as select i.id as idol_id from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.published and g.published limit 1;
grant select on challenge_test_ids to authenticated,anon;
set local role authenticated;
select set_config('request.jwt.claim.sub','fa19d210-beb5-4a32-ad18-be2ab7ac0001',true);
do $test$ declare idol uuid; s jsonb; begin
 select idol_id into idol from challenge_test_ids;
 s:=public.iche_challenge_setup('test role 123','cat','heart',idol);
 if s->>'registered'<>'true' then raise exception 'setup failed'; end if;
 s:=public.iche_challenge_equip('avatar','bear');
 if s->>'avatar'<>'bear' then raise exception 'equip failed'; end if;
 begin update iche_challenge_private.profiles set points=999; raise exception 'direct write succeeded'; exception when insufficient_privilege then null; end;
 perform public.iche_challenge_set_visibility(true,null);
 perform public.iche_challenge_set_visibility(true,idol);
end $test$;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $test$ declare idol uuid; begin
 select idol_id into idol from challenge_test_ids;
 if jsonb_array_length(public.iche_challenge_fans(idol,0))<>1 then raise exception 'public listing failed'; end if;
 begin perform public.iche_challenge_state(); raise exception 'private state exposed'; exception when insufficient_privilege then null; end;
 begin perform public.iche_challenge_purchase('avatar','blackcat'); raise exception 'purchase exposed'; exception when insufficient_privilege then null; end;
end $test$;
reset role;
select 'authenticated and anon role checks passed' as result;
rollback;
