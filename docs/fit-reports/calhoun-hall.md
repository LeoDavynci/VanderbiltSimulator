# Calhoun Hall fit report, round 6 (validator, judged cold)

Previous scores: R1 78, R2 83, R3 87, R4 86.5, R5 87.7. User focus: the east gable arch "is the main feature of Calhoun".

## Scale and freshness
`.claude/skills/building-fit/rubric.md`, 100 points: plan 20, heights 15, roofs 10, facade 15, site parts 25, colors 10, no regressions 5.
MATCH = full points, CLOSE = half or more, OFF = under half. Lidar wins on height. `tools/fit/score.ts` does not exist, so the score is
rubric-only. Arch scores are out of 10 each; the arch share sits inside facade and site parts.

**Total: 88.5 / 100** (denominator 100, nothing excluded). Pass bar 90 not met. Tests and build pass.

Freshness: `shared/fitCalhoun.ts` last written 05:33:29. All 15 `fit-calhoun-*-clean.png` are dated 05:38:13 to 05:40:03, after the code, so fresh
(uncommitted diff: fitCalhoun.ts, config.ts, building-specs.json). Measured on the gable-arch-clean crop (x 540..760, y 300..560, 4x) against
zoom-east-gable-arch.jpg; also ge-e, ge-se, se, portico, ne clean renders. Earth views are from about 19 m up, so ratios carry about +/-0.05.

## ARCHES (user focus)

### (a) East gable arch: 9.0 / 10 (R5 8.8)

| Measure | Reference | R6 render | R5 | Verdict |
|---|---|---|---|---|
| Rise / outer width | 0.45 to 0.50 | 0.49 (215 px over 437 px) | 0.52 | MATCH (fixed) |
| Tympanum (intrados crown to window heads) / window height | 0.85 to 0.87 | 0.86 (180 px over 210 px) | 1.0 | MATCH (fixed) |
| Window h / w | 2.5 | 2.47 (210 px over 85 px) | 2.3 | MATCH (fixed) |
| Window w / arch w ; pitch ; row pitch | 0.17 to 0.19 ; 0.29 ; 0.89 | 0.19 ; 0.28 ; 0.86 | same | MATCH |
| Ring thickness / width | 0.09 to 0.10 | 0.09 to 0.10 | same | MATCH |
| Head shape | gentle point | gentle point, a little more pointed than the round head, reads right | | MATCH |
| Ring colour | near white, about (245,240,230) | sampled (207,211,197), cool pale grey | (205,205,195) | CLOSE: the tone change had no visible effect |
| Sill colour | bright white blocks | sampled (182,187,177), mid grey, darker than the ring | light grey | CLOSE/OFF on tone: still not white |
| Outline, recess crescent, jamb strips | brown line, shaded left intrados, dark left jamb | all present and consistent | same | MATCH |
| Pane look | single dark pane | two-light sash with mullion | same | CLOSE |

Form is now essentially right (rise, tympanum and window proportions all inside the +/-0.05 measurement error). The one real gap left is tone:
raising `calhounRing` to 1.3 and `calhounSill` to 1.25 changed nothing on screen (ring about 207, sill about 183, same as round 5), so the values
above 1 are being clamped or the lighting multiplies them down (the east face is in partial shade at the grazing sun angle). Sills are darker than the ring,
so the sill is lit differently (a downward-facing or shaded facet) or the sill tone is not being used.

Numeric fixes for (a):
1. Tone: find why the vertex tone is not reaching the screen. Either the facade shader clamps colour to 1 (then lift the ring through an emissive or unlit
   term of about +0.18, or add a flat white face with no lighting), or the ring and sill take a different tone path. Target rendered ring (240,238,228) and sills (235,235,228).
2. Mullion: thin the sash centre bar to 0.03 m for the Calhoun sashes only (a per-spec override), or leave as is.
3. Optional: shade crescent 0.4 to 0.3 (it is a touch wide at the foot).

