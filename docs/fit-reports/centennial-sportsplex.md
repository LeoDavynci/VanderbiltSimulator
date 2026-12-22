# Building Fit Report: Centennial Sportsplex

- Building: Centennial Sportsplex (`way/544658961`, slug `centennial-sportsplex`)
- Spec file: `shared/fitCentennialSportsplex.ts` (`grid: 76.9`, `+u` ENE along complex, `+w` SSE toward West End Ave, `-w` NNW toward tennis courts and Centennial Park)
- Contact sheets reviewed: `tests/e2e/out/sheet-centennial-sportsplex-1.png`, `tests/e2e/out/sheet-centennial-sportsplex-2.png`, `tests/e2e/out/sheet-centennial-sportsplex-3.png`
- Full-size images opened to confirm details: `tests/e2e/out/fit-centennial-sportsplex-{ne,se,sw,nw,top,photo1,photo2}-clean.png`, `data/reference/centennial-sportsplex/{ge-ne,ge-se,ge-top,sv-n}.png`
- Note: **This score is rubric-only** (scored once against `.claude/skills/building-fit/rubric.md`, pass bar 90).

## Total Score

**49 / 100** (denominator: 100; no rubric category was unjudgeable, though individual sub-angles noted below were degraded or obstructed).

| Item | Score | Max | Rating |
|---|---:|---:|---|
| Plan and silhouette from above | 16 | 20 | CLOSE |
| Heights within 10 percent | 12 | 15 | CLOSE |
| Roof shapes and colors | 4 | 10 | OFF |
| Facade | 4 | 15 | OFF |
| Site parts | 6 | 25 | OFF |
| Colors and materials | 4 | 10 | OFF |
| No visible defects | 3 | 5 | CLOSE |
| **Total** | **49** | **100** | **FAIL (< 90)** |

## Diagnosis: Why the Central Pyramidal Skylight Roof Looks Flat

The pyramid **is** generated in 3D by `addHipRoof` from `shared/fitCentennialSportsplex.ts` line 45:

```ts
{ u: [-501.5, -486.8], w: [-331.0, -310.0], y0: 6.9, eave: 7.1, ridge: 5.4, roof: "hip", facade: "sportsplex_brick", roofColor: "sportsplexSage" }
```

This builds a hip roof peaking at `y = 12.5 m` (visible as a triangular sage peak silhouetted against the sky above the red brick wall in `fit-centennial-sportsplex-photo1-clean.png` and `fit-centennial-sportsplex-photo2-clean.png`).

It reads as completely flat in the elevated renders (`se`, `nw`, `ne`, `top`) for four reasons:

1. **Zero directional shading contrast on the four slopes**: In `src/world/buildings.ts`, `roofMat.specularColor` is `(0, 0, 0)`. Pixel inspection shows the entire visible pyramid area renders at a virtually uniform flat RGB of `(175, 186, 182)` in `se-clean.png` and `(173, 188, 188)` in `nw-clean.png` (matching `sportsplexSage = [0.68, 0.73, 0.71]` almost verbatim), with no visible crease or brightness step between adjacent slopes.
2. **No hip seams or skylight glazing**: Neither `seamedHip: true` nor `glazedHip: true` is set, and there is no skylight cap or mullion grid to break up the flat triangles.
3. **Elongated footprint instead of a square pyramid**: At `14.7 m x 21.0 m`, the volume generates a ridge of length `3.15 m` along `w` rather than a crisp near-square pyramid (~`12.5 m x 13.0 m`) as seen in `ge-top.png`.
4. **Angle occlusion and haze**: It is hidden behind the taller 18.1 m west hall in `sw-clean.png`, heavily occluded in `ne-clean.png`, and washed out into flat uniform gray in `top-clean.png`.

## Per-Item Scoring

### 1. Plan and silhouette from above: 16 / 20 (CLOSE)

