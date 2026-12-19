begin;
alter table iche_challenge_private.profiles add column suspended boolean not null default false;
create table iche_challenge_private.admin_actions(
 request_id uuid primary key, actor_id uuid not null, target_public_id uuid not null,
 action text not null check(action in ('suspend','restore','rename','points')),
 reason text not null check(char_length(reason) between 1 and 240),
 prior_value text not null, new_value text not null, delta integer not null default 0,
 created_at timestamptz not null default now()
);
alter table iche_challenge_private.admin_actions enable row level security;
revoke all on iche_challenge_private.admin_actions from public,anon,authenticated;
create index challenge_admin_actions_target_idx on iche_challenge_private.admin_actions(target_public_id,created_at desc);
create function iche_challenge_private.require_active() returns void
language plpgsql security definer set search_path='' as $$
declare stopped boolean;
begin
 if auth.uid() is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 select suspended into stopped from iche_challenge_private.profiles where user_id=auth.uid() for update;
 if stopped then raise exception 'account_suspended' using errcode='42501'; end if;
end $$;
revoke execute on function iche_challenge_private.require_active() from public,anon,authenticated;
create or replace function iche_challenge_private.setup(p_display_name text,p_avatar text,p_stamp_style text,p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 if p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 24 or char_length(iche_challenge_private.name_key(p_display_name)) not between 1 and 24 or p_display_name ~ '[[:cntrl:]]' then raise exception 'invalid_display_name'; end if;
 if not exists(select 1 from iche_challenge_private.catalog where category='avatar' and item_key=p_avatar and price=0) or not exists(select 1 from iche_challenge_private.catalog where category='stamp' and item_key=p_stamp_style and price=0) then raise exception 'invalid_initial_item'; end if;
 begin
 insert into iche_challenge_private.profiles(user_id,display_name,avatar,stamp_style) values(u,btrim(p_display_name),p_avatar,p_stamp_style) on conflict(user_id) do nothing;
 exception when unique_violation then raise exception 'username_taken' using errcode='23505';
 end;
 return iche_challenge_private.add_oshi(p_idol_id);
end $$;
create or replace function iche_challenge_private.add_oshi(p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); next_slot integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if exists(select 1 from iche_challenge_private.oshis where user_id=u and idol_id=p_idol_id) then return iche_challenge_private.state(); end if;
 if not exists(select 1 from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.id=p_idol_id and i.published and g.published) then raise exception 'idol_unavailable'; end if;
 select min(s) into next_slot from generate_series(1,3) s where not exists(select 1 from iche_challenge_private.oshis o where o.user_id=u and o.slot=s);
 if next_slot is null then raise exception 'maximum_three_oshis'; end if;
 insert into iche_challenge_private.oshis(user_id,idol_id,slot) values(u,p_idol_id,next_slot);
 return iche_challenge_private.state();
end $$;
create or replace function iche_challenge_private.stamp(p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date:=(now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype; o iche_challenge_private.oshis%rowtype; ns integer; os integer; earned integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 select * into p from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if p.last_stamp_date=d then return jsonb_build_object('already_stamped',true,'state',iche_challenge_private.state()); end if;
 select * into o from iche_challenge_private.oshis where user_id=u and idol_id=p_idol_id for update;
 if not found then raise exception 'oshi_not_registered'; end if;
 if not exists(select 1 from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.id=p_idol_id and i.published and g.published) then raise exception 'idol_unavailable'; end if;
 ns:=case when p.last_stamp_date=d-1 then p.streak+1 else 1 end;
 os:=case when o.last_stamp_date=d-1 then o.streak+1 else 1 end;
 earned:=iche_challenge_private.points_for(ns);
 insert into iche_challenge_private.stamps(user_id,idol_id,stamp_date,day_no,points_earned,stamp_style)
 values(u,p_idol_id,d,o.total_days+1,earned,p.stamp_style);
 update iche_challenge_private.profiles set points=points+earned,streak=ns,max_streak=greatest(max_streak,ns),last_stamp_date=d where user_id=u;
 update iche_challenge_private.oshis set total_days=total_days+1,streak=os,last_stamp_date=d where user_id=u and idol_id=p_idol_id;
 return jsonb_build_object('already_stamped',false,'day',o.total_days+1,'earned',earned,'state',iche_challenge_private.state());
end $$;
create or replace function iche_challenge_private.save_answer(p_idol_id uuid,p_day integer,p_answer text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 if p_day is null or p_day not between 1 and 100 or char_length(coalesce(p_answer,''))>2000 then raise exception 'invalid_answer'; end if;
 update iche_challenge_private.stamps set answer=nullif(p_answer,'') where user_id=u and idol_id=p_idol_id and day_no=p_day;
 if not found then raise exception 'stamp_not_found'; end if;
 return iche_challenge_private.state();
end $$;
create or replace function iche_challenge_private.purchase(p_category text,p_item_key text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); balance integer; price_now integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 select points into balance from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 select price into price_now from iche_challenge_private.catalog where category=p_category and item_key=p_item_key;
 if not found or price_now is null or price_now<=0 then raise exception 'not_for_sale'; end if;
 if exists(select 1 from iche_challenge_private.inventory where user_id=u and category=p_category and item_key=p_item_key) then return iche_challenge_private.state(); end if;
 if balance<price_now then raise exception 'insufficient_points'; end if;
 insert into iche_challenge_private.inventory(user_id,category,item_key,points_paid) values(u,p_category,p_item_key,price_now);
 update iche_challenge_private.profiles set points=points-price_now where user_id=u;
 return iche_challenge_private.state();
end $$;
create or replace function iche_challenge_private.equip(p_category text,p_item_key text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); best integer; item iche_challenge_private.catalog%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 select max_streak into best from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 select * into item from iche_challenge_private.catalog where category=p_category and item_key=p_item_key;
 if not found then raise exception 'invalid_item'; end if;
 if (item.price=0 or (item.reward_streak is not null and best>=item.reward_streak) or exists(select 1 from iche_challenge_private.inventory where user_id=u and category=p_category and item_key=p_item_key)) is not true then raise exception 'item_not_owned'; end if;
 update iche_challenge_private.profiles set
 avatar=case when p_category='avatar' then p_item_key else avatar end,
 stamp_style=case when p_category='stamp' then p_item_key else stamp_style end,
 frame=case when p_category='frame' then p_item_key else frame end,
 cheki_frame=case when p_category='cheki' then p_item_key else cheki_frame end,
 theme=case when p_category='theme' then p_item_key else theme end
 where user_id=u;
 return iche_challenge_private.state();
end $$;
create or replace function iche_challenge_private.set_visibility(p_public boolean,p_idol_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 if p_public is null then raise exception 'invalid_visibility'; end if;
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if p_idol_id is null then update iche_challenge_private.profiles set is_public=p_public where user_id=u;
 else update iche_challenge_private.oshis set is_public=p_public where user_id=u and idol_id=p_idol_id;
 if not found then raise exception 'oshi_not_registered'; end if; end if;
 return iche_challenge_private.state();
end $$;
create or replace function iche_challenge_private.admin_users(p_query text default '',p_filter text default 'all',p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q text:=left(trim(coalesce(p_query,'')),100); off integer:=greatest(coalesce(p_offset,0),0); data jsonb;
begin
 perform iche_challenge_private.require_admin();
 if p_filter not in ('all','public','private','hidden','suspended') then raise exception 'invalid_filter'; end if;
 with filtered as (
   select p.public_id,p.display_name,p.created_at,p.last_stamp_date,p.points,p.max_streak,p.is_public,p.admin_hidden,p.suspended,p.user_id
   from iche_challenge_private.profiles p
   where (q='' or strpos(lower(normalize(p.display_name,NFKC)),lower(normalize(q,NFKC)))>0 or p.public_id::text=q)
     and (p_filter='all' or (p_filter='public' and p.is_public and not p.admin_hidden and not p.suspended) or
          (p_filter='private' and not p.is_public and not p.admin_hidden and not p.suspended) or (p_filter='hidden' and p.admin_hidden) or (p_filter='suspended' and p.suspended))
 ), page as (
   select * from filtered order by created_at desc,public_id limit 50 offset off
 ), summarized as (
   select p.public_id,p.display_name,p.created_at,p.last_stamp_date,p.points,p.max_streak,p.is_public,p.admin_hidden,p.suspended,
     (select count(*)::int from iche_challenge_private.oshis o where o.user_id=p.user_id) as oshi_count,
     (select coalesce(sum(o.total_days),0)::int from iche_challenge_private.oshis o where o.user_id=p.user_id) as total_days,
     (select count(*)::int from iche_challenge_private.inventory i where i.user_id=p.user_id) as owned_count
   from page p
 )
 select jsonb_build_object('total',(select count(*) from filtered),
   'registered',(select count(*) from iche_challenge_private.profiles),
   'active_today',(select count(*) from iche_challenge_private.profiles p where p.last_stamp_date=(now() at time zone 'Asia/Tokyo')::date),
   'hidden',(select count(*) from iche_challenge_private.profiles p where p.admin_hidden),
   'suspended',(select count(*) from iche_challenge_private.profiles p where p.suspended),
   'users',coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at desc,s.public_id) from summarized s),'[]'::jsonb))
 into data;
 return data;
end $$;
create or replace function iche_challenge_private.public_profile(p_public_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('public_id',p.public_id,'display_name',p.display_name,'avatar',p.avatar,'frame',p.frame,
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',o.idol_id,'name',i.name,'color_hex',i.color_hex,'avatar_url',i.avatar_url,'photo_url',i.photo_url,'total_days',o.total_days,
 'streak',case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end) order by o.slot)
 from iche_challenge_private.oshis o join public.iche_idols i on i.id=o.idol_id join public.iche_groups g on g.id=i.group_id where o.user_id=p.user_id and o.is_public and i.published and g.published),'[]'::jsonb))
 from iche_challenge_private.profiles p where p.public_id=p_public_id and p.is_public and not p.admin_hidden and not p.suspended
