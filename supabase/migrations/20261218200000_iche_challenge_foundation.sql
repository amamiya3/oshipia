-- iCHÉ. 100-day challenge foundation. Additive; no existing table changes.
begin;
create schema iche_challenge_private;
revoke all on schema iche_challenge_private from public, anon, authenticated;
grant usage on schema iche_challenge_private to authenticated;

create table iche_challenge_private.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 public_id uuid not null unique default gen_random_uuid(),
 display_name text not null check (char_length(btrim(display_name)) between 1 and 24),
 avatar text not null check (avatar in ('bear','rabbit','cat','dog','ghost','chick','alien','paw','crown','sparkle','moon','headphones')),
 stamp_style text not null check (stamp_style in ('paw','check','sparkle','heart','crown')),
 is_public boolean not null default false,
 points integer not null default 0 check (points >= 0),
 streak integer not null default 0 check(streak >= 0),
 max_streak integer not null default 0 check(max_streak >= streak),
 last_stamp_date date,
 created_at timestamptz not null default now()
);
create table iche_challenge_private.oshis (
 user_id uuid not null references iche_challenge_private.profiles(user_id) on delete cascade,
 idol_id uuid not null, -- validated on registration; preserve history if the catalog entry is removed
 slot smallint not null check(slot between 1 and 3),
 is_public boolean not null default false,
 total_days integer not null default 0 check(total_days >= 0),
 streak integer not null default 0 check(streak >= 0),
 last_stamp_date date,
 created_at timestamptz not null default now(),
 primary key(user_id,idol_id), unique(user_id,slot)
);
create index challenge_oshis_idol_idx on iche_challenge_private.oshis(idol_id);
create table iche_challenge_private.stamps (
 user_id uuid not null,
 idol_id uuid not null,
 stamp_date date not null,
 day_no integer not null check(day_no >= 1),
 points_earned integer not null check(points_earned > 0),
 stamp_style text not null,
 answer text check (char_length(answer)<=2000),
 created_at timestamptz not null default now(),
 primary key(user_id,stamp_date),
 unique(user_id,idol_id,day_no),
 foreign key(user_id,idol_id) references iche_challenge_private.oshis(user_id,idol_id) on delete cascade
);
alter table iche_challenge_private.profiles enable row level security;
alter table iche_challenge_private.oshis enable row level security;
alter table iche_challenge_private.stamps enable row level security;
create policy own_profile on iche_challenge_private.profiles for select to authenticated using ((select auth.uid())=user_id);
create policy own_oshis on iche_challenge_private.oshis for select to authenticated using ((select auth.uid())=user_id);
create policy own_stamps on iche_challenge_private.stamps for select to authenticated using ((select auth.uid())=user_id);
revoke all on all tables in schema iche_challenge_private from public, anon, authenticated;
create function iche_challenge_private.points_for(p_streak integer) returns integer
language sql immutable strict set search_path='' as $$
 select case when p_streak=7 then 50 when p_streak=14 then 100 when p_streak=30 then 200 when p_streak=50 then 300 when p_streak=77 then 500 when p_streak=100 then 1000 when p_streak<7 then 10 when p_streak<14 then 15 when p_streak<30 then 20 else 30 end;
$$;
create function iche_challenge_private.state() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 select * into p from iche_challenge_private.profiles where user_id=u;
 if not found then return jsonb_build_object('registered',false,'today',d); end if;
 return jsonb_build_object('registered',true,'today',d,'display_name',p.display_name,'avatar',p.avatar,
 'stamp_style',p.stamp_style,'points',p.points,'is_public',p.is_public,'public_id',p.public_id,
 'streak',case when p.last_stamp_date>=d-1 then p.streak else 0 end,'max_streak',p.max_streak,
 'stamped_today',coalesce(p.last_stamp_date=d,false),
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',o.idol_id,'slot',o.slot,'available',i.published is true and g.published is true,
 'name',case when i.published and g.published then i.name else null end,'color_hex',case when i.published and g.published then i.color_hex else null end,
 'photo_url',case when i.published and g.published then i.photo_url else null end,'avatar_url',case when i.published and g.published then i.avatar_url else null end,
 'total_days',o.total_days,'streak',case when o.last_stamp_date>=d-1 then o.streak else 0 end,
 'is_public',o.is_public,'last_stamp_date',o.last_stamp_date) order by o.slot)
 from iche_challenge_private.oshis o left join public.iche_idols i on i.id=o.idol_id left join public.iche_groups g on g.id=i.group_id where o.user_id=u),'[]'::jsonb),
 'stamps',coalesce((select jsonb_agg(jsonb_build_object('idol_id',s.idol_id,'date',s.stamp_date,'day',s.day_no,'style',s.stamp_style,'points',s.points_earned,'answer',s.answer) order by s.stamp_date desc) from iche_challenge_private.stamps s where s.user_id=u),'[]'::jsonb));