- **Matches**: The three barrel-vault halls (West `u: [-586.5, -506.9], w: [-341.0, -296.6]`, SE `u: [-481.4, -408.7], w: [-342.2, -303.0]`, NE `u: [-475.1, -408.5], w: [-394.4, -359.4]`), central brick atrium (`u: [-506.9, -481.4], w: [-342.2, -295.4]`), long north brick spine (`u: [-587.9, -408.0], w: [-359.4, -341.0]`), and east brick annex (`u: [-408.5, -384.9], w: [-394.4, -359.9]`) match `ge-top.png`, `ge-ne.png`, and `ge-se.png` closely.
- **Off**:
  - Central skylight base (`14.7 m x 21.0 m`) is elongated along `w`; in `ge-top.png` it is a near-square ~`12.7 m x 13.5 m` pyramid with clear flat brick roof borders on both north and south sides.
  - West hall south projecting bays (`u: [-561.8, -553.1]` and `[-528.9, -520.5]`, ~8.5 m wide x 4.2 m deep) are too wide and bulky compared to the narrower open stair landings/balconies in `ge-se.png` and `ge-sw.png`.
  - SE hall south bays (`w: [-306.5, -302.2]` and `[-306.7, -302.5]`) sit mostly inside the SE hall wall (`w1 = -303.0`), projecting only `0.5-0.8 m` as slivers.
  - East annex mechanical penthouse (`w: [-372.0, -360.5]`) sits nearly flush against the south edge; in `ge-ne.png` and `ge-se.png` it is inset north from the south parapet with a visible strip of terracotta roof south of it.
  - North entrance lacks the slight portal recess/projection framing seen in `ge-nw.png` and `sv-n.png`.
- **Numeric fix**: Reshape central pyramid to `u: [-500.5, -487.8], w: [-327.0, -313.5]`; narrow West hall south bays to ~`6.0 m` wide (`[-560.5, -554.5]`, `[-527.5, -521.5]`); shift east penthouse to `u: [-408.0, -395.5], w: [-377.0, -364.0]`; either extend SE hall south exit bays out past `w = -303.0` (`w: [-303.0, -299.5]`) after south-side verification or remove the buried slivers.

### 2. Heights within 10 percent: 12 / 15 (CLOSE)

- **Matches (vs USGS LiDAR and photos)**:
  - West barrel hall: eave `13.1 m` + rise `5.0 m` (`18.1 m` peak). Matches LiDAR (`13.1 + 5.0 m`).
  - North brick spine & atrium: `7.0 m` (coping to `7.35 m`). Matches LiDAR (`6.8-7.2 m`).
  - Upper slate-blue blocks on spine: `11.4 m` / `11.2 m`. Matches LiDAR (`11.2-11.4 m`).
  - SE hall (`11.5 + 4.3 m`), NE hall (`11.5 + 4.2 m`), east annex (`7.1 m`), and atrium pyramid apex (`12.5 m`, just below West hall eave) match relative proportions in `ge-ne.png`, `ge-se.png`, and `ge-nw.png`.
- **Off**:
  - West hall south projecting bays (`11.2 m` and `10.8 m`) are ~25-40% too tall; in `ge-se.png` and `ge-sw.png` the tops of those exterior stair/balcony bays sit well below the `13.1 m` eave (roughly `7.5-8.5 m`).
  - North entrance glazing height (`4.4 m` in `sv-n.png`) is ~15-20% low; the storefront glass/transom and dark canopy band reach ~`5.5 m`.
  - East annex mechanical penthouse (`10.8 m`) is ~`0.7 m` low; in `ge-ne.png` and `ge-se.png` its roof sits close to the NE hall eave (`~11.5 m`).
- **Numeric fix**: Lower West hall south bays from `11.2 m` / `10.8 m` to `7.8 m` / `7.5 m`; raise north entrance storefront glazing/canopy zone from `4.4 m` to `5.5 m`; raise east annex penthouse from `10.8 m` to `11.5 m`.

### 3. Roof shapes and colors: 4 / 10 (OFF)

