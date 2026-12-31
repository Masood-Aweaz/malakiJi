drop table if exists public.letter_responses;

alter table public.site_settings
  drop column if exists love_letter;
