---
name: contribute
description: Walk someone through contributing to this game from start to finish, even if they have never used Git. Claims a building or feature, makes a branch, builds it, tests it, opens the pull request, and later answers the review. Use when someone says they want to contribute, add or improve a building or feature, submit or send their work, update their pull request, or address a review, and they are not a maintainer.
---

# Contribute

The person may be new to Git and to coding agents. Do the Git work for them. Before each command that
changes something outside this folder, say in one plain sentence what it does. Ask one question at a time.

Main repo: `LeoDavynci/VanderbiltSimulator`. `CONTRIBUTING.md` has the rules. They apply to you too.

Work out where they are and start at that step: nothing yet (1), claimed or half built (3), built (4),
pull request open (6).

## 1. Check the setup
- `node --version` (24 or newer), `git --version`, `gh auth status`. Install what is missing after asking.
  `gh auth login` needs the person: ask them to run it in a second terminal window and choose GitHub.com, HTTPS, browser.
- `git remote -v`: `origin` must be their own fork and `upstream` the main repo. If they cloned the main repo, run
  `gh repo fork --remote`, which sets both.
- `npm ci` if `node_modules` is missing.
- If `git config user.email` is empty, set it for this repo to their GitHub noreply address
  (`<id>+<login>@users.noreply.github.com`, from `gh api user`), so their real email stays private.

## 2. Choose and claim
1. Ask what they want to make, if they have not said.
   No idea? Offer three named buildings from `public/world/buildings.json` whose ids are in no file in `docs/building-status/`.
2. Check nobody has it: `gh issue list -R LeoDavynci/VanderbiltSimulator --state open --search "<name>"`, the same with
   `gh pr list`, and `docs/building-status/`. If someone does, say so and offer something else.
3. Show them a title and two sentences, and on their yes open the issue:
   `gh issue create -R LeoDavynci/VanderbiltSimulator --title "Building: <name>" --body "<what>"`.
4. A **feature** waits here. Tell them a maintainer has to add the `approved` label first, and that they can come back
   and type the same command. Check with `gh issue view <n> --json labels`. Buildings and bug fixes can start now.

## 3. Build
- `git fetch upstream && git switch -c <building|feature|fix>/<slug> upstream/main`
- Building with no hand fit: the `building-fit` skill. Already fitted: `building-refine`. Only its windows: `new-windows`. Inside: `interior-fit`.
  Those skills can start helpers and use a lot of tokens, so say that before you begin.
- Feature or fix: tell them your plan in a few lines, then make the smallest version that works. Follow `CLAUDE.md`.
- One building or one feature. Leave other files alone, and never touch `.github/`, `.claude/`, `.agents/`, `server/`,
  `supabase/`, `package.json` or account code unless the approved issue is about them.
- No new dependency, no real people (except football starters, see docs/decisions.md), no copied imagery, no keys or passwords.

## 4. Test
1. `npm test` and `npm run build`. Fix what fails. Do not weaken or delete a test to make it pass.
2. Start `npm run dev` in the background and ask them to open http://localhost:5173, press Play and go look.
   Give them a short list for this change: does it look right from each side and up close, can you walk around it
   and through its doors, does anything flicker or block you, is the game still smooth.
3. Fix what they find and repeat until they are happy. You cannot judge the frame rate, they can.
4. Make a before and an after screenshot. For a building, `tests/e2e/out/` already has them.

## 5. Send it
1. Show `git status` and `git diff --stat upstream/main` with a plain summary. Remove anything that does not belong.
2. On their yes: commit, then `git push -u origin HEAD`.
3. Fill in `.github/pull_request_template.md`, honestly: tick only what was done. Save it outside the repo and run
   `gh pr create -R LeoDavynci/VanderbiltSimulator --base main --head <login>:<branch> --title "<title>" --body-file <file>`.
4. Run `gh pr view --web`, and tell them to press Edit and drag the screenshots into "Before and after". You cannot upload images.
5. Tell them what is next: a maintainer starts the checks and reviews it. GitHub emails them.

## 6. After the review
- Read it: `gh pr view <n> -R LeoDavynci/VanderbiltSimulator --comments`, and the line comments with
  `gh api repos/LeoDavynci/VanderbiltSimulator/pulls/<n>/comments`. Failed checks: `gh pr checks <n>`.
- Say in plain words what is asked. Fix it, test again (step 4), commit and push to the same branch. The pull request
  updates by itself: never open a second one.
- Conflicts or an old branch: `git fetch upstream && git merge upstream/main`, then test again. Never force push.
