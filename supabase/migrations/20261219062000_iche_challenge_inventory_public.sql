-- iCHÉ challenge: inventory, server-priced exchanges, unique names, and opt-in public profiles.
-- Additive to isolated challenge schema. No existing idol or application data changes.
begin;
create function iche_challenge_private.name_key(p_name text) returns text
language sql immutable strict set search_path='' as $$
 select lower(btrim(regexp_replace(normalize(p_name,NFKC),'[[:space:]]+',' ','g')))
$$;
alter table iche_challenge_private.profiles
 add column username_key text generated always as (iche_challenge_private.name_key(display_name)) stored,
 add column frame text not null default 'none',
 add column cheki_frame text not null default 'none',
 add column theme text not null default 'default',
 add constraint challenge_username_unique unique(username_key),
 add constraint challenge_username_nonblank check(char_length(username_key) between 1 and 24);
alter table iche_challenge_private.profiles drop constraint profiles_avatar_check, drop constraint profiles_stamp_style_check;
alter table iche_challenge_private.profiles
 add constraint challenge_avatar_valid check(avatar in ('bear','rabbit','cat','dog','ghost','chick','crown','sparkle','blackcat','whitecat','angel','devil','shark','penguin')),
 add constraint challenge_stamp_valid check(stamp_style in ('paw','check','sparkle','heart','crown','mooncloud','diamond','ghost','saturn','lightning','music','star','gamepad','cross','wings'));
create table iche_challenge_private.catalog (
 category text not null check(category in ('avatar','stamp','frame','cheki','theme')),
 item_key text not null,
 price integer check(price>=0),
 reward_streak integer check(reward_streak in (30,50,100)),
 primary key(category,item_key),
 check((price is null) <> (reward_streak is null))
);
insert into iche_challenge_private.catalog(category,item_key,price,reward_streak) values
('avatar','bear',0,null),
('avatar','rabbit',0,null),
('avatar','cat',0,null),
('avatar','dog',0,null),
('avatar','ghost',0,null),
('avatar','chick',0,null),
('avatar','crown',0,null),
('avatar','sparkle',0,null),
('avatar','blackcat',150,null),
('avatar','whitecat',150,null),
('avatar','angel',250,null),
('avatar','devil',250,null),
('avatar','shark',200,null),
('avatar','penguin',200,null),
('stamp','paw',0,null),
('stamp','check',0,null),
('stamp','sparkle',0,null),
('stamp','heart',0,null),
('stamp','crown',0,null),
('stamp','mooncloud',80,null),
('stamp','diamond',100,null),
('stamp','ghost',100,null),
('stamp','saturn',120,null),
('stamp','lightning',120,null),
('stamp','music',100,null),
('stamp','star',100,null),
('stamp','gamepad',150,null),
('stamp','cross',150,null),
('stamp','wings',180,null),
('frame','none',0,null),
('frame','star',180,null),
('frame','chain',300,null),
('frame','cool',300,null),
('frame','pixel',250,null),
('frame','zipper',300,null),
('frame','toast',250,null),
('frame','clear_cross',400,null),
('frame','black_flame',450,null),
('frame','mono_lace',350,null),
('frame','blue_frill',350,null),
('frame','crown_silver',null,30),
('frame','crown_gold',null,50),
('frame','crown_black',null,100),
('cheki','none',0,null),
('cheki','iche_tribal',600,null),
('cheki','blue_frill',450,null),
('cheki','jirai_black_pink',450,null),
('cheki','skeleton',400,null),
('cheki','fluffy_paw',350,null),
('cheki','rainbow_pearl',500,null),
('theme','default',0,null),
('theme','korean_minimal',600,null),
('theme','silent',600,null),
('theme','retro_pixel',750,null),
('theme','dark_rose',850,null),
('theme','night_sky',1000,null);
create table iche_challenge_private.inventory (
 user_id uuid not null references iche_challenge_private.profiles(user_id) on delete cascade,
 category text not null,
 item_key text not null,
 points_paid integer not null check(points_paid>0),
 acquired_at timestamptz not null default now(),
 primary key(user_id,category,item_key),
 foreign key(category,item_key) references iche_challenge_private.catalog(category,item_key)
);
alter table iche_challenge_private.catalog enable row level security;
alter table iche_challenge_private.inventory enable row level security;
create policy challenge_inventory_own on iche_challenge_private.inventory for select to authenticated using ((select auth.uid())=user_id);
revoke all on iche_challenge_private.catalog,iche_challenge_private.inventory from public,anon,authenticated;
create or replace function iche_challenge_private.state() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 select * into p from iche_challenge_private.profiles where user_id=u;
 if not found then return jsonb_build_object('registered',false,'today',d); end if;
 return jsonb_build_object('registered',true,'today',d,'display_name',p.display_name,'avatar',p.avatar,
 'stamp_style',p.stamp_style,'frame',p.frame,'cheki_frame',p.cheki_frame,'theme',p.theme,'owned',coalesce((select jsonb_agg(jsonb_build_object('category',x.category,'item_key',x.item_key) order by x.category,x.item_key) from iche_challenge_private.inventory x where x.user_id=u),'[]'::jsonb),'points',p.points,'is_public',p.is_public,'public_id',p.public_id,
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

create or replace function iche_challenge_private.setup(p_display_name text,p_avatar text,p_stamp_style text,p_idol_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 if p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 24 or char_length(iche_challenge_private.name_key(p_display_name)) not between 1 and 24 or p_display_name ~ '[[:cntrl:]]' then raise exception 'invalid_display_name'; end if;
 if not exists(select 1 from iche_challenge_private.catalog where category='avatar' and item_key=p_avatar and price=0) or not exists(select 1 from iche_challenge_private.catalog where category='stamp' and item_key=p_stamp_style and price=0) then raise exception 'invalid_initial_item'; end if;
 begin
 insert into iche_challenge_private.profiles(user_id,display_name,avatar,stamp_style) values(u,btrim(p_display_name),p_avatar,p_stamp_style) on conflict(user_id) do nothing;
 exception when unique_violation then raise exception 'username_taken' using errcode='23505';
 end;
 return iche_challenge_private.add_oshi(p_idol_id);
end $$;
create function iche_challenge_private.purchase(p_category text,p_item_key text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); balance integer; price_now integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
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
create function iche_challenge_private.equip(p_category text,p_item_key text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); best integer; item iche_challenge_private.catalog%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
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
create function iche_challenge_private.set_visibility(p_public boolean,p_idol_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 if p_public is null then raise exception 'invalid_visibility'; end if;
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if p_idol_id is null then update iche_challenge_private.profiles set is_public=p_public where user_id=u;
 else update iche_challenge_private.oshis set is_public=p_public where user_id=u and idol_id=p_idol_id;
 if not found then raise exception 'oshi_not_registered'; end if; end if;
 return iche_challenge_private.state();
end $$;
create function iche_challenge_private.public_profile(p_public_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('public_id',p.public_id,'display_name',p.display_name,'avatar',p.avatar,'frame',p.frame,
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',o.idol_id,'name',i.name,'color_hex',i.color_hex,'avatar_url',i.avatar_url,'photo_url',i.photo_url,'total_days',o.total_days,
 'streak',case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end) order by o.slot)
 from iche_challenge_private.oshis o join public.iche_idols i on i.id=o.idol_id join public.iche_groups g on g.id=i.group_id where o.user_id=p.user_id and o.is_public and i.published and g.published),'[]'::jsonb))
 from iche_challenge_private.profiles p where p.public_id=p_public_id and p.is_public
