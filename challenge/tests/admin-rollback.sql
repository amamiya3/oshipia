-- Staging only; run after stripping BEGIN/COMMIT from the admin migration, in one transaction.
create table if not exists public.iche_admins(user_id uuid primary key references auth.users(id));
insert into auth.users(id,aud,role,is_anonymous) values 
 ('5372b8f1-7f2b-4ec6-a9a3-4e4d9f782001','authenticated','authenticated',false),
 ('5372b8f1-7f2b-4ec6-a9a3-4e4d9f782002','authenticated','authenticated',true),
 ('5372b8f1-7f2b-4ec6-a9a3-4e4d9f782003','authenticated','authenticated',false);
insert into public.iche_admins(user_id) values ('5372b8f1-7f2b-4ec6-a9a3-4e4d9f782001'),('5372b8f1-7f2b-4ec6-a9a3-4e4d9f782002');
create temp table test_idol as select i.id from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.published and g.published limit 1;
grant select on test_idol to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','5372b8f1-7f2b-4ec6-a9a3-4e4d9f782002',true);
do $$ declare idol uuid; begin
 select id into idol from test_idol;
 perform public.iche_challenge_setup('QA ADMIN TEST UNIQUE','cat','heart',idol);
 perform public.iche_challenge_set_visibility(true,null);
 perform public.iche_challenge_set_visibility(true,idol);
 begin perform public.iche_challenge_admin_users(); raise exception 'anonymous admin accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','5372b8f1-7f2b-4ec6-a9a3-4e4d9f782003',true);
do $$ begin
 begin perform public.iche_challenge_admin_users(); raise exception 'nonadmin accepted'; exception when insufficient_privilege then null; end;
 begin perform public.iche_challenge_admin_set_hidden(gen_random_uuid(),true); raise exception 'nonadmin write accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','5372b8f1-7f2b-4ec6-a9a3-4e4d9f782001',true);
do $$ declare d jsonb; pid uuid; idol uuid; begin
 select id into idol from test_idol;
 d:=public.iche_challenge_admin_users('QA ADMIN TEST UNIQUE','all',0);
 if jsonb_array_length(d->'users')<>1 then raise exception 'search failed'; end if;
 if d::text like '%memory_path%' or d::text like '%answer%' or d::text like '%user_id%' then raise exception 'private data leak'; end if;
 pid:=(d->'users'->0->>'public_id')::uuid;
 if public.iche_challenge_public_profile(pid) is null then raise exception 'initial public profile missing'; end if;
 if not exists(select 1 from jsonb_array_elements(public.iche_challenge_fans(idol,0)) f where f->>'public_id'=pid::text) then raise exception 'initial fan missing'; end if;
 perform public.iche_challenge_admin_set_hidden(pid,true);
 if public.iche_challenge_public_profile(pid) is not null then raise exception 'hidden profile exposed'; end if;
 if exists(select 1 from jsonb_array_elements(public.iche_challenge_fans(idol,0)) f where f->>'public_id'=pid::text) then raise exception 'hidden fan exposed'; end if;
 if (public.iche_challenge_admin_users(pid::text,'hidden',0)->>'total')::int<>1 then raise exception 'hide failed'; end if;
 perform public.iche_challenge_admin_set_hidden(pid,false);
 if public.iche_challenge_public_profile(pid) is null then raise exception 'restore failed'; end if;
 if has_table_privilege('authenticated','iche_challenge_private.admin_events','SELECT') then raise exception 'audit leak'; end if;
end $$;
reset role;
do $$ begin if (select count(*) from iche_challenge_private.admin_events where actor_id='5372b8f1-7f2b-4ec6-a9a3-4e4d9f782001')<>2 then raise exception 'audit missing'; end if; end $$;
set local role anon;
do $$ begin if has_function_privilege('anon','public.iche_challenge_admin_users(text,text,integer)','EXECUTE') then raise exception 'anon grant'; end if; end $$;
reset role;
select 'ADMIN SQL CHECKS PASSED' as result;
rollback;