- **Matches**: Three barrel-vault shapes read cleanly in oblique and ground views; terracotta membrane color on the flat brick spine, atrium, and east annex matches `ge-ne.png`, `ge-se.png`, and `ge-top.png`.
- **Off**:
  - All four upper spine blocks (`u: -561..-551, -528..-518, -458..-448, -432..-421`) mistakenly use `roofColor: "terracotta"` instead of pale gray/white metal (`ge-nw.png`, `ge-ne.png`, `ge-top.png`).
  - Central skylight roof reads completely flat in `se`, `nw`, `ne` (see diagnosis above), uses wrong cool-sage color instead of warm weathered tan/bronze + translucent skylight cap, and has no standing seams.
  - Barrel-vault roofs (`sportsplexRoof [0.74, 0.76, 0.75]`) read as medium-cool gray rather than bright sunlit off-white metal.
  - Only 3 small HVAC boxes are modeled on the north spine; `ge-ne.png` and `ge-top.png` show denser rooftop units and an open chiller/mechanical enclosure between the SE and NE halls (`u ≈ -475..-465, w ≈ -358..-344`).
  - `barrelHall` uses `7` strips, leaving subtle faceting near the arch crown at eye level (`photo1-clean.png`).
- **Numeric fix**: Set `roofColor: "sportsplexRoof"` on all four upper spine blocks; add `seamedHip: true` and switch central pyramid roof tone from `sportsplexSage` to a warm bronze/tan tone (~`[0.64, 0.57, 0.49]`) with a small `2.5 x 2.5 m` skylight cap slab on top; bump `barrelHall` `strips` from `7` to `11`; add 5-6 more rooftop HVAC boxes (`h: 1.4-2.2 m`) along the north spine and east annex.

### 4. Facade: 4 / 15 (OFF)

Scored per facade zone as required:

- **Barrel hall metal walls (`sportsplex_metal`) - OFF**: Photos (`sv-n.png`, `ge-sw.png`, `ge-se.png`) show pale blue-sage **vertically ribbed** corrugated metal with exit doors, vents, and occasional high louver bands. The render shows flat, very dark charcoal-slate walls with faint horizontal lines and zero doors or vents.
- **North brick spine (`w = -359.4`, `sv-n.png`) - OFF**: Brick color is good, but the entrance (`u: [-502.5, -486.0]`) is a single flat matte seafoam-green slab (`adeliciaGlass`) with no dark aluminum mullions, no double doors, no canopy/columns, no flanking punched windows (visible right of entry in `sv-n.png`), and no upper roofline louver band. No entrance lettering/signage is present (kept conservative since `sv-n.png` is distant and tree-screened).
- **Upper slate-blue blocks (`y0: 6.9, eave: 11.2-11.4`, `sv-n.png`, `ge-nw.png`) - OFF**: Real blocks display prominent light silver-blue **horizontal louver slats**; renders show blank dark boxes with wrong terracotta tops.
- **East brick annex (`u: [-408.5, -384.9]`, `ge-ne.png`, `ge-se.png`) - OFF**: Only a single flat green glass slab on the north wall; missing mullions, east service/loading doors, and penthouse louver grilles.
- **South atrium & projecting bays (`ge-se.png`, `ge-sw.png`) - OFF**: Real south atrium wall has framed dark glazed bays and entry door trim; West hall south bays have brick piers with open stair railings and upper hoods. Renders show completely blank brick and blank slate boxes.
- **Base course and trim bands - OFF**: No concrete plinth/base course along the barrel halls or brick walls (only the `0.45 m` spine coping rim).
- **Numeric fix**: Replace the flat north entrance slab with a recessed multi-bay dark bronze storefront (`u: [-502.5, -486.0], h: 5.5`, mullions every `2.0 m`, double doors, canopy projecting `2.0 m` at `y: 4.5-5.5`), add 3-4 flanking windows (`w = -359.4, u: [-483.0, -471.0], y0: 1.4, h: 2.0`), add horizontal louver slats/bands on the 4 upper spine blocks and east penthouse, add glazed bays along `w = -295.4` (south atrium), add vertical rib lines + exit doors (`1.8 x 2.2 m`) on the barrel halls, and add a `0.5 m` concrete base course.

### 5. Site parts: 6 / 25 (OFF)