end $$;
create function iche_challenge_private.add_oshi(p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); next_slot integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if exists(select 1 from iche_challenge_private.oshis where user_id=u and idol_id=p_idol_id) then return iche_challenge_private.state(); end if;
 if not exists(select 1 from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.id=p_idol_id and i.published and g.published) then raise exception 'idol_unavailable'; end if;
 select min(s) into next_slot from generate_series(1,3) s where not exists(select 1 from iche_challenge_private.oshis o where o.user_id=u and o.slot=s);
 if next_slot is null then raise exception 'maximum_three_oshis'; end if;
 insert into iche_challenge_private.oshis(user_id,idol_id,slot) values(u,p_idol_id,next_slot);
 return iche_challenge_private.state();
end $$;
create function iche_challenge_private.setup(p_display_name text,p_avatar text,p_stamp_style text,p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 if p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 24 then raise exception 'invalid_display_name'; end if;
 insert into iche_challenge_private.profiles(user_id,display_name,avatar,stamp_style) values(u,btrim(p_display_name),p_avatar,p_stamp_style) on conflict(user_id) do nothing;
 return iche_challenge_private.add_oshi(p_idol_id);
end $$;
create function iche_challenge_private.stamp(p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date:=(now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype; o iche_challenge_private.oshis%rowtype; ns integer; os integer; earned integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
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
create function iche_challenge_private.save_answer(p_idol_id uuid,p_day integer,p_answer text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 if p_day is null or p_day not between 1 and 100 or char_length(coalesce(p_answer,''))>2000 then raise exception 'invalid_answer'; end if;
 update iche_challenge_private.stamps set answer=nullif(p_answer,'') where user_id=u and idol_id=p_idol_id and day_no=p_day;
 if not found then raise exception 'stamp_not_found'; end if;
 return iche_challenge_private.state();
end $$;
revoke execute on all functions in schema iche_challenge_private from public,anon,authenticated;
grant execute on function iche_challenge_private.state(),iche_challenge_private.setup(text,text,text,uuid),iche_challenge_private.add_oshi(uuid),iche_challenge_private.stamp(uuid),iche_challenge_private.save_answer(uuid,integer,text) to authenticated;
-- Public RPCs are invoker wrappers; all privileged logic is in a non-exposed schema.
create function public.iche_challenge_state() returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.state() $$;
create function public.iche_challenge_setup(p_display_name text,p_avatar text,p_stamp_style text,p_idol_id uuid) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.setup(p_display_name,p_avatar,p_stamp_style,p_idol_id) $$;
create function public.iche_challenge_add_oshi(p_idol_id uuid) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.add_oshi(p_idol_id) $$;
create function public.iche_challenge_stamp(p_idol_id uuid) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.stamp(p_idol_id) $$;
create function public.iche_challenge_save_answer(p_idol_id uuid,p_day integer,p_answer text) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.save_answer(p_idol_id,p_day,p_answer) $$;
revoke execute on function public.iche_challenge_state(),public.iche_challenge_setup(text,text,text,uuid),public.iche_challenge_add_oshi(uuid),public.iche_challenge_stamp(uuid),public.iche_challenge_save_answer(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.iche_challenge_state(),public.iche_challenge_setup(text,text,text,uuid),public.iche_challenge_add_oshi(uuid),public.iche_challenge_stamp(uuid),public.iche_challenge_save_answer(uuid,integer,text) to authenticated;
commit;