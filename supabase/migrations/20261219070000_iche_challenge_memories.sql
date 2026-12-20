-- One private JPEG per stamped DAY 1-100, per user and idol. No public URL.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('iche-challenge-memories','iche-challenge-memories',false,524288,array['image/jpeg']);
create function iche_challenge_private.memory_allowed(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists (
  select 1 from iche_challenge_private.stamps s
  where s.user_id=(select auth.uid()) and s.day_no between 1 and 100
   and p_name=s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg'
 )
$$;
revoke execute on function iche_challenge_private.memory_allowed(text) from public,anon,authenticated;
grant execute on function iche_challenge_private.memory_allowed(text) to authenticated;
create policy challenge_memory_read on storage.objects for select to authenticated
 using (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_allowed(name));
create policy challenge_memory_add on storage.objects for insert to authenticated
 with check (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_allowed(name));
create policy challenge_memory_replace on storage.objects for update to authenticated
 using (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_allowed(name))
 with check (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_allowed(name));
create policy challenge_memory_remove on storage.objects for delete to authenticated
 using (bucket_id='iche-challenge-memories' and iche_challenge_private.memory_allowed(name));
-- The caller can obtain an upload path only for their own already-stamped record.
create function iche_challenge_private.memory_path(p_idol_id uuid,p_day integer) returns text
language plpgsql stable security definer set search_path='' as $$
declare proposed text;
begin
 if auth.uid() is null then raise exception 'sign_in_required' using errcode='42501'; end if;
 proposed:=auth.uid()::text||'/'||p_idol_id::text||'/'||p_day::text||'.jpg';
 if not coalesce(iche_challenge_private.memory_allowed(proposed),false) then raise exception 'stamp_not_found'; end if;
 return proposed;
end $$;
create function public.iche_challenge_memory_path(p_idol_id uuid,p_day integer) returns text language sql stable security invoker set search_path='' as $$ select iche_challenge_private.memory_path(p_idol_id,p_day) $$;
revoke execute on function iche_challenge_private.memory_path(uuid,integer),public.iche_challenge_memory_path(uuid,integer) from public,anon,authenticated;
grant execute on function iche_challenge_private.memory_path(uuid,integer),public.iche_challenge_memory_path(uuid,integer) to authenticated;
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
 'stamps',coalesce((select jsonb_agg(jsonb_build_object('idol_id',s.idol_id,'date',s.stamp_date,'day',s.day_no,'style',s.stamp_style,'points',s.points_earned,'answer',s.answer,'memory_path',case when exists(select 1 from storage.objects b where b.bucket_id='iche-challenge-memories' and b.name=s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg') then s.user_id::text||'/'||s.idol_id::text||'/'||s.day_no::text||'.jpg' else null end) order by s.stamp_date desc) from iche_challenge_private.stamps s where s.user_id=u),'[]'::jsonb));
end $$;


commit;
