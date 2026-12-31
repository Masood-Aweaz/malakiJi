# Memories admin setup

The public page is `index.html`. The private editor is `admin.html`. The app uses Supabase Auth for admin login, Postgres for captions and tags, and a public Storage bucket for photos and song audio.

## Supabase

The project URL and browser-safe publishable key are in `.env.local`, which is ignored by git. The hosted `memories` and `site_settings` tables, access rules, and `memory-assets` bucket are already configured by the migrations and `supabase/config.jsonc`.

To enable the editor, create your account in **Authentication → Users**, then set its `app_metadata.role` to `admin` in the Supabase SQL Editor using the instructions shown on `/admin.html`. Sign in again after changing the role so the session token refreshes.

The SQL policies allow anyone to read the published memories and public media. Only a signed-in user with the `admin` app metadata role can insert, edit, or delete them. Never put a Supabase `service_role` key in this site.

## Vercel

Set **Root Directory** to `memories-2026`, build command to `pnpm build`, and output directory to `dist`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as Production environment variables. After deployment and admin setup, use `/admin.html` to upload photos, set each month/date/title/caption/tag, and replace the song title, artist, or audio file.
