alter table iche_challenge_private.oshis add column manual_name text, add column manual_group text, add column manual_color text, add column manual_x text, add column linked_idol_id uuid;
alter table iche_challenge_private.oshis add constraint manual_oshi_fields_check check (
 (manual_name is null and manual_group is null and manual_color is null and manual_x is null and linked_idol_id is null)
 or (manual_name is not null and char_length(manual_name) between 1 and 60 and manual_color ~ '^#[0-9A-Fa-f]{6}$' and (manual_group is null or char_length(manual_group) between 1 and 80) and (manual_x is null or manual_x ~ '^[a-z0-9_]{1,15}$') and (linked_idol_id is not null or not is_public))
);
create unique index oshis_user_official_id_unique on iche_challenge_private.oshis(user_id,coalesce(linked_idol_id,idol_id));
create index oshis_linked_id_idx on iche_challenge_private.oshis(linked_idol_id) where linked_idol_id is not null;
create function iche_challenge_private.manual_handle(v text) returns text language sql immutable set search_path='' as $$
 select nullif(lower(regexp_replace(split_part(split_part(regexp_replace(btrim(coalesce(v,'')), '^(https?://)?(www\.)?(x\.com|twitter\.com)/', '', 'i'), '?', 1), '/', 1), '^@', '')), '')