$$;
create or replace function iche_challenge_private.fans(p_idol_id uuid,p_offset integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) from (
 select p.public_id,p.display_name,p.avatar,p.frame,o.total_days,
 case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end as streak
 from iche_challenge_private.oshis o join iche_challenge_private.profiles p on p.user_id=o.user_id join public.iche_idols i on i.id=o.idol_id join public.iche_groups g on g.id=i.group_id
 where o.idol_id=p_idol_id and o.is_public and p.is_public and not p.admin_hidden and not p.suspended and i.published and g.published
 order by p.username_key,p.public_id limit 50 offset least(greatest(coalesce(p_offset,0),0),10000)
 ) f
$$;
create or replace function iche_challenge_private.state() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 select * into p from iche_challenge_private.profiles where user_id=u;
 if not found then return jsonb_build_object('registered',false,'today',d); end if;
 return jsonb_build_object('registered',true,'today',d,'display_name',p.display_name,'avatar',p.avatar,
 'stamp_style',p.stamp_style,'frame',p.frame,'cheki_frame',p.cheki_frame,'theme',p.theme,'owned',coalesce((select jsonb_agg(jsonb_build_object('category',x.category,'item_key',x.item_key) order by x.category,x.item_key) from iche_challenge_private.inventory x where x.user_id=u),'[]'::jsonb),'points',p.points,'is_public',p.is_public,'admin_hidden',p.admin_hidden,'suspended',p.suspended,'public_id',p.public_id,
 'streak',case when p.last_stamp_date>=d-1 then p.streak else 0 end,'max_streak',p.max_streak,
 'stamped_today',coalesce(p.last_stamp_date=d,false),
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',o.idol_id,'slot',o.slot,'available',i.published is true and g.published is true,
 'name',case when i.published and g.published then i.name else null end,'color_hex',case when i.published and g.published then i.color_hex else null end,
 'photo_url',case when i.published and g.published then i.photo_url else null end,'avatar_url',case when i.published and g.published then i.avatar_url else null end,
 'total_days',o.total_days,'streak',case when o.last_stamp_date>=d-1 then o.streak else 0 end,
 'is_public',o.is_public,'last_stamp_date',o.last_stamp_date) order by o.slot)
 from iche_challenge_private.oshis o left join public.iche_idols i on i.id=o.idol_id left join public.iche_groups g on g.id=i.group_id where o.user_id=u),'[]'::jsonb),
 'stamps',coalesce((select jsonb_agg(jsonb_build_object('idol_id',s.idol_id,'date',s.stamp_date,'day',s.day_no,'style',s.stamp_style,'points',s.points_earned,'answer',s.answer,'memory_path',case when exists(select 1 from storage.objects b where b.bucket_id='iche-challenge-memories' and b.name=s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg') then s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg' else null end) order by s.stamp_date desc) from iche_challenge_private.stamps s where s.user_id=u),'[]'::jsonb));
