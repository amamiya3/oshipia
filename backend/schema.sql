-- iDola Vie: private intake schema. Apply only to the intended Supabase project.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.idol_applications (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 status text not null default 'pending_verification' check(status in ('pending_verification','verified','under_review','on_hold','approved','rejected','withdrawn')),
 role text not null check(role in ('本人申請','運営申請')),
 name text not null check(char_length(name) between 1 and 80),
 name_reading text not null check(char_length(name_reading) between 1 and 100),
 group_name text not null check(char_length(group_name) between 1 and 100),
 group_reading text not null check(char_length(group_reading) between 1 and 120),
 group_x text not null,
 followers integer not null check(followers between 0 and 5000),
 area text not null,
 auth_x text not null,
 color_name text check(char_length(color_name)<=60),
 member_color text not null check(member_color ~ '^#[0-9a-fA-F]{6}$'),
 birthday text check(char_length(birthday)<=20),
 bio text check(char_length(bio)<=50),
 idol_x text, tiktok text, instagram text, live_url text,
 cheki_path text not null,
 avatar_path text not null,
 rights_accepted boolean not null check(rights_accepted),
 review_accepted boolean not null check(review_accepted),
 consent_version text not null,
 verification_hash text not null,
 verification_expires_at timestamptz not null,
 verified_at timestamptz,
 review_notes text,
 reviewed_at timestamptz,
 published_id text unique
);
alter table private.idol_applications enable row level security;
revoke all on private.idol_applications from public, anon, authenticated;
create index if not exists idol_applications_status_created_idx on private.idol_applications(status,created_at);
create unique index if not exists idol_applications_active_identity_idx on private.idol_applications(lower(name),lower(group_x)) where status in ('pending_verification','verified','under_review','on_hold','approved');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('idol-intake-private','idol-intake-private',false,5242880,array['image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png'];
-- No anonymous/authenticated storage policy is granted here.
-- Audit existing storage policies before enabling intake.
commit;