### (b) Other gable arches: 8.0 / 10 (R5 7.8)
- The taller sashes keep the same relations on the wing south and north faces and the main gables: window heads still meet the ring spring, tympanum and slit still read as in the photo (se-clean, ge-se, ne-clean).
- Rings are still cream-grey and are not as white as the photo rings; pavilion rings are still about 0.5 rise/width against 0.58 to 0.6 in the photos; no recess crescent on the south and north wing gables. Sills are thin on the small gables.
- Fixes: tone as (a) 1; pavilion ring point 0.32 and drop 0.12; add `shade` 0.3 on the south and north wing gables.

### (c) SE portico arches: 8.3 / 10 (R5 8.2)
- Stone is a touch whiter (0.94,0.91,0.85) and now closer to the pale photo stone, though it still reads warm-beige against the white, stained original. Topology and proportions unchanged and matching: round south and east arches, corner pier, two doorways, plinth, shaded soffits.
- Interior and mural wall cannot be judged.
- Fixes: east arch crown 5.8 to 5.6 m; stone toward (0.96,0.93,0.88) with slight staining noise.

## Regression check for the taller sashes (SASH_H 2.0 to 2.15)
Checked se-clean, portico-clean, ne-clean, ge-e, ge-se, e/s views: the three rows on the wing east, south and north faces still fit between the stone top and the eave
(top-row heads reach the ring spring on every wing gable, sills still sit on their blocks, no overlap with the stone sill course or the parapet), the doors,
portico arches and main-block windows are unchanged. No clipped or overlapping windows found. NO REGRESSIONS.

## Rubric table

| Item | R1 | R2 | R3 | R4 | R5 | R6 | Delta | Result | Notes and numeric fix |
|---|---|---|---|---|---|---|---|---|---|
| Plan and silhouette (20) | 17 | 18 | 18 | 18 | 18 | 18 | 0 | MATCH | Outlines still match the bird and oblique views. Wing end length unproven. |
| Heights within 10 percent (15) | 12 | 13 | 13 | 13 | 13 | 13 | 0 | CLOSE | Hold. Wing north end hip vs parapet unconfirmed; only if confirmed, north end eave 19.3 to 21.0 m. |
| Roof shapes and colors (10) | 8 | 7 | 8 | 8 | 8 | 8 | 0 | CLOSE | Flat grey-blue; photo is a white-grey speckle with ridges. Fix: noise about 10 percent plus 0.1 m ridge lines. |
| Facade (15) | 10 | 11 | 12 | 12 | 12.5 | 13.3 | +0.8 | CLOSE | Rise, tympanum and window h/w now match; ring/sill grey and the mullion hold it below 15. |
| Site parts (25) | 19 | 21 | 22 | 21.5 | 22.2 | 22.9 | +0.7 | CLOSE | East gable arch share 2.5 to 2.8, portico arches 2.4 and 2.4; other parts as R5. |
| Colors and materials (10) | 7 | 8 | 9 | 9 | 9 | 9.3 | +0.3 | CLOSE | Portico stone whiter; ring and sill tone still about 0.15 too dark and grey. |
| No regressions (5) | 5 | 5 | 5 | 5 | 5 | 5 | 0 | MATCH | Taller sashes cause no clipping. |
| **Total** | 78 | 83 | 87 | 86.5 | 87.7 | **88.5** | +0.8 | | |

Overall verdict: **CLOSE** (88.5). The east arch form is now a MATCH; tone is the main thing left.

## Ranked remaining fixes (about +1.5 to reach 90)
1. Make ring and sill tones actually reach near white (diagnose the clamp or lighting; add an emissive or flat-white path), all gables: +0.9 (facade, colors, site parts).
2. Roof speckle noise about 10 percent plus 0.1 m ridge lines: +0.8.
3. Pavilion arches point 0.32, add crescent to south and north wing gables: +0.4.
4. Portico stone whiter and staining, east crown 5.6 m: +0.3.
5. Sash mullion thinned for Calhoun only: +0.2.
6. Wing north end hip, west row count: only with new imagery, +1.0 at risk.

