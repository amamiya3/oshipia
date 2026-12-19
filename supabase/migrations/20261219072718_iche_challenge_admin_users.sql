begin;
alter table iche_challenge_private.profiles add column admin_hidden boolean not null default false;
create table iche_challenge_private.admin_events (
 id bigint generated always as identity primary key,
 actor_id uuid not null,
 target_public_id uuid not null,
 hidden boolean not null,
 created_at timestamptz not null default now()
);
alter table iche_challenge_private.admin_events enable row level security;
revoke all on iche_challenge_private.admin_events from public, anon, authenticated;
create function iche_challenge_private.require_admin() returns void
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists (
  select 1 from public.iche_admins a join auth.users u on u.id=a.user_id
  where a.user_id=auth.uid() and not coalesce(u.is_anonymous,false)
 ) then raise exception 'admin_required' using errcode='42501'; end if;
end $$;
revoke execute on function iche_challenge_private.require_admin() from public,anon,authenticated;
create function iche_challenge_private.admin_users(p_query text default '',p_filter text default 'all',p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q text:=left(trim(coalesce(p_query,'')),100); off integer:=greatest(coalesce(p_offset,0),0); data jsonb;
begin
 perform iche_challenge_private.require_admin();
 if p_filter not in ('all','public','private','hidden') then raise exception 'invalid_filter'; end if;
 with filtered as (
   select p.public_id,p.display_name,p.created_at,p.last_stamp_date,p.points,p.max_streak,p.is_public,p.admin_hidden,p.user_id
   from iche_challenge_private.profiles p
   where (q='' or strpos(lower(normalize(p.display_name,NFKC)),lower(normalize(q,NFKC)))>0 or p.public_id::text=q)
     and (p_filter='all' or (p_filter='public' and p.is_public and not p.admin_hidden) or
          (p_filter='private' and not p.is_public and not p.admin_hidden) or (p_filter='hidden' and p.admin_hidden))
 ), page as (
   select * from filtered order by created_at desc,public_id limit 50 offset off
 ), summarized as (
   select p.public_id,p.display_name,p.created_at,p.last_stamp_date,p.points,p.max_streak,p.is_public,p.admin_hidden,
     (select count(*)::int from iche_challenge_private.oshis o where o.user_id=p.user_id) as oshi_count,
     (select coalesce(sum(o.total_days),0)::int from iche_challenge_private.oshis o where o.user_id=p.user_id) as total_days,
     (select count(*)::int from iche_challenge_private.inventory i where i.user_id=p.user_id) as owned_count
   from page p
 )
 select jsonb_build_object('total',(select count(*) from filtered),
   'registered',(select count(*) from iche_challenge_private.profiles),
   'active_today',(select count(*) from iche_challenge_private.profiles p where p.last_stamp_date=(now() at time zone 'Asia/Tokyo')::date),
   'hidden',(select count(*) from iche_challenge_private.profiles p where p.admin_hidden),
   'users',coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at desc,s.public_id) from summarized s),'[]'::jsonb))
 into data;
 return data;
end $$;
create function iche_challenge_private.admin_set_hidden(p_public_id uuid,p_hidden boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare prior boolean;
begin
 perform iche_challenge_private.require_admin();
 if p_hidden is null then raise exception 'invalid_status'; end if;
 select admin_hidden into prior from iche_challenge_private.profiles where public_id=p_public_id for update;
 if not found then raise exception 'user_not_found'; end if;
 if prior is distinct from p_hidden then
   update iche_challenge_private.profiles set admin_hidden=p_hidden where public_id=p_public_id;
   insert into iche_challenge_private.admin_events(actor_id,target_public_id,hidden) values(auth.uid(),p_public_id,p_hidden);
 end if;
 return p_hidden;
end $$;
create or replace function iche_challenge_private.public_profile(p_public_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('public_id',p.public_id,'display_name',p.display_name,'avatar',p.avatar,'frame',p.frame,
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',o.idol_id,'name',i.name,'color_hex',i.color_hex,'avatar_url',i.avatar_url,'photo_url',i.photo_url,'total_days',o.total_days,
 'streak',case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end) order by o.slot)
 from iche_challenge_private.oshis o join public.iche_idols i on i.id=o.idol_id join public.iche_groups g on g.id=i.group_id where o.user_id=p.user_id and o.is_public and i.published and g.published),'[]'::jsonb))
 from iche_challenge_private.profiles p where p.public_id=p_public_id and p.is_public and not p.admin_hidden
$$;
create or replace function iche_challenge_private.fans(p_idol_id uuid,p_offset integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) from (
 select p.public_id,p.display_name,p.avatar,p.frame,o.total_days,
 case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end as streak
 from iche_challenge_private.oshis o join iche_challenge_private.profiles p on p.user_id=o.user_id join public.iche_idols i on i.id=o.idol_id join public.iche_groups g on g.id=i.group_id
 where o.idol_id=p_idol_id and o.is_public and p.is_public and not p.admin_hidden and i.published and g.published
 order by p.username_key,p.public_id limit 50 offset least(greatest(coalesce(p_offset,0),0),10000)
 ) f
$$;

revoke execute on function iche_challenge_private.admin_users(text,text,integer),iche_challenge_private.admin_set_hidden(uuid,boolean) from public,anon,authenticated;
grant execute on function iche_challenge_private.admin_users(text,text,integer),iche_challenge_private.admin_set_hidden(uuid,boolean) to authenticated;
create function public.iche_challenge_admin_users(p_query text default '',p_filter text default 'all',p_offset integer default 0) returns jsonb
language sql stable security invoker set search_path='' as $$ select iche_challenge_private.admin_users(p_query,p_filter,p_offset) $$;
create function public.iche_challenge_admin_set_hidden(p_public_id uuid,p_hidden boolean) returns boolean
language sql security invoker set search_path='' as $$ select iche_challenge_private.admin_set_hidden(p_public_id,p_hidden) $$;
revoke execute on function public.iche_challenge_admin_users(text,text,integer),public.iche_challenge_admin_set_hidden(uuid,boolean) from public,anon,authenticated;
grant execute on function public.iche_challenge_admin_users(text,text,integer),public.iche_challenge_admin_set_hidden(uuid,boolean) to authenticated;
create or replace function iche_challenge_private.state() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 select * into p from iche_challenge_private.profiles where user_id=u;
 if not found then return jsonb_build_object('registered',false,'today',d); end if;
 return jsonb_build_object('registered',true,'today',d,'display_name',p.display_name,'avatar',p.avatar,
 'stamp_style',p.stamp_style,'frame',p.frame,'cheki_frame',p.cheki_frame,'theme',p.theme,'owned',coalesce((select jsonb_agg(jsonb_build_object('category',x.category,'item_key',x.item_key) order by x.category,x.item_key) from iche_challenge_private.inventory x where x.user_id=u),'[]'::jsonb),'points',p.points,'is_public',p.is_public,'admin_hidden',p.admin_hidden,'public_id',p.public_id,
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



commit;