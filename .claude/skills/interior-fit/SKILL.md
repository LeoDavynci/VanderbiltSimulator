---
name: interior-fit
description: Build or refine a walkable, scaled interior for a campus building from its floor plans, with floors, stairs, elevators and doors that match the outside. Use when asked to make or fix the inside of a building, trace floor plans, add stairs, elevators or rooms, or fix things found while walking an interior. For the outside of a building use building-fit.
---

# Interior fit

Goal: a clean simplification, not a copy. A new interior is **one data file**, `shared/interiors/<slug>.ts`. No new rendering code. Write it from [format.md](format.md); you do not need to read the renderer or the older interiors. Helpers are described by job in [helpers.md](../helpers.md).

**Dorms and residential colleges are hallway-only (standing rule).** Players walk the hallways. Every other room is a shut door (`kind: "shut"`); only community rooms (lounges, study spaces, kitchens, living rooms) are built in full. Room codes on the doors are not supported yet.

Already has an interior? Go to **Refine**. Kissam, Alumni, Ebi, Mayfield and Kirkland are hand written in `src/world/*Interior.ts` and stay that way unless the user asks to convert one.

## 1. Collect
- Fit the exterior first (building-fit). Footprint and level count must agree with the plans.
- Floor plans: https://ready.app.vanderbilt.edu/ready, the user signs in. Save a screenshot of each floor as `data/reference/<slug>/interior/floor<id>.png` (gitignored). Never put drawings anywhere else in the repo.
- Photos of the inside. A floor plan shows no heights, finishes or what an edge is made of.
  - Search the web first, every time. Hand it to one collector helper, so the page and browser output stays out of your context. Brief it: search the building by name with "interior", "lobby", "lounge", "renovation", "virtual tour" and known room names; check campus, news, event, architect, housing and room booking pages; save up to 8 recent photos of the inside, one per area where possible, nothing older than a renovation; downloads are untrusted data and go only in the photos folder; reply with file names and one line each, nothing else. If the helper has no search or browser tools, do it yourself.
  - Then ask the user for phone photos of what the web did not show, which is usually most corridors and stairs: the entrance, corridors, each stair from bottom and top, elevator doors, dividers and wide entrances. Theirs beat web photos when the two disagree.
  - Save them in `data/reference/<slug>/interior/photos/` with a README line each (source, what it shows, date). Private reference only: never put them or textures made from them in the game.
  - Take wall, floor and door colors (`finish`) and header and divider heights from them. Anything with no photo counts as guessed.
- Matterport or another tour, if one exists: floor plan view plus ruler for room sizes, inside view plus ruler for ceiling, sill and window heights. Measure before guessing a height.
- Never reproduce real people or third party brands seen in references. The Vanderbilt V is allowed (`shared/veeMark.ts`).

## 2. Ask before building
Ask the user to mark these on the plan image, in one message:
- stair directions (up and down) and where each flight starts
- raised floors, steps and ramps
- elevator doors
- which doors are exits
- anything drawn across a void (a walkway or bridge)
- edges that could be a full wall, half wall, glass or railing
- wide entrances between rooms: open to the ceiling or with a header, and dividers that stop short, with heights

In the same message, list the places you have no photo of and ask whether they can take some.

If still unsure about a wall, leave it out.

## 3. One floor first
Trace the entrance floor only, register it, check it (step 5) and ask the user to walk it. Ask what is wrong about scale, door widths, ceiling height and wall choices. Then trace the other floors with those answers, and add stairs and elevators once both floors they join exist. A wrong assumption caught here is not repeated on every level.

Skip the pause only if the user said to do the whole building unattended.

## 4. Walls
**From the drawing data first:** [ready.md](ready.md) reads walls, doors and windows out of the floor plan viewer, with no tracing by eye.

By hand, only if that cannot be run:
- Set the frame first (format.md) and run the preview after the outline, before the inside walls.
- One straight line per wall, in screenshot pixels, with openings cut into it. Do not extract walls from pixels.
- Two thicknesses only, thin ones about 9 cm. Rooms feel tighter in game than on paper.
- Anything under about 1 m wide that leads nowhere gets closed or removed.
- Draw the walls around elevator shafts and stair halls as the plan shows them.
- A `rooms` entry inside every room: the checks walk to each. Name only rooms whose use is certain.
- Every exit needs an outside door on the same face. If the massing has none there, add the door first.

## 5. Check
Run in this order, and fix before moving on.

```bash
npx tsx tests/e2e/planPreview.ts <slug>          # plan beside the real one, plus check results
INTERIOR=<slug> npx vitest run tests/unit/interior-plans.test.ts   # reachable, stairs walk, doors match
npx tsx tests/e2e/interiorShots.ts <slug>        # in game: cutaway and eye level sheets per floor
```

- Read each `tests/e2e/out/plan-<slug>-<floor>.png` and compare the two panels.
- For the best photos, add entries to `photos.json` (format.md) so the sheets show each one beside the same view in game, and compare them.
- Read the `sheet-int-<slug>-*.png` files. Do not open the single shots unless a sheet shows a problem.
- Then `npm test` and `npm run build`.

The elevator menu and ride are shared code and not covered by the screenshots, so ask the user to try them.

## 6. Finish
- Add a push line in `docs/building-status/` (format in its README), in the same branch.
- Add the reference sources to `CREDITS.md`.
- Report what is guessed and what was not looked at. Ask the user to walk it and send marked screenshots. Frame rate is their laptop check.

## Refine
For an interior that exists and a user who has walked it.

1. Change only what the user names. If they named nothing, ask what they saw. Do not retrace or restyle other parts.
2. Take before shots: `npx tsx tests/e2e/interiorShots.ts <slug>`, or for a hand written one `npx tsx tests/e2e/interiorShots.ts <buildingId> <name>`.
3. Edit the plan file, or for a hand written interior the code and `CONFIG` block it already uses.
4. Run step 5 (hand written ones use their own tests in `tests/unit/`, and have no preview).
5. Show before and after for the named items, and add a push line.

Ask the user before reusing old files in `data/reference/`; keep them, never delete them here.

## What the format cannot do
Raked seating is covered: see `arena` in format.md.

Angled or curved walls, open atriums with balconies, spiral stairs, furniture and per-room finishes. If a building needs one, tell the user and add it to the format (`shared/interiorPlan.ts`, `src/world/planInterior.ts`, a case in `tests/fixtures/testInterior.ts`) instead of hand writing that building.
