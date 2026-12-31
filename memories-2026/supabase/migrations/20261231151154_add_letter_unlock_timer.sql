alter table public.site_settings
  add column letter_unlock_at timestamptz not null
  default '2026-12-31T18:25:00Z'::timestamptz;
