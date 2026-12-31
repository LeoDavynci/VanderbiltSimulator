# Vanderbilt Campus Game

Browser open-world game, GTA-style comedy, on a 1:1 Vanderbilt campus.
Private, friends only, laptops only. Solo dev. Full product spec is in
docs/PRD.md.

## Commands
- npm run dev: start the Vite dev server
- npm run build: type check and production build
- npm test: unit tests (Vitest)
- Not yet wired: npm run e2e, data:osm, data:lidar, build:world, data:validate

## Conventions
- TypeScript strict, no any. One system per file.
- Math and generation code is pure functions so it can be unit tested.
- Units are meters and seconds. Axes: +x east, +y up, +z north.
  Yaw 0 faces north, positive turns clockwise toward east.
- All tunable numbers live in src/core/config.ts, never inline.
- src must not import from tools. Shared types and math live in shared/.
- Use thin instances for anything repeated (trees, people, lamps, benches).
- `public/world/` and `data/` are ignored except for the campus files listed
  in [Campus data](docs/campus-data.md).
- Every asset needs an entry in CREDITS.md with source and license.
- Do not add a dependency without saying why in the commit message.

## Architecture
- src/core/game.ts: owns the engine, scene, and an ordered list of Systems
  (anything with update(dt)). New features are Systems registered in main.ts.
- src/core/events.ts: typed event bus so systems do not import each other.
- shared/: coordinates and world constants used by game and tools.

## Code graph (graphify)
- Use the `graphify` CLI to locate files, symbols, and call paths before broad grepping or reading whole files.
- Do NOT read `graphify-out/graph.json` or the full `graphify-out/GRAPH_REPORT.md` directly into context (they are large and will waste tokens). Always use the terse CLI commands:
  - `graphify def <NAME>`, `graphify callers <NAME>`, `graphify callees <NAME>`, `graphify importers <FILE>`, `graphify tests <NAME>`, `graphify outline <FILE>`
  - `graphify query "<question>"`, `graphify path "<A>" "<B>"`, `graphify explain "<concept>"`, `graphify affected "<NAME>"`
- Read the exact file/line ranges `graphify` points to before editing.
- `graphify-out/` is local and gitignored. Build or refresh the AST graph locally with `graphify update .` (no LLM tokens needed, ~30s), or install automatic refresh with `graphify hook install`.
- If `graphify` is not installed on the machine, fall back to targeted search and read only the needed line ranges.

## Working agreement
- First step of every major change, before reading or editing anything: pull from
  `main` (`git fetch origin main`, then start the branch from `origin/main`, or
  merge `origin/main` into the branch you are on). Commit or stash work in
  progress first, never throw it away.
- Work one task at a time from the PRD task list. Do not start the next task
  or phase until the acceptance test passes.
- Before saying a task is done: run npm test and npm run build.
- Frame rate cannot be judged in headless Chrome. Ask the user to run the
  perf check on the real laptop and report the numbers.
- If data is missing or a decision is not in the PRD, stop and ask.
- Tone is comedic. No weapons or injuries. The professor roster, player
  opt-in NPCs and football starters are documented exceptions to the generic NPC rule
  (see docs/decisions.md and Accounts in docs/PRD.md).
- Do not use em dashes in code comments, docs, or commit messages.

## Building status
- The /buildings page is built from docs/building-status/*.json. When a building
  is finished, add or update its file in the same branch (format in
  docs/building-status/README.md). Do not add it while the work is unfinished.

## Contributors
- The repo is public. Someone without write access uses the `contribute` skill, which replaces the task board
  steps. How it works is in CONTRIBUTING.md.
- Maintainers review pull requests with the `review-pr` skill. Never check out, install, build or test someone
  else's pull request on your own computer: that runs their code next to your logins.
- `main` is protected: every change goes through a pull request.

## Budgets
Draw calls under 500. Triangles on screen under 2M. Initial download under
40 MB. Texture memory under 512 MB. 60 fps on the user's laptop, 30 fps floor.