Split evenly across 10 clearly photographed site-part groups around the Sportsplex building (`2.5 pts` each):

| Site part (photo source) | Score | Notes |
|---|---:|---|
| 1. North entrance concrete walkway (`sv-n.png`) | 2.1 / 2.5 | Present at `[-498.5..-489.5] x [-384.0..-359.2]`; right width and alignment |
| 2. North entrance concrete plaza apron (`sv-n.png`, `ge-nw.png`) | 1.9 / 2.5 | Present at `[-515..-476] x [-364..-359]`; stops slightly short on east |
| 3. Wooden gabled picnic pavilion/shelter (`sv-n.png` right) | 0.0 / 2.5 | Missing completely from `photo1-clean.png` |
| 4. Picnic tables (4+), park benches (3+) & central circular planter bed (`sv-n.png`) | 0.4 / 2.5 | Only 1 generic brown bench present; 0 picnic tables, 0 planter bed |
| 5. Bike rack, flagpole(s), bollards & trash receptacle (`sv-n.png`) | 0.0 / 2.5 | All missing |
| 6. Low entry curb / planter edging & threshold steps (`sv-n.png`) | 0.0 / 2.5 | Missing |
| 7. East annex exterior steel stair, service ramp, east loading pad & fenced yard (`ge-ne.png`, `ge-se.png`) | 0.0 / 2.5 | All missing |
| 8. South atrium entrance patio apron & door curb (`ge-se.png`, `ge-top.png`) | 0.6 / 2.5 | Generic beige path passes by; no paved atrium patio apron or curb |
| 9. West hall south exterior stair flights, railings & landing pads (`ge-se.png`, `ge-sw.png`) | 0.0 / 2.5 | Rendered as solid flush boxes with no stair flights, rails, or pads |
| 10. Perimeter concrete curbs & building aprons (`ge-ne.png`, `ge-nw.png`, `ge-se.png`) | 1.0 / 2.5 | Generic OSM asphalt/paths exist nearby, but building-edge concrete curbs/aprons are missing |

- **Numeric fix**: Add timber gable shelter (`u: [-481.5, -478.0], w: [-372.0, -368.0], eave: 2.1, ridge: 1.0`), 4 picnic tables + 3 benches + circular planter (`u: -494.0, w: -363.0, r: 1.4`), bike rack + flagpoles + bollards + receptacle along `w = -360.5..-359.5`, east annex steel stair (`u: [-406.0, -391.0], w: [-359.9, -357.5]`) and loading pad (`u: [-384.9, -377.0], w: [-374.0, -362.0]`), south atrium patio (`u: [-504.0, -484.0], w: [-295.4, -287.0]`), and exterior stair flights/rails on the two West hall south bays.

### 6. Colors and materials: 4 / 10 (OFF)

- **Matches**: `sportsplex_brick` (`[0.58, 0.26, 0.20]`) and flat `terracotta` roofs match the warm red-brown brick and rusty ochre membrane in `sv-n.png`, `ge-ne.png`, and `ge-se.png`.
- **Off**:
  - `sportsplex_metal` (`[0.38, 0.44, 0.50]`) is much too dark; real corrugated walls in `sv-n.png` and `ge-sw.png` are pale muted blue-sage/glacial blue-gray.
  - `sportsplexRoof` (`[0.74, 0.76, 0.75]`) renders too dark/gray compared to the bright off-white standing-seam roofs in `ge-*.png`.
  - `sportsplexSage` (`[0.68, 0.73, 0.71]`) on the central pyramid is the wrong hue (cool sage green instead of warm tan/bronze metal + pale skylight).
  - Upper spine blocks have `terracotta` roofs instead of pale gray/white metal.
  - `adeliciaGlass` (`[0.36, 0.50, 0.51]`) renders as a flat matte seafoam-green board instead of dark reflective bronze-black storefront glass (`sv-n.png`).
