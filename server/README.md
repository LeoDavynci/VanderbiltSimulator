# Multiplayer relay

A Cloudflare Durable Object, one room per name. It tells players who is in the room and passes poses between them (5 Hz per player for up to 10 players, 4 Hz for 11–20, and a 3 Hz floor at 21 or more). Rooms hold up to 16 players. `GET /status?room=lobby` returns `{ online, max }` so the client can distinguish a full lobby from other connection failures.

The wire format is in `src/net/protocol.ts`, shared with the game.

Chat needs a signed in account: the client sends its login token with each line, and the relay records the line in Supabase (`log_chat`, see
[supabase](../supabase/README.md)) before anyone sees it. The token is sent only to the relay in `src/core/config.ts`, or a local one in development.

A room also remembers two shared things: the helicopters, and where the one FSAE car was left.

```bash
cd server && npm install
npm run dev          # local server on http://localhost:8788
node test.mjs        # checks against it (URL=wss://... to test a deployed one)
npm run deploy       # needs `npx wrangler login` once
```

To point the game at a local server: `http://localhost:5173/?mp=ws://localhost:8788/ws`. `?name=Ann` sets the name used when joining the shared lobby.

The [relay workflow](../.github/workflows/deploy-relay.yml) deploys the Worker
on every push to `main` that changes the relay or a file it imports. A deploy
disconnects everyone who is playing, so the list of paths in that file is worth keeping. It uses the repository's GitHub
Actions secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`.
