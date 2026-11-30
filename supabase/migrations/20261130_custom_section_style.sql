-- Visual style for each custom section (Pro template).
-- Values: 'default' | 'green' | 'holiday' | 'spotlight'
-- (see lib/templates/customSectionStyles.ts)

alter table public.custom_sections
  add column if not exists style text not null default 'default';
