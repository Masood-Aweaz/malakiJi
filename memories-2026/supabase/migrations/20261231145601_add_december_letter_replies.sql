alter table public.site_settings
  add column love_letter text not null default '';

create table public.letter_responses (
  id uuid primary key default gen_random_uuid(),
  response text not null check (char_length(btrim(response)) between 1 and 3000),
  created_at timestamptz not null default now()
);

alter table public.letter_responses enable row level security;

revoke all on table public.letter_responses from anon, authenticated;
grant insert on table public.letter_responses to anon;
grant select on table public.letter_responses to authenticated;

create policy "Anyone can submit letter responses"
  on public.letter_responses
  for insert
  to anon
  with check (char_length(btrim(response)) between 1 and 3000);

create policy "Admins can read letter responses"
  on public.letter_responses
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