- **Numeric fix**: Update `src/core/config.ts`: `sportsplex_metal` to `base: [0.58, 0.66, 0.68], line: [0.46, 0.54, 0.56]`; `sportsplexRoof` to `[0.88, 0.89, 0.87, 1]`; `sportsplexSage` (or new pyramid roof tone) to warm tan/bronze `[0.64, 0.57, 0.49, 1]`; replace Sportsplex `adeliciaGlass` slabs with dark bronze-black reflective glass (~`[0.14, 0.17, 0.20, 1]`).

### 7. No visible defects: 3 / 5 (CLOSE)

- **Good**: All main volumes are grounded cleanly; no floating structures or missing major wings.
- **Defects observed**:
  - Tiny dark stipple dots/seam flecks aligned across all three `barrelHall` roofs (`se`, `sw`, `nw`, `ne`), likely from the overlapping `y0: eave - 0.15` strip geometry/seam edges.
  - Thin dark horizontal z-fight line near the top edge of the north brick spine (`photo1-clean.png`), where coping slabs (`y0: 6.9, h: 0.45, w: [-359.6, -358.8]`) overlap the brick wall edge (`eave: 7.0, w: -359.4`).
  - Nearly submerged `0.5-0.8 m` south bay slivers on the SE hall (`se-clean.png`).
  - Central pyramid visually flattens in elevated views due to zero shading/seam contrast.
- **Numeric fix**: Seat coping slabs cleanly at `y0: 7.0, h: 0.35, w: [-359.4, -358.8]` (no overlap with `y = 6.9..7.0` vertical face), tighten `barrelHall` strip base/overlap to eliminate seam flecks, and expose or remove the SE hall buried slivers.

## Fixes Ranked by Points Recovered

Total gap to 100 is 51 points (Plan 4, Heights 3, Roof shapes 6, Facade 11, Site parts 19, Colors 6, Defects 2):

1. **+11 pts (Facade)**: Replace flat glass slabs with framed dark bronze storefront glazing (`u: [-502.5, -486.0], h: 5.5` with `2.0 m` mullions, double doors, `2.0 m` canopy), add flanking north wall windows (`u: [-483.0, -471.0], y0: 1.4, h: 2.0`), add south atrium glazed bays (`w = -295.4`), add horizontal louver slats on upper spine blocks and east penthouse, add vertical standing-seam ribbing and exit doors on barrel halls, and add a `0.5 m` concrete base course.
2. **+10 pts (Site parts)**: Add north entrance timber picnic pavilion (`u: [-481.5, -478.0], w: [-372.0, -368.0], eave: 2.1, ridge: 1.0`), 4 picnic tables, 3 benches, circular entry planter (`u: -494.0, w: -363.0, r: 1.4`), bike rack, flagpoles, bollards, trash receptacle, low entry curb/threshold step, and perimeter building-edge curbs/aprons.
3. **+9 pts (Site parts)**: Add east annex steel exterior stair (`u: [-406.0, -391.0], w: [-359.9, -357.5]`), east loading pad (`u: [-384.9, -377.0], w: [-374.0, -362.0]`), south atrium patio (`u: [-504.0, -484.0], w: [-295.4, -287.0]`), and convert the West hall south bays into open stair balconies with stair flights and railings down to grade.
4. **+8 pts (Roof shapes & colors +6, Colors & materials +2)**: Add `seamedHip: true`, warm tan/bronze roof color, and `2.5 x 2.5 m` skylight cap to the central pyramid; change all 4 upper spine block roofs (`u: -561..-551, -528..-518, -458..-448, -432..-421`) from `"terracotta"` to `"sportsplexRoof"`; lighten `sportsplexRoof` to `[0.88, 0.89, 0.87, 1]`; add 5-6 rooftop HVAC units and the chiller bay between SE and NE halls.
5. **+7 pts (Plan +4, Heights +3)**: Reshape central pyramid to near-square `u: [-500.5, -487.8], w: [-327.0, -313.5], y0: 7.0, eave: 7.2, ridge: 5.3`; lower West hall south bays from `11.2 / 10.8 m` to `7.8 / 7.5 m` and narrow to ~`6.0 m`; inset east penthouse north to `w: [-377.0, -364.0]` and raise from `10.8 m` to `11.5 m`; raise north entry glazing from `4.4 m` to `5.5 m`; expose or remove the `0.5-0.8 m` buried SE hall south bays.
6. **+4 pts (Colors & materials)**: Lighten `sportsplex_metal` from `[0.38, 0.44, 0.50]` to `[0.58, 0.66, 0.68]` (`line: [0.46, 0.54, 0.56]`) and replace flat seafoam `adeliciaGlass` on Sportsplex with dark bronze-black glass (`[0.14, 0.17, 0.20, 1]`).
7. **+2 pts (No visible defects)**: Eliminate `barrelHall` strip seam stipple flecks (increase `strips` from `7` to `11` and clean strip overlaps) and move north/south coping slabs to `y0: 7.0, h: 0.35` to remove the dark horizontal z-fight line.

