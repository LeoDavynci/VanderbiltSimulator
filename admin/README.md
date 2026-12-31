# Vanderbilt Simulator admin

A read only dashboard of who is playing. Run `npm ci` and `npm run dev` here, then visit [the local dashboard](http://127.0.0.1:5180/). Without local saves or `VITE_ADMIN_API`, every record is made up. Built copies never show demo records.

Run `npm test` here for an in-memory PostgreSQL migration, the relay's report route and a five minute telemetry simulation. Run `npm run build` here and in the game root, and `npm run typecheck` in `server`. Run `node map.mjs` here when world data changes, to refresh the map and the relay's place list.

## Local mode with real saves

Set `ADMIN_CREDENTIAL_FILE` in `admin/.env.local` to the absolute path of a private file outside the checkout containing `SUPABASE_SERVICE_ROLE_KEY`. Start the dev server and open `Open-dashboard.html` next to that file. Keep the launcher private: it grants read access until the server restarts. The key stays in the dev server. This mode is loopback only and is left out of production builds.

It reads existing accounts, player stats and the public lobby count, with no emails or full IDs. Guest and session numbers appear after the migration and telemetry rollout.

## Production boundary

Only a production Vite build on a Vercel production deployment reports analytics and writes cloud progress. For a self-hosted build, set `VITE_PRODUCTION_ORIGIN` to the exact HTTPS game origin. Localhost, the dev server, Vercel previews and a `?mp` relay override report nothing.

## Rollout

The live dashboard is [/dashboard](https://vanderbiltsimulator.vercel.app/dashboard/). Vercel builds it with the game (`vercel.json`), and it asks for an Owner's game account sign-in before it shows anything.

1. Apply `supabase/migrations/20261221000000_game_admin.sql` then `20261224000000_ops_sessions.sql` and `20261225000000_ops_console.sql` (the console of joins, leaves and chat). Then apply `20261225000001_hourly_week.sql` for hourly peaks in the seven-day chart. The first schedules an hourly cleanup with pg_cron; without pg_cron, schedule `select public.ops_cleanup()` yourself.
2. Set `app_metadata.dashboard_role` to `Owner` on each dashboard account through Supabase administration.
3. Save the Supabase secret key as the `SUPABASE_SERVICE_ROLE_KEY` secret of the GitHub `production` environment, then run the relay deploy workflow. Never put the key in a frontend environment.

To roll back, delete that secret in both GitHub and the Cloudflare Worker.

## What the numbers mean

- The console shows chat as sent after filtering. Guest chat and new sports records are kept for 30 days, from the production game only.
- Active time and retention start when telemetry is enabled. Lifetime playtime and last save are older estimates. Input inactivity counts as idle after 60 seconds.
- Online counts refresh every 15 seconds and expire after 60.
- A guest is a random key kept in one browser. Only its digest and first active date are stored, with no name or account link, and activity dates expire after 90 days. Clearing storage or changing browsers counts one person twice. Visits without storage count toward sessions only.
- The 1, 7 and 30 day windows include today in Nashville. Returning means first seen before the window. Average time uses completed sessions.
- Building visits are sampled every 15 seconds and daily counts below five are hidden.
