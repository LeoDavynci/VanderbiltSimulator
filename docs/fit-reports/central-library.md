# Fit report: Central Library (Jean & Alexander Heard Library, way/544413710)

History: R1 87/100, R2 86/100, R3 89/100, R4 93/100.

Round: 4 (pass)
Validator: independent research agent, no source edits during evaluation, no commit.
Scale statement: rubric-only score out of 100 (`Plan 20`, `Heights 15`, `Roofs 10`, `Facade 15`, `Site 25`, `Colors 10`, `Regressions 5`). `tools/fit/score.ts` does not exist in the repo, so no automated edge or silhouette score was run.
References: 16 private images in `data/reference/central-library/` (3 Wikimedia Commons photos, 5 Google Maps overhead/3D captures, and 8 Google Street View captures including winter leaf-off views on the east, south, and NE faces) plus Vanderbilt Ready Floors SL0 through 9 notes in `data/reference/central-library/plans.md`.

## Score: 93 / 100 (denominator 100)

| Category | Max | R1 | R2 | R3 | R4 | Verdict |
|---|---:|---:|---:|---:|---:|---|
| Plan and silhouette | 20 | 18 | 19 | 18 | 19 | CLOSE |
| Heights within 10% | 15 | 14 | 14 | 14 | 14 | CLOSE |
| Roof shapes and colors | 10 | 8 | 9 | 10 | 9 | CLOSE |
| Facade | 15 | 13 | 13 | 12 | 14 | CLOSE |
| Site parts | 25 | 22 | 18 | 22 | 23 | CLOSE |
| Colors and materials | 10 | 8 | 9 | 9 | 9 | CLOSE |
| Regressions | 5 | 4 | 4 | 4 | 5 | MATCH |
| Total | 100 | 87 | 86 | 89 | 93 | PASS (>= 90) |

Note on round history: Round 1 (87) fixed ground plinths and `blankFacade` inheritance; Round 2 (86) flagged the floating South Plaza plinth and monolithic North Plaza stair/bridge edge; Round 3 (89) flagged culled lower tower windows (`doorOpening` overlap), 3 vs 4 Flowers Wing concrete tiers, and shorter west stepped parapet; Round 4 (93) resolved all blocking facade and site items cleanly.

## What was built

- **1941 Collegiate Gothic West Block (`shared/fitCentralLibrary.ts`):** Built on `grid: 5.6` with `baseH: 0`. East-sloping N/S wings retain `limestone_calhoun` ground storeys (`0..7.8 m`), while West-facing front walls, towers, and projecting N/S banner arms use brick down to lawn/plaza grade with a slim `0.22 m` limestone water-table sill (`7.32 m`). Includes N/S brick wings (`WING_EAVE 17.6`, `SPINE_EAVE 20.7`, `WING_EAST_EAVE 16.6`, lower West arms `16.5 m`) with 3-sided N/S polygonal bays, east oriels, inward-facing courtyard 3-col stacked windows, dark-green vertical library banners with iron brackets (`4` NW, `3` SW), reading room `[2, 3, 2, 3, 2, 3, 2]` window bays with limestone spandrels, pointed Gothic portal (`ArchHood` + `FittedDoor`), 13 dark-trimmed attic clerestory slots under a 3-stepped brick parapet (`19.8..23.9 m`), four `24.4 m` corner towers with Gothic lancets + carved spandrels + lower 2-light windows + carved limestone dark corner doors (`400VE`, `400VD`), and central penthouse/monitors.
- **1969 Brutalist Concrete Flowers Wing (`shared/fitCentralLibrary.ts`):** Recessed Floor 2 dark-glass curtain wall (`DECK_Y 3.7..7.5`) plus projecting enclosed North Entry Vestibule (`u: -237.0..-233.8, w: 266.5..279.2`) seamlessly seating Door `201`, cantilevered 4-tier precast concrete grid (`11` bays East, `9` bays South, `10` bays North with `4 + solid + 3` visible pattern, `7.95..17.6 m`), vertical concrete clerestory fins (`17.6..20.5 m`), `0.5 m` overhanging top fascia + brown gravel roof (`22.0 m`), and centered concrete penthouse (`24.2 m`).
- **Site, SW Patio & Circulation:** Semicircular west brick plaza with continuous limestone-capped brick bench rim, central brick walk framed by manicured green `ivy` hedges and grassy forecourt lawns, NW brick retaining wall and dense NW/SW/SE wrought-iron picket fences, **elevated SW brick Patio** (`u: -280.4..-270.1, w: 215.8..222.8, top 7.97 m`) with limestone coping, 2 tall capped brick piers, 5-step stone stair + low cheek piers, coping-mounted black wrought-iron picket railings, stone-framed SW Patio Door, 4 iron café tables/chairs, and 2 dark charcoal umbrellas; East 21st Ave 13-slit dark earthy exposed-aggregate podium (`libraryAggregate`) + walkable terrace (`DECK_Y 3.7 m`) with railing, 3 north planters, concentric circular terrace feature, solid under-terrace & underpass back walls (`-266.5..-233.8`), north service underpass drive & bridge soffit, terraced North Plaza (`200PA`) grounded through `-237.5` with limestone-coped stepped cheek walls and switchback ramp, South Plaza (`200PB`) dark masonry plinth, brick-curbed ramp, SE stepped brick retaining wall, South Stair (`200SH`), and `8` interactive `FittedDoor` thresholds.
- **Opt-in Palette & Config (`src/core/config.ts`, `src/world/facade.ts`, `shared/buildingSpecs.ts`):** Added `brick_library_plain`, `concrete_library_plain`, `libraryBrick`, `libraryConcrete`, `libraryAggregate`, `libraryDarkGlass`, and `SlabTone` `"ivy"`. Set `needsPhoto: false` on `"Jean & Alexander Heard Library"` after passing `93/100`.

