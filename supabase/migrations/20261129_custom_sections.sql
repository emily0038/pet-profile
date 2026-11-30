-- Multiple custom sections per profile (replaces the single
-- profiles.custom_section_heading / custom_section_body pair).

create table if not exists public.custom_sections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  heading text not null default '',
  body text not null default '',
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists custom_sections_profile_id_idx
  on public.custom_sections (profile_id, "order");

alter table public.custom_sections enable row level security;

-- Public read (same as the other profile content tables), owner-only writes.
create policy "custom_sections are publicly readable"
  on public.custom_sections for select
  using (true);

create policy "owners manage their custom_sections"
  on public.custom_sections for all
  using (exists (
    select 1 from public.profiles p
    where p.id = custom_sections.profile_id and p.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = custom_sections.profile_id and p.user_id = auth.uid()
  ));

-- Carry over existing single custom sections. The old columns are left in
-- place (no longer read by the app) so this is safe to roll back.
insert into public.custom_sections (profile_id, heading, body, "order")
select id, coalesce(custom_section_heading, ''), coalesce(custom_section_body, ''), 0
from public.profiles
where coalesce(trim(custom_section_heading), '') <> ''
   or coalesce(trim(custom_section_body), '') <> '';
