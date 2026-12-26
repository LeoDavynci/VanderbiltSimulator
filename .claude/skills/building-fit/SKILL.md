---
name: building-fit
description: Photo-fit one or more campus buildings so the game model matches real photos. Gathers measured references (aerial plan, lidar heights, matched Google Earth and Street View cameras), has a builder agent write the massing, has a separate validator agent score it against a rubric, and has the builder apply the fixes, which are then re-scored so the recorded score describes the finished model. For a building that is already fitted use building-refine. Use when asked to fit, redo or validate a building's look (stairs, ramps, patios, fences, roofs, elevation), or to fit a list of buildings.
---

# Building fit loop

Resolve names, slugs or OSM ids in preflight. Fit a list one building at a time.

The loop: **gather, build, check, fix, re-score, lock**. The fit is only as good as what step 1 gathers, so finish that before any modeling.

Google imagery is private reference only. Never copy it into assets or textures (PRD data licensing).
Helpers are described by job in [helpers.md](../helpers.md).

Use `building-refine` for an authored or reviewed fit unless the user requests a redo. A status entry can cover other work, and the scaffold's automatic LiDAR flag does not distinguish a reviewed fit.

## 0. Pre-flight
Use the shared [preflight](../../building-common/preflight.md), [validation](../../building-common/validation.md), and [reporting](../../building-common/reporting.md) guides.

- Pick `<slug>`. For a new fit with a LiDAR draft:
  ```bash
  npx tsx tests/e2e/scaffold.ts <slug> "<Building Name>" [osmId]
  ```
  It writes `shared/fit<Name>.ts`, registers it in `LANDMARKS` and adds nine standard cameras. Pass the resolved id when names collide. Without a LiDAR draft, wire the fit by hand using [parts.md](parts.md). For a redo, edit the owning fit file. Add `fitViews` if needed for capture.

## 1. Gather
Follow the shared [reference guide](../../building-common/references.md).
1. **Measured set:** reuse the valid local set. For a new set or missing angles, use the capture command with the optional `SHOTS` filter:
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

   The oblique Earth views use the render cameras. The top is a city aerial covering the same ground. Check alignment and occlusion before treating a discrepancy as a model error. The script updates `README.md` and `pairs.json` and archives replaced pictures.
2. **Inspect the evidence.** Check the building and framing. Use the visible walls when the cyan map outlines are offset. If a camera is off centre or cuts off the building, adjust the view spot and recapture only the affected evidence, for example `SHOTS=ne,plan`. Use an eye-level view for a wall blocked by trees or neighbors.
3. **Street View and web:** what the air cannot show, at eye level. Hand it to one collector helper so the browser output stays out of your context. Brief it with:
   - the walls and spots that need it, entrances, stairs and blocked walls first. Up to 4 pictures, single spots only, no bulk capture;
   - use the in-app browser (Google refuses the scripted one) at 2560x1440: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=<lat>,<lon>&heading=<deg>&pitch=10&fov=90`. Wait until the address holds the camera (`...90y,120h,100t`) and the picture is sharp. Use `fov=45` for a close look at one door or window. Prefer the newest date without leaves ("See more dates");
   - save as `sv-<side>.png`, and give each a README line with the date and **the full address after loading**: the matching render camera is read from it;
   - up to 3 web photos under `web/` for what is still missing. Reply with file names and one line each, nothing else.

   If the helper has no browser, use existing authorized references. In attended work, collect a requested missing angle yourself.
4. **Vanderbilt floor plans (only when the layout matters):** use authorized local Ready drawings or the viewer with the user signed in. Read the ground floor and one typical floor. Record missing access as a blocker during unattended work.
   - Thin parallel lines in a wall are windows, swing arcs are doors, rows of treads are stairs (arrow UP or DN), outlines outside the walls are terraces.
   - Keep drawings in authorized private storage. Write observations in `data/reference/<slug>/plans.md`, one line per side. Mark anything unclear as unknown.

**When sources disagree:** heights come from lidar, positions from `plan.png` at ground level (tall roofs lean a little in it), layout from floor plans, looks from the newest photo. Lidar is from 2022: trust newer pictures where the building has changed.

**Demolished building:** reuse saved wall views and use historical Street View or web photos for gaps. If 2022 predates the demolition and the measured set is missing, use `AERIAL_YEAR=2022 SHOTS=top,plan,heights npx tsx tests/e2e/capture.ts <slug>`. Select only the missing shots.

## 2. Build (builder helper)
Put in the brief:
- the building, the reference folder, and "read `.claude/skills/building-fit/parts.md` instead of the large source files, and `rubric.md`, which you will be scored on". Add `details.md` when there are covered passages, lettering or banners, several OSM records or new walkable approaches;
- **first write `data/reference/<slug>/parts.md`**: every site part (stair, ramp, patio, path, fence, wall, level change, curb, bin) and every facade zone seen in the pictures, each with u/w position and size read from `plan.png` and heights from `heights.png` or a wall view. Open the full-size pictures for this. Missing site parts are where past fits lost the most points;
- then model every line of that list. Check the starting massing against `plan.png` and `heights.png` first. Mark estimates in a code comment;
- limit edits to the owning fit, its registration and views, plus reusable parts or opt-in wall kinds when existing ones cannot represent the evidence;
- pair useful eye-level photos with `streetView` or `photoView` cameras (see [parts.md](parts.md));
- use `npm run fit:render -- <slug> review [ne top ...] [--overlay]` for matched reference sheets. Use the [rendering guide](../../building-common/rendering.md) for baseline comparisons on a redo. Tick off the parts list against the final sheets and record missing parts.

## 3. Check (checker helper)
A fresh helper that never sees the builder's reasoning and never edits code. Give it `rubric.md`, the contact sheets, `plan.png`, `heights.png` and `plans.md` if there is one. Not the builder's parts list: it makes its own. It writes `docs/fit-reports/<slug>.md` (keeping a short history if the report exists) and replies with a score out of 100 and ranked numeric fixes.

## 4. Fix (the same builder) and re-score (the same checker)
- Send the report to the builder from step 2: it already knows the code and the pictures. It checks each fix against the evidence (the checker can be wrong), applies them, renders once, looks at the sheets, and runs the relevant targeted checks. Skipped or unfinished items go under `## Still open` in the report with the reason.
- Then send the checker the new sheets and the list of what changed. It re-judges the items that changed, looks for anything that got worse, and writes the final score next to the first one. **The final score is the one that is recorded.**
- Use the optional third-pass rule in the shared validation guide.

## 5. Lock
- Add or update status using the shared reporting guide. Use the same slug as the fit report for a new status file.
- In the report, add a dated line saying what changed, and bring `## Still open` up to date.
- Credit the source and license of any shipped asset in `CREDITS.md`.
- Run the shared final validation after updating status.
- Commit per building: message names the building and score, no em dashes. Never push unless the user says so.

## Several buildings
One builder at a time: `shared/buildingSpecs.ts` is shared. Buildings that share a design go to one builder with a shared kit file. Gathering for the next building, checkers and [a second capture](../../building-common/rendering.md#several-at-once) can run meanwhile.

## Report to the user
Use the shared report fields and issue checklist for each building.