## Unusable or Degraded Reference Angles and Needed Captures

1. **`fit-centennial-sportsplex-top-clean.png` (render side)**: Washed out in heavy blue atmospheric haze; all Sportsplex roofs blend into one uniform flat gray with no color separation between barrel halls, brick spine, central pyramid, and east annex. **Needed**: Lower-altitude or haze-free orthographic top capture to verify roof colors and mechanical layout.
2. **South facade (`ge-se.png`, `ge-sw.png`)**: Heavy tree canopy blocks the SE hall south wall and West hall corners, hiding ground-level exit bays and the south atrium courtyard facade. **Needed**: Winter leaf-off Street View / photo from West End Ave or low-altitude Google Earth oblique facing NNW into the atrium.
3. **West hall west gable end (`ge-sw.png`, `ge-nw.png`)**: Viewed only from high oblique distance, partially screened by trees on the NW corner. **Needed**: Street View from 25th Ave N looking ENE straight at the west gable end to verify doors, vents, signage, and plinth.
4. **East annex & service yard (`ge-ne.png`, `ge-se.png`)**: High oblique Google Earth only; fine dimensions of the exterior steel stair, white service enclosure, and north annex glazing are uncertain. **Needed**: Ground-level photo or close eye-level Earth view from the east parking lot looking WSW.
5. **North entrance close-up (`sv-n.png`)**: Bare winter trees obscure parts of the storefront glass, canopy columns, bike rack, and flagpole bases, and distance makes any lettering unreadable. **Needed**: Closer photo standing on the entrance walkway ~`10-12 m` north of the doors.
6. **Unpaired render `fit-centennial-sportsplex-photo2-clean.png`**: Rendered looking north at the south atrium wall and pyramid peak, with no matching reference photo in `data/reference/centennial-sportsplex/pairs.json`. **Needed**: Add a matching south-side reference photo if that angle is meant to be scored directly.

## Round 2 update (2026-12-22, not re-scored)
Reshaped the central pyramidal skylight roof to near-square (`u: [-500.5, -487.8], w: [-327.0, -313.5]`), enabled `seamedHip: true` with a warm bronze-tan `sportsplexSkylight` roof tone, and added a 2.5 x 2.5 m glazed apex cap. Switched all 4 upper slate-blue spine block roofs to `sportsplexRoof`, lightened `sportsplexRoof` toward crisp off-white standing-seam metal, brightened `sportsplex_metal` toward slate-blue with corrugated vertical ribbing, and widened barrel strip overlaps slightly (`+/-0.04 m`) to reduce seam flecks. Raised the north entrance glazing to 5.5 m with dark bronze mullions, steel canopy, flanking windows, and a continuous 0.5 m concrete base course. Added south atrium glazed bays, louver bands on upper blocks/penthouse, east exterior steel stair landing and loading pad, north entrance timber picnic pavilion, circular entry planter, benches, picnic tables, bollards, south atrium patio, lowered West hall south stair balconies (7.8 / 7.5 m) with railings, inset east penthouse (11.5 m), and rooftop HVAC/chiller units.

## Still open
- Sloped open stair flights beneath the West hall south balconies and east annex landing, bike rack, flagpoles, and trash receptacle.
- Barrel vault roof rib shading and top-down atmospheric haze contrast in aerial renders.
- Score remains 49/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
