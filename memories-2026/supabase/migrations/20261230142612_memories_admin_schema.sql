create table public.memories (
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

create table public.site_settings (
  id boolean primary key default true check (id),
  intro text not null default 'A year made lovely by all the ordinary, extraordinary moments we shared. Pick a month and let’s go back for a little while.',
  song_title text not null default 'Our song',
  song_artist text not null default '',
  song_path text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (true);

alter table public.memories enable row level security;
alter table public.site_settings enable row level security;

revoke all on table public.memories, public.site_settings from anon, authenticated;
grant select on table public.memories, public.site_settings to anon, authenticated;
grant insert, update, delete on table public.memories to authenticated;
grant insert, update on table public.site_settings to authenticated;

create policy "Public can read memories"
on public.memories
for select
to anon, authenticated
using (true);

create policy "Admins can add memories"
on public.memories
for insert
to authenticated
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can update memories"
on public.memories
for update
to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can delete memories"
on public.memories
for delete
to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Public can read site settings"
on public.site_settings
for select
to anon, authenticated
using (true);

create policy "Admins can add site settings"
on public.site_settings
for insert
to authenticated
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can update site settings"
on public.site_settings
for update
to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Public can read memory assets"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'memory-assets');

create policy "Admins can upload memory assets"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'memory-assets'
  and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
);

create policy "Admins can update memory assets"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'memory-assets'
  and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  bucket_id = 'memory-assets'
  and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
);

create policy "Admins can delete memory assets"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'memory-assets'
  and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
);