## Walkthrough collision check

All 9 routes across Library Lawn, elevated SW Patio, North Plaza `200PA`, 21st Ave Terrace underpass bridge, and South Plaza `200PB` / `200SH` passed (`stuckAt: -1`, smooth `feetY` climb, `"Interior coming soon"` door prompts):
1. West Library Lawn -> Main Portal `400VB`: PASS (`endFeet: 1.74 m`, `minDist: 1.26 m`)
2. West Library Lawn -> NW Corner Door `400VE`: PASS (`endFeet: 0.74 m`, `minDist: 1.18 m`)
3. West Library Lawn -> SW Corner Door `400VD`: PASS (`endFeet: 0.72 m`, `minDist: 1.21 m`)
4. North Walk -> North Stair -> North Plaza `200PA` -> North Door `201`: PASS (`endFeet: -2.23 m`, `minDist: 1.12 m`)
5. North Walk -> North Ramp -> North Plaza `200PA`: PASS (`endFeet: -2.23 m`, `minDist: 5.84 m`)
6. North Plaza `200PA` -> Underpass Bridge -> 21st Ave Terrace (`200VA`, `203D`) -> South Plaza `200PB` (`210B`): PASS (`endFeet: -2.23 m`, `minDist: 1.12 m`)
7. South Walk -> South Ramp -> South Door `210B`: PASS (`endFeet: -2.23 m`, `minDist: 1.12 m`)
8. South Walk -> South Stair `200SH` -> South Plaza `200PB`: PASS (`endFeet: -2.23 m`, `minDist: 6.82 m`)
9. SW Lawn Walk -> SW Patio 5-Step Stair -> SW Patio Door: PASS (`endFeet: 2.04 m`, `minDist: 1.12 m`)

## Remaining minor items (non-blocking above 90 bar)

1. Lower South Plaza ramp cheek curbs ~0.8 m and pull North Plaza east retaining wall ~3 m west to reveal more grass slope beside the north stair (Site parts, ~+2 pts).
2. Add cantilevered east return bay on the SW brick wing and shift SW west window stack slightly north (Plan/Facade, ~+1-2 pts).
3. Lower NW/SW outer wing eaves ~1.0-1.5 m relative to central cornice, add minor rooftop vents on 1941 roof/Flowers penthouse, and warm SE retaining wall tone slightly toward 1941 brick (Heights/Roofs/Colors, ~+3 pts).

## Checks

- `npx tsc --noEmit`: PASS
- `node --import tsx tools/build/specs.ts`: PASS
- `npm run validate:buildings`: PASS (`1117/1117` valid meshes)
- `npm test`: PASS (`111` test files, `690/690` tests passed).
- `npm run build`: PASS (`tsc` + Vite built in `713ms`).

## Refinement 2026-12-22 (fixes applied, not re-scored)
Source: the same three private phone photos as the Divinity School refinement (not committed), checked against the overhead view.
- Round west plaza (`shared/libraryPlaza.ts`): multi-tone brick, a pebble faced bench wall with a limestone cap, teal, yellow and red bistro furniture. The brick runs up a graded slope to the portal in place of the ramp.
- Pebble walk from the plaza to Benton Chapel with a spur to the north-west door, clipped ivy, and the bronze tree with its bed on the lawn.
- North-west arm: bracket lamps in place of banners, double stone base course, copper downpipes. The brick retaining wall that crossed the walk is gone.

Walk check (real movement and collision): plaza to portal 400VB, and walk to the north-west door 400VE, both PASS.

## Still open
- Bench wall height (0.48 m over the brick) and the bronze tree's height (6 m) are read from one photo each.
- The small bracket lamps are plain boxes: too far away in the photo to model.
- Remaining minor items above.