## Could not judge, and what would unblock it
| Item | Why | Imagery that unblocks |
|---|---|---|
| Arch rise precision | Earth views from about 19 m up (+/-0.05) | Eye-level or telephoto photo of the east gable |
| Count of lights under pavilion arches | Blurry mesh texture | Close phone photos of south and north gables |
| Portico interior and mural wall | Trees block every angle | Phone photos from inside the portico |
| Wing north end hip vs parapet | Tree-heavy frames | Leaf-off Earth frame or NE courtyard photo |
| West row count (4 vs 5) | Blurry west frames | Eye-level photo from the west lawn |
| True ring whiteness | Earth imagery is exposure-adjusted | Phone photo in flat light |
| Roof ridges and texture | Smooth in render | Top-down Earth at tilt 0 with a ridge trace |
| Wing end length | OSM and lidar only | Top-down Earth with scale bar, or survey plan |

## Checks
- `npm test`: PASS, 106 files, 666 of 666 tests.
- `npm run build`: PASS (existing large-chunk warning only).
- Opt-in safety: unchanged from round 5 and still PASS. The round 6 diff touches only `shared/fitCalhoun.ts` (Calhoun arch and sash numbers), the Calhoun
  tones in `src/core/config.ts` (`calhounStone` is used only by Calhoun) and the Calhoun entry of `public/world/building-specs.json`.
- Score is rubric-only: `tools/fit/score.ts` is absent.

## Passage (2026-12-12, builder, after round 6)

User report: the ground-floor arch "goes straight through and doesnt turn a right angle", marked by a straight path that joins
the other paths. The round 6 model turned 90 degrees from the south arch to the east arch, where the user sees only "a small wall
and some chairs".

### Axis and evidence
- Straight north-south breezeway on grid line w 143.8 (the south arch centre line), through the whole east wing from its south
  face (u -104.8) to its north face (u -81.2): 23.6 m.
- `data/reference/calhoun-hall/passage/ge-top-south-d60.png` (top-down, about 25 px/m) shows a walk 3.4 to 4.6 m wide, with two
  light edge lines, running straight south from the south arch. `ge-south-arch-h5-t40.png` shows a lit floor inside the arch and
  the walk leading out. The OSM network already has a footway leaving the north sidewalk northward on the same line (visible in
  `fit-calhoun-bird-top-clean.png`). The user's description and the admissions caption "breezeway behind Calhoun Hall" agree.
- The north mouth is in shadow and under canopy in every north frame (`ge-north-*`), so the north arch copies the south arch.
  The captures are listed in `data/reference/calhoun-hall/passage/README.md`.

### Changes (all in `shared/fitCalhoun.ts` unless noted)
- Hollow: the limestone ground storey of the wing is now a west block (w 135.4 to 140.95) and an east block north of the porch
  (w 146.65 to 149.4, u -90.2 to -81.2). The passage is 5.7 m wide (w 140.95 to 146.65), 5 cm outside the arch jambs.
- North arch: a new ArchHood on the north face with the same opening as the south arch (shared `PASS_ARCH`: 5.6 m wide, spring
  3.4 m, crown 6.1 m, 2 orders, 1.0 m deep soffit), hood foot at 0.2 m for the lower grade there. The three ground-floor north
  windows that fell inside it are gone.
- Ceiling: a 0.3 m slab at 7.2 to 7.5 m (`calhounSoffit` tone), 0.85 m in from each face so it meets the arch soffits without
  z-fighting; it covers the passage and the porch.
- Floor: flagstone for the full 23.6 m plus the porch up to the east arch, ground following. The grade falls from 1.08 m (south
  mouth) to 0.42 m (north mouth) over the building base, about 2.8 percent, so there are no steps.
