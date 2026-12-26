---
name: interior-fit
description: Build or refine a walkable, scaled interior for a campus building from its floor plans, with floors, stairs, elevators and doors that match the outside. Use when asked to make or fix the inside of a building, trace floor plans, add stairs, elevators, rooms or furniture, furnish a room from photos, or fix things found while walking an interior. For the outside of a building use building-fit.
---

# Interior fit

Build a simplified, walkable interior in `shared/interiors/<slug>.ts` using [format.md](format.md). Register it in `shared/interiors/index.ts` and import generated Ready floor files when used. The shared renderer builds registered plans. Helpers are described in [helpers.md](../helpers.md).

**Dorms and residential colleges are hallway-only (standing rule).** Players walk the hallways. Every other room is a shut door (`kind: "shut"`); only community rooms (lounges, study spaces, kitchens, living rooms) are built in full. Doors from Ready carry their room number; add `sign` to the others.

For an existing interior, follow the plan registry or the custom builder in `src/systems/buildingAccess.ts` and go to [Refine](#refine). Keep its current implementation unless the user requests conversion.

Use the shared [preflight](../../building-common/preflight.md), [validation](../../building-common/validation.md), and [reporting](../../building-common/reporting.md) guides.

## 1. Collect
- Confirm the exterior footprint, floor heights and entrances against the plans. Fit the exterior first if it lacks the geometry needed to register the interior.
- Start with [Ready vectors](ready.md) for each floor. Compare the [door swing and room area scale estimates](../../../tools/ready/scale.md) against exterior anchors. Follow the [Ready review guide](../../../tools/ready/review.md) to inspect the registered conversion. If using a preliminary overlay to select anchors, regenerate it with the verified scale before approving any doors. Use a private screenshot as a review aid or tracing fallback when vectors are unavailable. Follow the shared [reference guide](../../building-common/references.md) for access and storage.
- Photos of the inside. A floor plan shows no heights, finishes or what an edge is made of.
  - Reuse authorized local photos. For gaps, search campus, architect, housing and event pages by building and room name. A collector can save up to eight useful photos from after the latest relevant renovation.
  - In attended work, ask for missing views of the entrance, corridors, stair flights, elevator doors, dividers and wide openings. Prefer current photos of the exact area.
  - Keep downloads in `data/reference/<slug>/interior/photos/` with a README line for source, subject and date. Use them to set finishes and estimate header and divider heights. Record estimates and gaps.
- Matterport or another tour, if one exists: floor plan view plus ruler for room sizes, inside view plus ruler for ceiling, sill and window heights. Measure before guessing a height.
- Never reproduce real people or third party brands seen in references. The Vanderbilt V is allowed (`shared/veeMark.ts`).

## 2. Resolve ambiguities
Number unresolved items with floor, location and evidence. In attended work, ask for the outstanding decisions in one message:
- stair directions (up and down) and where each flight starts
- raised floors, steps and ramps
- elevator doors
- which doors are exits
- anything drawn across a void (a walkway or bridge)
- edges that could be a full wall, half wall, glass or railing
- wide entrances between rooms: open to the ceiling or with a header, and dividers that stop short, with heights

In attended work, list in the same message the places you have no photo of and ask whether they can take some.

For unattended work, record the ambiguity and proceed where the evidence supports a reversible choice. Defer uncertain walls where omission is safe. Preserve existing boundaries where a change could open an unintended route.

## 3. One floor first
Build and register the entrance floor first. Run the targeted checks in step 6. In attended work, ask the user to walk it and confirm scale, door widths, ceiling height and wall choices. Apply the calibration to the remaining floors, then add stairs and elevators once the connected floors exist.

For unattended work, keep the one-floor gate. Check frame scale and orientation against the exterior, exits against facade doors, and representative door widths, headroom and walking routes before tracing additional floors.

## 4. Walls
Use [Ready](ready.md) to generate floor data. Inspect inferred walls and doors, confirm openings against the drawing and add the verified exits, slab outline, stairs and [elevators](ready.md#elevators) in the plan. Override generated fields where the plan imports them. Diagonal and curved walls arrive as `paths`: compare them with the drawing too, and check the converter skips.

For manual tracing:
- Set the frame first (format.md) and run the preview after the outline, before the inside walls.
- One straight line per wall, in screenshot pixels, with openings cut into it. A diagonal or curved wall is a list of points in `paths`. Do not extract walls from pixels.
- Simplify to two thicknesses where the drawing permits. Thin walls are about 9 cm.
- Anything under about 1 m wide that leads nowhere gets closed or removed.
- Draw the walls around elevator shafts and stair halls as the plan shows them.

Build stairs with the [stair guide](stairs.md): count and measure the steps on the drawing, take railings from photos.

For either source, put a `rooms` point inside each playable room for the route checks. Match exits to doors in the owning exterior fit. Where the exterior door is missing, verify it from evidence before adding it.

## 5. Finishes and furniture
Give floors, ceilings and walls their look with the [finishes guide](finishes.md) first, so that furniture is placed and compared in a finished room.

Furnish the rooms people can enter with the [furniture guide](furniture.md): list what each photo shows, take positions from the drawing, work out sizes, build with the shared pieces, compare beside the photo, then fill what no photo shows from similar rooms. Do this after the walls pass their checks.

## 6. Check

For existing plans with exterior glazing, run the [window alignment check](../../../tools/ready/accuracy.md) with a known threshold datum. Treat ambiguous pairs as unresolved.
Use the plan preview to inspect geometry and check output. Run focused tests for changed routes and stairs, and capture in-game views to review the result.

```bash
npx tsx tests/e2e/planPreview.ts <slug>          # plan beside the real one, plus check results
INTERIOR=<slug> npx vitest run tests/unit/interior-plans.test.ts   # reachable, stairs walk, doors match
npx tsx tests/e2e/interiorShots.ts <slug>        # in game: cutaway and eye level sheets per floor
```

- Read the affected `tests/e2e/out/plan-<slug>-<floor>.png` files. The script shows the plan alone if no private floor PNG is available.
- For the best photos, add entries to `photos.json` (format.md) so the sheets show each one beside the same view in game, and compare them.
- Read the `sheet-int-<slug>-*.png` files. Use `--shots=1-top,1-room1-` to limit an iteration to the cutaway and views of the first room on floor 1. Capture all relevant new areas in the final review.
- The tests also hold every interior to the detail limit in `CONFIG.planInterior.limits` (triangles, meshes, lamps) and print its numbers when it is over. Simplify the most repeated furniture first.

**Score it.** For a new interior, or a refinement that changes the layout, a stair or several rooms: run the full sheets with `--empty` and give the plan previews, sheets and private references to a checker who did not build it, with the [rubric](rubric.md) but without your notes. Check its findings against the evidence, fix them in ranked order, render again and have the same checker re-score, as in [validation](../../building-common/validation.md). Skip this for a small change: look at the changed and neighboring views yourself and keep the old score.

The elevator menu and ride are shared code and not covered by the screenshots, so record a pending manual check or ask the user to try them in attended work.

## 7. Finish
- Record status and run the shared final validation. If scored, save the report and `interiorScore` as in [reporting](../../building-common/reporting.md). Credit sources and licenses for shipped assets in `CREDITS.md`.
- Report estimates, inferred finishes and furniture, unverified areas and remaining manual checks. In attended work, ask the user to walk the changed routes and send marked screenshots. Frame rate is their laptop check.

## Refine
1. Scope the change to the named areas and reuse the relevant private evidence.
2. Save the baseline with `npx tsx tests/e2e/interiorShots.ts <slug> --before [--shots=1-top,1-room1-]`. For a custom interior pass `<buildingId> [name]` instead of the slug and use prefixes such as `f1-`.
3. Edit the owning plan or custom builder. For furniture, follow the [furniture guide](furniture.md), and for stairs the [stair guide](stairs.md). Use `--after` with the same identifier to replay the saved cameras and compare with the baseline. Use an unstaged run for new areas the baseline did not capture.
4. Use step 6 for registered plans, or the relevant tests in `tests/unit/` for a custom builder. Show the matched comparison and finish as in step 7.

## Format limits

Straight walls follow the plan's two directions, and `paths` carries diagonal and curved ones. `turning` stairs take flights at any angle. Slab rectangles and the simple stairs are square to the plan. Use the existing [format](format.md) for polygon slabs, atrium openings and guards, turning stairs, fixtures and raked seating. If the requested geometry exceeds the format, identify the gap before extending the shared plan and renderer.
