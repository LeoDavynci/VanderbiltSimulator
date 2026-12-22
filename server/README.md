# Multiplayer relay

A Cloudflare Durable Object, one room per name. It tells players who is in the room and passes poses between them (5 Hz per player for up to 10 players, 4 Hz for 11–20, and a 3 Hz floor at 21 or more). Rooms hold up to 16 players. `GET /status?room=lobby` returns `{ online, max }` so the client can distinguish a full lobby from other connection failures.

The wire format is in `src/net/protocol.ts`, shared with the game.

Chat needs a signed in account: the client sends its login token with each line, and the relay records the line in Supabase (`log_chat`, see
[supabase](../supabase/README.md)) before anyone sees it. The token is sent only to the relay in `src/core/config.ts`, or a local one in development.

A room also remembers two shared things: the helicopters, and where the one FSAE car was left.

The lobby also has fake players (`CONFIG.bot`, `src/npc/botLobby.ts`). With nobody real online there are up to `count` of them, and each real
player takes the place of one. Who is online comes from the clock, so an empty lobby does no work. While somebody is in, the relay works out a
second of movement at a time and sends it as one message a second (`src/net/botWire.ts`), to games that join with `&bots=1`. Set `count` to 0 to
turn them off. They find their way with `src/campus.bin`, a map of what is solid at body height: run `npm run build:botmap` in the repo root and
commit it after moving buildings, trees or paths.

```bash
cd server && npm install
npm run dev          # local server on http://localhost:8788
node test.mjs        # checks against it (URL=wss://... to test a deployed one)
npm run deploy       # needs `npx wrangler login` once
```

To point the game at a local server: `http://localhost:5173/?mp=ws://localhost:8788/ws`. `?name=Ann` sets the name used when joining the shared lobby.

The [relay workflow](../.github/workflows/deploy-relay.yml) deploys the Worker
on every push to `main`, including merges. It uses the repository's GitHub
Actions secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`.