- Walks: two 3.4 m walks on w 143.8, from the south mouth to the south sidewalk centre line (u -117.4, 12.6 m) and from the north
  mouth to the north sidewalk centre line (u -64.8, 16.4 m). They start 0.5 m inside the mouths under the floor and end on the
  OSM sidewalks, so there is no gap. They take the campus sidewalk colour through a new opt-in field, `walks[].tone: "sidewalk"`
  (`shared/buildingSpecs.ts`, `src/world/buildingMassing.ts`); walks without it keep the paving tone, so other buildings are
  unchanged.
- Kept: the round gable arches, colours, the windows over the passage, the east arch as a side opening and the mural (now on the
  passage's west wall at w 140.95).
- East arch: a 0.85 m capped stone low wall across the opening (u -96.05 to -90.55, 0.45 m thick) and two cafe tables with
  chairs in the porch east of the walk line (u -94.7 and -91.9, w 146.2).

### Where the chairs came from
The game had no chairs or benches near the portico: crowd lawn chairs appear only on lawn polygons after 4 pm (none covers the
portico) and benches sit 2.3 m off OSM sidewalks (the nearest about 12 m away). So "a small wall and some chairs" describes the
real building at the east opening, where the old model turned. They are now modelled there and the walk line stays clear. To drop
them, delete `chairs` (patioTables) and the `LOW_WALL` detail.

### NPCs
There is no sanctioned manual path list (paths come only from OSM through `tools/build/paths.ts`; `CONFIG.replacedPaths` only
removes ways). NPCs keep to OSM sidewalks and do not route through the passage. Nothing in it blocks them: the passage holds no
massing volume, so `blocked()` lets a wandering NPC through.

### Walk-through probe
Playwright on port 5204 with the real `window.walker`: placed on the walk 2.5 m south of the south arch (u -107.3, w 143.8),
facing +u, W and Shift held. PASSED: u -105.3, -97.1, -88.8, -81.4 and out to -76.5 (4.7 m past the north face) in about 10 s,
w held at 143.84 to 143.88 (nothing deflected it) and the body followed the floor down the grade with no stop. A first run at
walking pace from 10 m out moved only 9.5 m in 30 s on software WebGL and timed out short of the arch (slow frames, not a block).

### Renders (port 5204)
`tests/e2e/out/fit-calhoun-passage-s.png`, `-passage-n`, `-passage-in` and `-passage-top`, each also as `-clean`, plus the full
`fit-calhoun-*-clean` set re-rendered for regressions (none seen in n, ne, e, se, s, bird-top, bird-oblique, east-arch, portico
and ge-se). Both end views show daylight through the far arch.

### Open doubts
- The north mouth is unseen in any imagery: the north arch and the north walk are inferred.
- Walk width (3.4 m) is a mid estimate from the top-down frame; the ceiling height (7.2 m) and the low wall height are estimates.
- The chairs reading differs from the brief's "remove what blocks the passage": the only thing on the line was the solid stone
  storey north of the porch (now open); the game had no wall or chairs there, so the user's description is modelled at the east
  arch instead. Easy to revert.
- The ashlar facade texture shows a course seam on the long passage walls (tile edge).

## December 28, 2026 facade revision

Calhoun Hall (way/261715433). Extended the dressed sills, grouped sash and stone courses to the returns and long walls. The north double doors sit forward of the stone base. Eight matched daylight views cover the four faces and corners. The north, northeast and northwest views were rechecked after correcting the stone overlap. All 183 window groups and three doors passed the terrain-aware opening check.

Near geometry went from 25,988 triangles in six meshes to 30,904 in five. Far geometry went from 10,367 triangles in five meshes to 15,069 in four. The pane grid uses the existing texture. Laptop frame rate is unmeasured. The earlier score is historical. The game comparisons do not establish a new reference score.

## Still open

1. Confirm the inferred north mouth, landing and door surround with a clear ground-level view.
2. Confirm the passage dimensions and the window spacing behind obstructions. The long passage walls still show a texture seam.
