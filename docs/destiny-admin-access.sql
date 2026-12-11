grant select, insert, update on public.iche_destiny_profiles to authenticated;
create policy iche_destiny_admin_select on public.iche_destiny_profiles for select to authenticated using (exists (select 1 from public.iche_admins a where a.user_id=(select auth.uid())));
create policy iche_destiny_admin_insert on public.iche_destiny_profiles for insert to authenticated with check (exists (select 1 from public.iche_admins a where a.user_id=(select auth.uid())));
create policy iche_destiny_admin_update on public.iche_destiny_profiles for update to authenticated using (exists (select 1 from public.iche_admins a where a.user_id=(select auth.uid()))) with check (exists (select 1 from public.iche_admins a where a.user_id=(select auth.uid())));