$$;
create function iche_challenge_private.fans(p_idol_id uuid,p_offset integer default 0) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) from (
 select p.public_id,p.display_name,p.avatar,p.frame,o.total_days,
 case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end as streak
 from iche_challenge_private.oshis o join iche_challenge_private.profiles p on p.user_id=o.user_id join public.iche_idols i on i.id=o.idol_id join public.iche_groups g on g.id=i.group_id
 where o.idol_id=p_idol_id and o.is_public and p.is_public and i.published and g.published
 order by p.username_key,p.public_id limit 50 offset least(greatest(coalesce(p_offset,0),0),10000)
 ) f
$$;
revoke execute on function iche_challenge_private.name_key(text),iche_challenge_private.purchase(text,text),iche_challenge_private.equip(text,text),iche_challenge_private.set_visibility(boolean,uuid),iche_challenge_private.public_profile(uuid),iche_challenge_private.fans(uuid,integer) from public,anon,authenticated;
grant execute on function iche_challenge_private.purchase(text,text),iche_challenge_private.equip(text,text),iche_challenge_private.set_visibility(boolean,uuid) to authenticated;
grant usage on schema iche_challenge_private to anon;
grant execute on function iche_challenge_private.public_profile(uuid),iche_challenge_private.fans(uuid,integer) to anon,authenticated;
create function public.iche_challenge_purchase(p_category text,p_item_key text) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.purchase(p_category,p_item_key) $$;
create function public.iche_challenge_equip(p_category text,p_item_key text) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.equip(p_category,p_item_key) $$;
create function public.iche_challenge_set_visibility(p_public boolean,p_idol_id uuid default null) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.set_visibility(p_public,p_idol_id) $$;
create function public.iche_challenge_public_profile(p_public_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select iche_challenge_private.public_profile(p_public_id) $$;
create function public.iche_challenge_fans(p_idol_id uuid,p_offset integer default 0) returns jsonb language sql stable security invoker set search_path='' as $$ select iche_challenge_private.fans(p_idol_id,p_offset) $$;
revoke execute on function public.iche_challenge_purchase(text,text),public.iche_challenge_equip(text,text),public.iche_challenge_set_visibility(boolean,uuid),public.iche_challenge_public_profile(uuid),public.iche_challenge_fans(uuid,integer) from public,anon,authenticated;
grant execute on function public.iche_challenge_purchase(text,text),public.iche_challenge_equip(text,text),public.iche_challenge_set_visibility(boolean,uuid) to authenticated;
grant execute on function public.iche_challenge_public_profile(uuid),public.iche_challenge_fans(uuid,integer) to anon,authenticated;
commit;
