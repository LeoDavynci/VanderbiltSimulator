---
name: building-refine
description: Improve a building that is already fitted, working on top of the current model. Fixes what the user names, or the open items in its fit report, and shows before and after. Use when asked to refine, improve, tweak or fix the look of a building that already has a hand fit. For a building with no hand fit yet use building-fit.
---

# Refine a fitted building

Input: a building name, and optionally what is wrong with it.

Rules:
- Change only what is being refined. Never rewrite the massing, never run `scaffold.ts`, never start over.
- Never delete references. A demolished building's cannot all be captured again.

Helpers are described by job in [helpers.md](../helpers.md).

This skill shares its tools with building-fit: [details.md](../building-fit/details.md), [parts.md](../building-fit/parts.md), [rubric.md](../building-fit/rubric.md) and the scripts in `tests/e2e/`.

Only the windows, or a switch to the new modeled windows: use new-windows.

## 1. Find where it stands
- The `LANDMARKS` entry in `shared/buildingSpecs.ts` names the massing. No hand fit anywhere (the `scaffold.ts` command would accept it): stop and use building-fit.
- `docs/building-status/*.json` lists it by OSM id, with the last score. `docs/fit-reports/<slug>.md` has the history and `## Still open`.
- `<slug>` is the report's name. If the status file or report covers several buildings, use a short slug for this one.

## 2. Save the "before"
- If `data/reference/<slug>/pairs.json` is missing, write it, pairing the existing references with views. Use the building's current views, or add the seven (`fitViews` plus two `photoView`, see parts.md).
- If there are no references at all (they are gitignored, so a fresh machine has none), collect them as in building-fit step 1. Keep any existing file.
- Render and copy the sheets aside:
  ```bash
  npm run build:specs && npx tsx tests/e2e/screenshots.ts fit-<slug>- --clean && npx tsx tests/e2e/sheet.ts <slug>
  for f in tests/e2e/out/sheet-<slug>-*.png; do cp "$f" "${f/sheet-/before-}"; done
  ```

## 3. Pick the work (first that applies)
1. **What the user named** ("the stairs are off").
2. **The report's `## Still open` items.**
3. **Neither:** a fresh checker helper scores the current model once with the rubric, from the sheets and `plans.md`, and lists ranked fixes. It never edits code.

Add a reference only if the change needs a view the folder does not have.

## 4. Make the change (one round)
- A small, clear change (a height, a color, one part): do it yourself.
- Anything bigger: one builder helper, briefed with the work list, the massing file, the reference folder, parts.md and the rules above.
- Render again and compare the new sheets with the `before-` ones. Nothing that matched may get worse.
- `npm test 2>&1 | tail -8` and `npm run build 2>&1 | tail -3` must pass.

Do not validate afterwards. The user judges from the before and after.

## 5. Record and report
- Show the user the before and after sheets that changed, and say what was not done.
- In the report, add a dated line saying what changed and bring `## Still open` up to date.
- In the status file, update the date and add a push line. Keep the old score, or use the validator's if it ran, and end the line with "fixes applied, not re-scored".
- Commit per building, no em dashes. Never push unless the user says so. Frame rate is the user's check on the laptop.
