-- Run this in the Supabase SQL Editor before using the admin page.
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  month smallint not null check (month between 1 and 12),
  memory_date date,
  title text not null default '',
  caption text not null default '',
  tag text not null default '',
  image_path text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  intro text not null default 'A year made lovely by all the ordinary, extraordinary moments we shared. Pick a month and let’s go back for a little while.',
  song_title text not null default 'Our song',
  song_artist text not null default '',
  song_path text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

alter table public.memories enable row level security;
alter table public.site_settings enable row level security;

grant select on public.memories to anon, authenticated;
grant insert, update, delete on public.memories to authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

drop policy if exists "Memories are public to read" on public.memories;
create policy "Memories are public to read" on public.memories
  for select to anon, authenticated using (true);
drop policy if exists "Admins can insert memories" on public.memories;
create policy "Admins can insert memories" on public.memories
  for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update memories" on public.memories;
create policy "Admins can update memories" on public.memories
  for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can delete memories" on public.memories;
create policy "Admins can delete memories" on public.memories
  for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Site settings are public to read" on public.site_settings;
create policy "Site settings are public to read" on public.site_settings
  for select to anon, authenticated using (true);
drop policy if exists "Admins can insert site settings" on public.site_settings;
create policy "Admins can insert site settings" on public.site_settings
  for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update site settings" on public.site_settings;
create policy "Admins can update site settings" on public.site_settings
  for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memory-assets', 'memory-assets', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/mp4','audio/ogg','audio/wav'])
on conflict (id) do update set public = true;

drop policy if exists "Memory assets are public to read" on storage.objects;
create policy "Memory assets are public to read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'memory-assets');
drop policy if exists "Admins can upload memory assets" on storage.objects;
create policy "Admins can upload memory assets" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'memory-assets' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
drop policy if exists "Admins can update memory assets" on storage.objects;
create policy "Admins can update memory assets" on storage.objects
  for update to authenticated using (
    bucket_id = 'memory-assets' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  ) with check (bucket_id = 'memory-assets' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can delete memory assets" on storage.objects;
create policy "Admins can delete memory assets" on storage.objects
  for delete to authenticated using (
    bucket_id = 'memory-assets' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Create your user in Supabase Authentication first, then run this once to grant admin access:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'you@example.com';
