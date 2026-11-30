-- Optional image for a custom section (Pro template), shown to the right of the text.

alter table public.custom_sections
  add column if not exists image_url text;
