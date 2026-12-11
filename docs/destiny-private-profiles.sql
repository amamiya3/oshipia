create table public.iche_destiny_profiles (
idol_id uuid primary key references public.iche_idols(id) on delete cascade,
mbti text check (mbti in ('INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP')),
blood text check (blood in ('A','B','O','AB')),
axis_lead smallint check (axis_lead between 1 and 5),
axis_listen smallint check (axis_listen between 1 and 5),
axis_pace smallint check (axis_pace between 1 and 5),
axis_humor smallint check (axis_humor between 1 and 5),
axis_calm smallint check (axis_calm between 1 and 5),
axis_welcome smallint check (axis_welcome between 1 and 5),
axis_natural smallint check (axis_natural between 1 and 5),
axis_energy smallint check (axis_energy between 1 and 5),
axis_empathy smallint check (axis_empathy between 1 and 5),
axis_vocal smallint check (axis_vocal between 1 and 5),
axis_dance smallint check (axis_dance between 1 and 5),
axis_expression smallint check (axis_expression between 1 and 5),
axis_crowd smallint check (axis_crowd between 1 and 5),
axis_growth smallint check (axis_growth between 1 and 5),
axis_pace_support smallint check (axis_pace_support between 1 and 5),
axis_talk_activity smallint check (axis_talk_activity between 1 and 5),
consented_at timestamptz,
enabled boolean not null default false,
updated_at timestamptz not null default now(),
check (not enabled or consented_at is not null)
);
alter table public.iche_destiny_profiles enable row level security;
revoke all on public.iche_destiny_profiles from public, anon, authenticated;
grant select, insert, update, delete on public.iche_destiny_profiles to service_role;