end $$;
create function iche_challenge_private.memory_writable(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select iche_challenge_private.memory_allowed(p_name) and exists(select 1 from iche_challenge_private.profiles p where p.user_id=auth.uid() and not p.suspended)
$$;
revoke execute on function iche_challenge_private.memory_writable(text) from public,anon,authenticated;
grant execute on function iche_challenge_private.memory_writable(text) to authenticated;
alter policy challenge_memory_add on storage.objects with check (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_writable(name));
alter policy challenge_memory_replace on storage.objects using (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_writable(name)) with check (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_writable(name));
create function iche_challenge_private.admin_action(p_public_id uuid,p_action text,p_value text,p_delta integer,p_reason text,p_request_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare p iche_challenge_private.profiles%rowtype; prior text; next_value text; amount integer:=0; r text:=btrim(coalesce(p_reason,'')); existing iche_challenge_private.admin_actions%rowtype;
begin
 perform iche_challenge_private.require_admin();
 if p_request_id is null or char_length(r) not between 1 and 240 or p_action not in ('suspend','restore','rename','points') then raise exception 'invalid_action'; end if;
 select * into p from iche_challenge_private.profiles where public_id=p_public_id for update;
 if not found then raise exception 'user_not_found'; end if;
 select * into existing from iche_challenge_private.admin_actions where request_id=p_request_id;
 if found then
  if existing.actor_id=auth.uid() and existing.target_public_id=p_public_id and existing.action=p_action and existing.reason=r and (p_action<>'points' or existing.delta=p_delta) and (p_action<>'rename' or existing.new_value=btrim(p_value)) then return true; end if;
  raise exception 'duplicate_request';
 end if;
 if p_action in ('suspend','restore') then
  prior:=p.suspended::text;next_value:=(p_action='suspend')::text;
  if prior=next_value then return true; end if;
  update iche_challenge_private.profiles set suspended=(p_action='suspend') where user_id=p.user_id;
 elsif p_action='rename' then
  if p_value is null or char_length(btrim(p_value)) not between 1 and 24 or char_length(iche_challenge_private.name_key(p_value)) not between 1 and 24 or p_value ~ '[[:cntrl:]]' then raise exception 'invalid_display_name'; end if;
  prior:=p.display_name;next_value:=btrim(p_value);
  if prior=next_value then return true; end if;
  begin update iche_challenge_private.profiles set display_name=next_value where user_id=p.user_id; exception when unique_violation then raise exception 'username_taken' using errcode='23505'; end;
 else
  if p_delta is null or p_delta=0 or p_delta not between -100000 and 100000 or p.points::bigint+p_delta not between 0 and 2147483647 then raise exception 'invalid_points'; end if;
  prior:=p.points::text;next_value:=(p.points+p_delta)::text;amount:=p_delta;
  update iche_challenge_private.profiles set points=p.points+p_delta where user_id=p.user_id;
 end if;
 insert into iche_challenge_private.admin_actions(request_id,actor_id,target_public_id,action,reason,prior_value,new_value,delta)
 values(p_request_id,auth.uid(),p_public_id,p_action,r,prior,next_value,amount);
 return true;
end $$;
create function iche_challenge_private.admin_history(p_public_id uuid,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid; result jsonb;
begin
 perform iche_challenge_private.require_admin();
 select user_id into uid from iche_challenge_private.profiles where public_id=p_public_id;
 if not found then raise exception 'user_not_found'; end if;
 with events as (
   select s.created_at,'stamp'::text kind,s.points_earned delta,'DAY '||s.day_no::text detail,null::text reason,s.idol_id::text||':'||s.day_no::text event_key from iche_challenge_private.stamps s where s.user_id=uid
   union all
   select i.acquired_at,'purchase',-i.points_paid,i.category||' / '||i.item_key,null,i.category||':'||i.item_key from iche_challenge_private.inventory i where i.user_id=uid
   union all
   select a.created_at,a.action,a.delta,a.prior_value||' → '||a.new_value,a.reason,a.request_id::text from iche_challenge_private.admin_actions a where a.target_public_id=p_public_id
   union all
   select a.created_at,case when a.hidden then 'hide' else 'unhide' end,0,'',null,a.id::text from iche_challenge_private.admin_events a where a.target_public_id=p_public_id
 ), page as (
   select created_at,kind,delta,detail,reason from events order by created_at desc,kind,event_key limit 50 offset greatest(coalesce(p_offset,0),0)
 )
 select jsonb_build_object('total',(select count(*) from events),'events',coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from page p),'[]'::jsonb)) into result;
 return result;
end $$;
revoke execute on function iche_challenge_private.admin_action(uuid,text,text,integer,text,uuid),iche_challenge_private.admin_history(uuid,integer) from public,anon,authenticated;
grant execute on function iche_challenge_private.admin_action(uuid,text,text,integer,text,uuid),iche_challenge_private.admin_history(uuid,integer) to authenticated;
create function public.iche_challenge_admin_action(p_public_id uuid,p_action text,p_value text,p_delta integer,p_reason text,p_request_id uuid) returns boolean language sql security invoker set search_path='' as $$ select iche_challenge_private.admin_action(p_public_id,p_action,p_value,p_delta,p_reason,p_request_id) $$;
create function public.iche_challenge_admin_history(p_public_id uuid,p_offset integer default 0) returns jsonb language sql stable security invoker set search_path='' as $$ select iche_challenge_private.admin_history(p_public_id,p_offset) $$;
revoke execute on function public.iche_challenge_admin_action(uuid,text,text,integer,text,uuid),public.iche_challenge_admin_history(uuid,integer) from public,anon,authenticated;
grant execute on function public.iche_challenge_admin_action(uuid,text,text,integer,text,uuid),public.iche_challenge_admin_history(uuid,integer) to authenticated;
commit;