$$;
revoke all on function iche_challenge_private.manual_handle(text) from public,anon,authenticated;
create function iche_challenge_private.add_manual(p_name text,p_group text,p_color text,p_x text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nn text:=btrim(coalesce(p_name,'')); gg text:=nullif(btrim(coalesce(p_group,'')),''); xx text:=iche_challenge_private.manual_handle(p_x); next_slot integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 if char_length(nn) not between 1 and 60 or nn ~ '[[:cntrl:]]' or char_length(coalesce(gg,''))>80 or coalesce(gg,'') ~ '[[:cntrl:]]' or p_color is null or p_color !~ '^#[0-9A-Fa-f]{6}$' or char_length(coalesce(p_x,''))>150 or (xx is not null and xx !~ '^[a-z0-9_]{1,15}$') then raise exception 'invalid_manual_oshi'; end if;
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if exists(select 1 from iche_challenge_private.oshis o where o.user_id=u and o.manual_name is not null and ((xx is not null and o.manual_x=xx) or (lower(normalize(o.manual_name,NFKC))=lower(normalize(nn,NFKC)) and lower(normalize(coalesce(o.manual_group,''),NFKC))=lower(normalize(coalesce(gg,''),NFKC))))) then raise exception 'manual_already_registered'; end if;
 select min(s) into next_slot from generate_series(1,3) s where not exists(select 1 from iche_challenge_private.oshis o where o.user_id=u and o.slot=s);
 if next_slot is null then raise exception 'maximum_three_oshis'; end if;
 insert into iche_challenge_private.oshis(user_id,idol_id,slot,is_public,manual_name,manual_group,manual_color,manual_x) values(u,gen_random_uuid(),next_slot,false,nn,gg,upper(p_color),xx);
 return iche_challenge_private.state();
end $$;
CREATE OR REPLACE FUNCTION iche_challenge_private.setup_manual(p_display_name text, p_avatar text, p_stamp_style text, p_name text, p_group text, p_color text, p_x text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 return iche_challenge_private.add_manual(p_name,p_group,p_color,p_x);
end $function$
;
create function iche_challenge_private.link_manual(p_manual_id uuid,p_official_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); o iche_challenge_private.oshis%rowtype; nm text; gn text; xh text;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 select * into o from iche_challenge_private.oshis where user_id=u and idol_id=p_manual_id for update;
 if not found or o.manual_name is null then raise exception 'oshi_not_registered'; end if;
 if o.linked_idol_id=p_official_id then return iche_challenge_private.state(); end if;
 if o.linked_idol_id is not null then raise exception 'manual_already_linked'; end if;
 select i.name,g.name,iche_challenge_private.manual_handle(to_jsonb(i)->>'idol_x') into nm,gn,xh from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.id=p_official_id and i.published and g.published;
 if not found then raise exception 'idol_unavailable'; end if;
 if not (coalesce(o.manual_x=xh,false) or (lower(normalize(btrim(o.manual_name),NFKC))=lower(normalize(btrim(nm),NFKC)) and (o.manual_group is null or lower(normalize(btrim(o.manual_group),NFKC))=lower(normalize(btrim(gn),NFKC))) and (o.manual_x is null or xh is null))) then raise exception 'manual_identity_mismatch'; end if;
 if exists(select 1 from iche_challenge_private.oshis where user_id=u and coalesce(linked_idol_id,idol_id)=p_official_id and idol_id<>p_manual_id) then raise exception 'official_already_registered'; end if;
 update iche_challenge_private.oshis set linked_idol_id=p_official_id,is_public=false where user_id=u and idol_id=p_manual_id;
 return iche_challenge_private.state();
end $$;
CREATE OR REPLACE FUNCTION iche_challenge_private.add_oshi(p_idol_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); next_slot integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 perform 1 from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if exists(select 1 from iche_challenge_private.oshis where user_id=u and coalesce(linked_idol_id,idol_id)=p_idol_id) then return iche_challenge_private.state(); end if;
 if not exists(select 1 from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.id=p_idol_id and i.published and g.published) then raise exception 'idol_unavailable'; end if;
 select min(s) into next_slot from generate_series(1,3) s where not exists(select 1 from iche_challenge_private.oshis o where o.user_id=u and o.slot=s);
 if next_slot is null then raise exception 'maximum_three_oshis'; end if;
 insert into iche_challenge_private.oshis(user_id,idol_id,slot) values(u,p_idol_id,next_slot);
 return iche_challenge_private.state();
end $function$
;
CREATE OR REPLACE FUNCTION iche_challenge_private.stamp(p_idol_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); d date:=(now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype; o iche_challenge_private.oshis%rowtype; ns integer; os integer; earned integer;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 perform iche_challenge_private.require_active();
 select * into p from iche_challenge_private.profiles where user_id=u for update;
 if not found then raise exception 'setup_required'; end if;
 if p.last_stamp_date=d then return jsonb_build_object('already_stamped',true,'state',iche_challenge_private.state()); end if;
 select * into o from iche_challenge_private.oshis where user_id=u and idol_id=p_idol_id for update;
 if not found then raise exception 'oshi_not_registered'; end if;
 if not (o.manual_name is not null and o.linked_idol_id is null) and not exists(select 1 from public.iche_idols i join public.iche_groups g on g.id=i.group_id where i.id=coalesce(o.linked_idol_id,p_idol_id) and i.published and g.published) then raise exception 'idol_unavailable'; end if;
 ns:=case when p.last_stamp_date=d-1 then p.streak+1 else 1 end;
 os:=case when o.last_stamp_date=d-1 then o.streak+1 else 1 end;
 earned:=iche_challenge_private.points_for(ns);
 insert into iche_challenge_private.stamps(user_id,idol_id,stamp_date,day_no,points_earned,stamp_style)
 values(u,p_idol_id,d,o.total_days+1,earned,p.stamp_style);
 update iche_challenge_private.profiles set points=points+earned,streak=ns,max_streak=greatest(max_streak,ns),last_stamp_date=d where user_id=u;
 update iche_challenge_private.oshis set total_days=total_days+1,streak=os,last_stamp_date=d where user_id=u and idol_id=p_idol_id;
 return jsonb_build_object('already_stamped',false,'day',o.total_days+1,'earned',earned,'state',iche_challenge_private.state());
end $function$
;
CREATE OR REPLACE FUNCTION iche_challenge_private.state()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid := auth.uid(); d date := (now() at time zone 'Asia/Tokyo')::date; p iche_challenge_private.profiles%rowtype;
begin
 if u is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 select * into p from iche_challenge_private.profiles where user_id=u;
 if not found then return jsonb_build_object('registered',false,'today',d); end if;
 return jsonb_build_object('registered',true,'today',d,'display_name',p.display_name,'avatar',p.avatar,
 'stamp_style',p.stamp_style,'frame',p.frame,'cheki_frame',p.cheki_frame,'theme',p.theme,'owned',coalesce((select jsonb_agg(jsonb_build_object('category',x.category,'item_key',x.item_key) order by x.category,x.item_key) from iche_challenge_private.inventory x where x.user_id=u),'[]'::jsonb),'points',p.points,'is_public',p.is_public,'admin_hidden',p.admin_hidden,'suspended',p.suspended,'public_id',p.public_id,
 'streak',case when p.last_stamp_date>=d-1 then p.streak else 0 end,'max_streak',p.max_streak,
 'stamped_today',coalesce(p.last_stamp_date=d,false),
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',o.idol_id,'slot',o.slot,'available',(o.manual_name is not null and o.linked_idol_id is null) or (i.published is true and g.published is true),
 'manual_unlinked',o.manual_name is not null and o.linked_idol_id is null,'manual_group',o.manual_group,'manual_x',o.manual_x,'official_id',case when o.manual_name is null then o.idol_id else o.linked_idol_id end,
 'name',case when o.manual_name is not null and o.linked_idol_id is null then o.manual_name when i.published and g.published then i.name else null end,'color_hex',case when o.manual_name is not null and o.linked_idol_id is null then o.manual_color when i.published and g.published then i.color_hex else null end,
 'photo_url',case when i.published and g.published then i.photo_url else null end,'avatar_url',case when i.published and g.published then i.avatar_url else null end,
 'total_days',o.total_days,'streak',case when o.last_stamp_date>=d-1 then o.streak else 0 end,
 'is_public',o.is_public,'last_stamp_date',o.last_stamp_date) order by o.slot)
 from iche_challenge_private.oshis o left join public.iche_idols i on i.id=coalesce(o.linked_idol_id,o.idol_id) and (o.manual_name is null or o.linked_idol_id is not null) left join public.iche_groups g on g.id=i.group_id where o.user_id=u),'[]'::jsonb),
 'stamps',coalesce((select jsonb_agg(jsonb_build_object('idol_id',s.idol_id,'date',s.stamp_date,'day',s.day_no,'style',s.stamp_style,'points',s.points_earned,'answer',s.answer,'memory_path',case when exists(select 1 from storage.objects b where b.bucket_id='iche-challenge-memories' and b.name=s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg') then s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg' else null end) order by s.stamp_date desc) from iche_challenge_private.stamps s where s.user_id=u),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION iche_challenge_private.fans(p_idol_id uuid, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) from (
 select p.public_id,p.display_name,p.avatar,p.frame,o.total_days,
 case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end as streak
 from iche_challenge_private.oshis o join iche_challenge_private.profiles p on p.user_id=o.user_id join public.iche_idols i on i.id=coalesce(o.linked_idol_id,o.idol_id) and (o.manual_name is null or o.linked_idol_id is not null) join public.iche_groups g on g.id=i.group_id
 where coalesce(o.linked_idol_id,o.idol_id)=p_idol_id and o.is_public and p.is_public and not p.admin_hidden and not p.suspended and i.published and g.published
 order by p.username_key,p.public_id limit 50 offset least(greatest(coalesce(p_offset,0),0),10000)
 ) f
$function$
;
CREATE OR REPLACE FUNCTION iche_challenge_private.public_profile(p_public_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select jsonb_build_object('public_id',p.public_id,'display_name',p.display_name,'avatar',p.avatar,'frame',p.frame,
 'oshis',coalesce((select jsonb_agg(jsonb_build_object('idol_id',i.id,'name',i.name,'color_hex',i.color_hex,'avatar_url',i.avatar_url,'photo_url',i.photo_url,'total_days',o.total_days,
 'streak',case when o.last_stamp_date >=(now() at time zone 'Asia/Tokyo')::date-1 then o.streak else 0 end) order by o.slot)
 from iche_challenge_private.oshis o join public.iche_idols i on i.id=coalesce(o.linked_idol_id,o.idol_id) and (o.manual_name is null or o.linked_idol_id is not null) join public.iche_groups g on g.id=i.group_id where o.user_id=p.user_id and o.is_public and i.published and g.published),'[]'::jsonb))
 from iche_challenge_private.profiles p where p.public_id=p_public_id and p.is_public and not p.admin_hidden and not p.suspended
$function$
;
revoke all on function iche_challenge_private.add_manual(text,text,text,text) from public,anon,authenticated;
grant execute on function iche_challenge_private.add_manual(text,text,text,text) to authenticated;
create function public.iche_challenge_add_manual(p_name text,p_group text,p_color text,p_x text) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.add_manual(p_name,p_group,p_color,p_x) $$;
revoke all on function public.iche_challenge_add_manual(text,text,text,text) from public,anon,authenticated;
grant execute on function public.iche_challenge_add_manual(text,text,text,text) to authenticated;
revoke all on function iche_challenge_private.setup_manual(text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function iche_challenge_private.setup_manual(text,text,text,text,text,text,text) to authenticated;
create function public.iche_challenge_setup_manual(p_display_name text,p_avatar text,p_stamp_style text,p_name text,p_group text,p_color text,p_x text) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.setup_manual(p_display_name,p_avatar,p_stamp_style,p_name,p_group,p_color,p_x) $$;
revoke all on function public.iche_challenge_setup_manual(text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.iche_challenge_setup_manual(text,text,text,text,text,text,text) to authenticated;
revoke all on function iche_challenge_private.link_manual(uuid,uuid) from public,anon,authenticated;
grant execute on function iche_challenge_private.link_manual(uuid,uuid) to authenticated;
create function public.iche_challenge_link_manual(p_manual_id uuid,p_official_id uuid) returns jsonb language sql security invoker set search_path='' as $$ select iche_challenge_private.link_manual(p_manual_id,p_official_id) $$;
revoke all on function public.iche_challenge_link_manual(uuid,uuid) from public,anon,authenticated;
grant execute on function public.iche_challenge_link_manual(uuid,uuid) to authenticated;
CREATE OR REPLACE FUNCTION iche_challenge_private.set_visibility(p_public boolean, p_idol_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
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
 else
 if p_public and exists(select 1 from iche_challenge_private.oshis where user_id=u and idol_id=p_idol_id and manual_name is not null and linked_idol_id is null) then raise exception 'manual_not_public'; end if;
 update iche_challenge_private.oshis set is_public=p_public where user_id=u and idol_id=p_idol_id;
 if not found then raise exception 'oshi_not_registered'; end if; end if;
 return iche_challenge_private.state();
end $function$
;
notify pgrst,'reload schema';