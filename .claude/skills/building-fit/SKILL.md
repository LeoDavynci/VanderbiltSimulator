---
name: building-fit
description: Photo-fit one or more campus buildings so the game model matches real photos. Gathers measured references (aerial plan, lidar heights, matched Google Earth and Street View cameras), has a builder agent write the massing, has a separate validator agent score it against a rubric, and has the builder apply the fixes, which are then re-scored so the recorded score describes the finished model. For a building that is already fitted use building-refine. Use when asked to fit, redo or validate a building's look (stairs, ramps, patios, fences, roofs, elevation), or to fit a list of buildings.
---

# Building fit loop

Input: one or more building names exactly as in `LANDMARKS` / OSM (for example "Kirkland Hall"). Fit a list one building at a time.

The loop: **gather, build, check, fix, re-score, lock**. The fit is only as good as what step 1 gathers, so finish that before any modeling.

Google imagery is private reference only. Never copy it into assets or textures (PRD data licensing).
Helpers are described by job in [helpers.md](../helpers.md).

**Already fitted?** If the scaffold refuses a building as hand fitted, or a file in `docs/building-status/` lists its OSM id, use the `building-refine` skill instead. Run this one on it only if the user asks for a redo.

## 0. Pre-flight
- `git status` must be clean. Work on a branch.
- Pick `<slug>`. For a building with no hand fit yet:
  ```bash
  npx tsx tests/e2e/scaffold.ts <slug> "<Building Name>"
  ```
  It writes `shared/fit<Name>.ts` from the lidar massing, points the `LANDMARKS` entry at it and adds `tests/e2e/views<Name>.ts` with the nine standard cameras. For a refit, edit the existing file. If its views do not use `fitViews`, add that line first (see [parts.md](parts.md), Views).

## 1. Gather
1. **Measured set (one command, about 90 s):**
   ```bash
   npx tsx tests/e2e/capture.ts <slug>
   ```
   It writes to `data/reference/<slug>/`:

   | File | What it settles |
   |---|---|
   | `plan.png` | the 2026 leaf-off city aerial, turned to the building's grid with u/w meters drawn on. Read walls, paths, stairs, fences and planters straight off it as coordinates |
   | `heights.png` | lidar roof heights in meters above the base, same frame. Read eaves, ridges, parapets, towers and penthouses off it |
   | `ge-ne/se/sw/nw.jpg` | the corners |
   | `ge-u1/w1/u0/w0.jpg` | each wall straight on (`u1` is the wall at the high u end): window rhythm, floor lines, entrances |
   | `ge-top.jpg` | the aerial, north up, over the same ground as the `top` render |

   Every `ge-` picture is taken from the exact camera of the render with the same name, so differences between the two are model errors. The script also writes `README.md` and `pairs.json`. A picture it replaces moves to `old/`.
