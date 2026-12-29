# Contributing

You can add a building, an interior, a feature or a fix with your own Claude Code
or Codex. You do not need to know Git. The step by step guide is at
**https://vanderbiltsimulator.vercel.app/contribute/**.

## The short version

```bash
gh repo fork LeoDavynci/VanderbiltSimulator --clone
cd VanderbiltSimulator
npm ci
claude        # then type: /contribute
codex         # or, in Codex, type: $contribute
```

The `contribute` skill claims your idea, makes a branch, builds, tests and opens the
pull request with you. It explains each step and asks before anything is sent.

## What happens to your work

1. You work on your own copy (a fork). Nothing you do there can break the game.
2. You open a pull request. A maintainer lets the automatic checks run.
3. A maintainer reviews it and may ask for changes. Tell your AI tool "address the
   review on my pull request" and push again.
4. A maintainer merges it, and it is in the game a few minutes later.

Only the maintainers can merge.

## Rules

- **Claim it first.** Open an issue, so two people do not build the same thing. For a
  building you can start right away. For a feature, wait for the `approved` label, so
  you do not spend your tokens on something we cannot take.
- **One thing per pull request.** One building or one feature.
- **Look at it yourself.** Run the game and add before and after screenshots.
- **No real people** (except football starters, see [docs/decisions.md](docs/decisions.md)), weapons or injuries. The tone is comedic.
- **Nothing copied.** Google imagery is for looking at only. List any new asset in
  `CREDITS.md` with its source and license.
- **Leave these alone** unless your issue is about them: `.github/`, `.claude/`,
  `.agents/`, `server/`, `supabase/`, `package.json`, and anything to do with accounts.
- Never put a password, key or token in the code, an issue or a pull request.

The code conventions are in [CLAUDE.md](CLAUDE.md), which your AI tool reads by itself.

## Optional: lower token usage with graphify

This repo is large (~1,700 TypeScript files). To let Claude Code, Codex, or other
agents look up definitions, callers, and imports cheaply instead of grepping and
reading whole files, you can build a local AST code graph (no LLM tokens needed,
kept out of git):

```bash
uv tool install graphifyy
graphify update .
graphify hook install   # optional: refreshes on commit/checkout/merge
```

## Multiplayer and accounts

`npm run dev` joins the real lobby when you press Play. To test on your own, run the
relay on your computer (`cd server && npm ci && npm run dev`) and open
`http://localhost:5173/?mp=ws://localhost:8788/ws`.

## Terms

By opening a pull request you confirm that you have the right to submit the work, and
you give the maintainers permission to use, change, publish and relicense it as part of
this project, for free and for good. You keep your own rights to it.

This repository is public so that people can read it and contribute. It has no open
source license, so ask before you reuse the code somewhere else. Map data from
OpenStreetMap is under the ODbL, see [CREDITS.md](CREDITS.md).

## Security problems

Do not open an issue. Use
[Report a vulnerability](https://github.com/LeoDavynci/VanderbiltSimulator/security/advisories/new).
