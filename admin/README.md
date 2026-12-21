# Vanderbilt Simulator admin

Run `npm ci` and `npm run dev` in this directory. Visit [the local dashboard](http://127.0.0.1:5180/). Without either local saves or `VITE_ADMIN_API`, every record is synthetic. Use the role selector to try each view. Confirmation is disabled. A failed live connection never loads demo records.

Run `npm test` here for an in-memory PostgreSQL migration, role and overlapping-tab tests, a simulated two-room Worker and a five-minute telemetry simulation. Run `npm run build` here and in the game root, and `npm run typecheck` in `server`. Run `node map.mjs` here when world data changes to refresh the map and relay place list.

## Local read-only dashboard

For local development with real saves, set `ADMIN_CREDENTIAL_FILE` in `admin/.env.local` to the absolute path of a private file outside the checkout containing `SUPABASE_SERVICE_ROLE_KEY`. Start the dev server and open `Open-dashboard.html` next to the credentials file. Keep the launcher private. It grants read access until the server restarts. The browser stores a local token in the current tab. Lock clears it. The Supabase key stays in the dev server.

This loopback-only mode takes precedence during development and is excluded from production builds. It reads existing Auth and player stats records and the public lobby count. The live view omits emails, full IDs, individual discovery lists, guest identities and gameplay controls. Legacy player stats work without a migration. The unique player panel reads the aggregate ops_audience RPC after migration and telemetry rollout. The full deployment below adds session reporting and controls.

## Production boundary

Only a production Vite build on a Vercel production deployment enables analytics and cloud progress writes. For a self-hosted production build, set `VITE_PRODUCTION_ORIGIN` to the exact HTTPS game origin (no trailing slash). A relay override, localhost, a Vite dev server or a Vercel preview disables collection. Keep `VITE_ADMIN_TELEMETRY=true` for opted-in production session reporting. The game still signs in, moderates chat, and saves device progress in development.

The relay counts all sockets for room capacity but only production clients for the analytics lobby, presence and peaks. Deploy the relay before the game. Older relays cannot report production-only occupancy, so the local dashboard leaves the count blank.

## Guest activity

The overview defaults to the last seven Nashville calendar days, including today. The selector also covers today and the last 30 days. It reads aggregate counts from `ops_audience()`. A missing function displays a setup message. A failed request displays an unavailable state.

- Guest share divides distinct opted-in guest browsers by the sum of those browsers and active signed-in accounts. A person who changes browsers or signs in can count more than once.
- New and returning compare each active browser’s first observed date with the start of the selected window. A repeat visit within the first window is still new.
- Guest sessions include visits with active multiplayer play, even if browser storage is blocked. Playtime sums active seconds clipped to the window across sessions, including ongoing ones. Overlapping guest tabs count separately. The average only includes completed sessions.
- The dashboard does not receive guest names or identifying keys. Earlier guest activity cannot be inferred from the combined lobby count or registered account saves.

## Private staging

1. Use an isolated Supabase project with the game's prior migrations, then apply `supabase/migrations/20261221000000_game_admin.sql`. Check the hourly cleanup job. If pg_cron is absent, schedule `select public.ops_cleanup()` externally. Point `shared/supabase.ts` at the same test project for both staging builds. The browser uses only public keys.
2. Provision `app_metadata.dashboard_role` by verified user ID through trusted Supabase administration. Use exactly Owner, Developer, Moderator or Analyst. The legacy admin flag grants no dashboard access.
3. Configure the staging Worker with the exact private site origin in `ADMIN_ORIGIN` and a Worker secret named `SUPABASE_SERVICE_ROLE_KEY` (Supabase secret key or legacy service role JWT). Never put it in a frontend environment. This enables identity checks and replaces the old socket sky shortcut. Deploy compatible game and relay versions together. Older clients without identity binding cannot chat on an enabled relay.
4. Set the staging game's `CONFIG.net.url` to the staging socket and build with `VITE_ADMIN_TELEMETRY=true`. A query-string relay override cannot receive dashboard identity packets. Presence and moderation are operational. Identity binding remains available for moderation. Exercise analytics with the isolated test suite, since preview deployments do not collect session data.
5. Set `VITE_ADMIN_API` to the Worker HTTPS origin, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the same project's public settings in this app. Build and host `admin/dist` separately behind private access. Test two rooms, role revocation, expiry, chat, reconnection, guest sign-in, and known session times before any production rollout.

## Interpretation and limits

- Last save and lifetime progress are legacy estimates. Active time and retention begin with accepted telemetry. Session totals omit unreported time after a disconnect. Input inactivity becomes idle after 60 seconds.
- Presence is refreshed every 15 seconds and expires after 60. Counts may lag during reconnects or registry restarts. Live filters use exact rooms. Stored history groups interior rooms together to avoid building-level account histories.
- Visit sampling every 15 seconds may miss brief visits. The map reports aggregate contributions, not unique visitors. The relay accepts allowlisted labels and writes daily counters separately. Client-supplied measurements are approximate.
- Account restrictions apply to verified identities. Guest connections can reconnect anonymously. Client-only ability restrictions depend on compatible game builds. Acknowledgement means the room handled a command, without confirming display on every device.
- The directory currently loads all authorized account rows per refresh. Revisit pagination on the server and measure database load before a large deployment. Never paste secrets in audit reasons.
- Roll back by disabling the dashboard, removing the relay secret and rebuilding without the game flag. Leave saves and existing chat retention intact.


### Player count definitions

After consent, guest play uses a random browser key. Only its digest and first active date persist in guest history. Guest activity dates expire after 90 days. Guest records have no username, account link, room or session reference. Clearing browser storage starts a new guest identity. Storage-denied visits can contribute time without a guest key. The relay discards guest keys on signed-in heartbeats.

Unique counts include only identities with positive active time since instrumentation began. The same person can appear in both groups. The 1, 7 and 30 day windows include today in Nashville. Returning players first appeared before the window. Mean active time uses completed sessions clipped to the window, including sessions closed after a timeout.