2. **Look at all of it yourself.** Check that the right building is in the middle. The cyan map outline can be a meter or two off the real walls: the picture wins. If the building is off centre or cut off, fix `u`, `w`, `reach` or `grid` in the views file and run it again. If a neighbor or tree blocks a wall, note that wall for Street View. `SHOTS=ne,plan` retakes single pictures.
3. **Street View and web:** what the air cannot show, at eye level. Hand it to one collector helper so the browser output stays out of your context. Brief it with:
   - the walls and spots that need it, entrances, stairs and blocked walls first. Up to 4 pictures, single spots only, no bulk capture;
   - use the in-app browser (Google refuses the scripted one) at 2560x1440: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=<lat>,<lon>&heading=<deg>&pitch=10&fov=90`. Wait until the address holds the camera (`...90y,120h,100t`) and the picture is sharp. Use `fov=45` for a close look at one door or window. Prefer the newest date without leaves ("See more dates");
   - save as `sv-<side>.png`, and give each a README line with the date and **the full address after loading**: the matching render camera is read from it;
   - up to 3 web photos under `web/` for what is still missing. Reply with file names and one line each, nothing else.

   No browser in the helper: do it yourself.
4. **Vanderbilt floor plans (only when the layout matters):** https://ready.app.vanderbilt.edu/ready in the browser pane, ask the user to sign in, then Floor Plans. Read the ground floor and one typical floor.
   - Thin parallel lines in a wall are windows, swing arcs are doors, rows of treads are stairs (arrow UP or DN), outlines outside the walls are terraces.
   - Never save or commit the drawings. Write what you read in `data/reference/<slug>/plans.md`, one line per side. Mark anything unclear as unknown.

**When sources disagree:** heights come from lidar, positions from `plan.png` at ground level (tall roofs lean a little in it), layout from floor plans, looks from the newest photo. Lidar is from 2022: trust newer pictures where the building has changed.

**Demolished building:** run `AERIAL_YEAR=2022 SHOTS=top,plan,heights npx tsx tests/e2e/capture.ts <slug>` (the city has most years back to 1996). Earth shows a cleared site, so use older Street View dates and web photos for the walls.

Never delete anything in `data/reference/`: it is not in git and some of it cannot be captured again.

## 2. Build (builder helper)
Put in the brief:
- the building, the reference folder, and "read `.claude/skills/building-fit/parts.md` instead of the large source files, and `rubric.md`, which you will be scored on". Add `details.md` when there are covered passages, lettering or banners, several OSM records or new walkable approaches;
- **first write `data/reference/<slug>/parts.md`**: every site part (stair, ramp, patio, path, fence, wall, level change, curb, bin) and every facade zone seen in the pictures, each with u/w position and size read from `plan.png` and heights from `heights.png` or a wall view. Open the full-size pictures for this. Missing site parts are where past fits lost the most points;
- then model every line of that list. Correct the scaffold's lidar draft against `plan.png` and `heights.png` first. Mark estimates in a code comment;
- the files it may touch: `shared/fit<Name>.ts`, its `LANDMARKS` entry, its views, and new part functions or opt-in wall kinds only when nothing fits;
- add two photo cameras with `streetView(slug, 1 | 2, "<address from README.md>")` and their pairs to `pairs.json`;
- render and compare on the contact sheets, reference left, render right, at most three full passes. A view name instead of `fit-<slug>-` renders just that one:
  ```bash
  npm run build:specs && npx tsx tests/e2e/screenshots.ts fit-<slug>- --clean && npx tsx tests/e2e/sheet.ts <slug>
  ```
- before replying, tick off the parts list against the last sheets and fix what is missing;
- finish with `npm test 2>&1 | tail -20` and `npm run build 2>&1 | tail -5` (`building-status.test.ts` fails until the lock step), and reply briefly with the parts it could not model.

## 3. Check (checker helper)
A fresh helper that never sees the builder's reasoning and never edits code. Give it `rubric.md`, the contact sheets, `plan.png`, `heights.png` and `plans.md` if there is one. Not the builder's parts list: it makes its own. It writes `docs/fit-reports/<slug>.md` (keeping a short history if the report exists) and replies with a score out of 100 and ranked numeric fixes.

## 4. Fix (the same builder) and re-score (the same checker)
- Send the report to the builder from step 2: it already knows the code and the pictures. It checks each fix against the evidence (the checker can be wrong), applies them, renders once, looks at the sheets, and runs the tests and build. Skipped or unfinished items go under `## Still open` in the report with the reason.
- Then send the checker the new sheets and the list of what changed. It re-judges the items that changed, looks for anything that got worse, and writes the final score next to the first one. **The final score is the one that is recorded.**
- Stop there. A third round is for the user to ask for.

## 5. Lock
- Add or update `docs/building-status/<slug>.json` (same slug as the fit report, format in `docs/building-status/README.md`) with the final score.
- In the report, add a dated line saying what changed, and bring `## Still open` up to date.
- Add any new reference source to `CREDITS.md` if something shipped.
- `npm test 2>&1 | tail -8` and `npm run build 2>&1 | tail -3` must pass.
- Commit per building: message names the building and score, no em dashes. Never push unless the user says so.

## Several buildings
One builder at a time: `shared/buildingSpecs.ts` and the render output folder are shared. Buildings that share a design go to one builder with a shared kit file. Gathering for the next building and checkers can run meanwhile.

## Report to the user
One table: building, first score, final score, what the fixes changed or skipped, biggest remaining mismatch, what is blocked. Frame rate is not judged here; the user runs the perf check on the laptop.
