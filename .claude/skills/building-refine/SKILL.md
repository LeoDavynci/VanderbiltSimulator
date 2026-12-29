---
name: building-refine
description: Improve a building that is already fitted, working on top of the current model. Fixes what the user names, or the open items in its fit report, and shows before and after. Use when asked to refine, improve, tweak or fix the look of a building that already has a hand fit. For a building with no hand fit yet use building-fit.
---

# Refine a fitted building

Input: a building name, and optionally what is wrong with it.

Edit the existing fit within the requested scope. Preserve [local references](../../building-common/references.md).

Helpers are described by job in [helpers.md](../helpers.md).

This skill shares its tools with building-fit: [details.md](../building-fit/details.md), [parts.md](../building-fit/parts.md), [rubric.md](../building-fit/rubric.md) and the scripts in `tests/e2e/`.

For window-only work, use `new-windows`.

## 1. Find where it stands
Use the shared [preflight](../../building-common/preflight.md), [validation](../../building-common/validation.md), and [reporting](../../building-common/reporting.md) guides.

- Follow the owning registration or recipe. Use `building-fit` for a footprint shell or an unreviewed automatic LiDAR fit.
- `docs/building-status/*.json` lists it by OSM id, with the last score. `docs/fit-reports/<slug>.md` has the history and `## Still open`.
- `<slug>` is the report's name. If the status file or report covers several buildings, use a short slug for this one.

## 2. Pick the work (first that applies)
1. **What the user named** ("the stairs are off").
2. **The report's `## Still open` items.**
3. **Neither:** render the reference pairs with `review` and have a fresh checker use the rubric to list ranked fixes.

## 3. Save the baseline

- Reuse valid references and pair them with current cameras in `data/reference/<slug>/pairs.json`. Add cameras and capture evidence only for gaps that affect the work. For a missing plan, use `SHOTS=plan npx tsx tests/e2e/capture.ts <slug>`. For historical imagery, follow [building-fit](../building-fit/SKILL.md).
- Before editing, save the affected views with `npm run fit:render -- <slug> before [ne top ...]`. Include nearby geometry that the edit could affect. Use the same cameras and options for `after`. See the [rendering guide](../../building-common/rendering.md).

## 4. Make the scoped change
- A small, clear change (a height, a color, one part): do it yourself.
- Anything bigger: one builder helper, briefed with the work list, the massing file, the reference folder, parts.md and the rules above.
- Compare saved and current renders with `npm run fit:render -- <slug> after [ne top ...]`. For visual scoring, use `review` to compare the current render with the real references. Check nearby geometry for regressions.
- Use targeted checks during iteration.

After a bigger change, have the checker from step 2, or a fresh checker, score the new reference sheets. After a small change, retain the previous score as historical and label this revision as unscored. Apply the optional third-pass rule only within the requested scope.

## 5. Record and report
- Show the user the before and after sheets that changed, and say what was not done.
- In the report, add a dated line saying what changed and bring `## Still open` up to date.
- Update status using the shared reporting guide, then run shared final validation.
- Commit per building, no em dashes. Never push unless the user says so. Frame rate is the user's check on the laptop.
