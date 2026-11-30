-- On/off toggle for each custom section, and a per-profile section order
-- (used by templates that support reordering, currently Pro).
--
-- section_order is a JSON array of section keys, e.g.
--   ["about","services","custom:<uuid>","reviews","contact","faqs","policies"]
-- NULL means "use the template's default order".

alter table public.custom_sections
  add column if not exists enabled boolean not null default true;

alter table public.profiles
  add column if not exists section_order jsonb;
