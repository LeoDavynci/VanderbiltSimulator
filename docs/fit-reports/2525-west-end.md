# Building Fit Validation Report: 2525 West End (`way/1053160441`)

**Total score: 37 / 100 (FAIL, pass bar is 90+)**
*This score is rubric-only (evaluated strictly against `.claude/skills/building-fit/rubric.md` from the three contact sheets).*

Evaluated from:
- `tests/e2e/out/sheet-2525-west-end-1.png` (`ge-ne.png`, `ge-se.png`)
- `tests/e2e/out/sheet-2525-west-end-2.png` (`ge-sw.png`, `ge-nw.png`)
- `tests/e2e/out/sheet-2525-west-end-3.png` (`ge-top.png`, `sv-w.png`)

No full-size individual images were needed beyond the contact sheets.

## Rubric Summary

| Item | Max | Score | Status | Summary |
|---|---:|---:|---|---|
| Plan and silhouette from above | 20 | 9 | OFF | Main tower rectangle matches; NE wing is ~half width (missing NW half); curved SW restaurant wing (P.F. Chang's) and S/SE skybridge are completely missing. |
| Heights within 10 percent | 15 | 9 | CLOSE | Tower is ~1 to 1.5 floors (~4 to 6 m) short inside the grid/podium stack; NE wing (~7 to 8 m vs ~8 to 9 m) and penthouse height are close; SW curved wing is absent (0 m vs ~8 to 9 m). |
| Roof shapes and colors | 10 | 4 | OFF | Flat shapes on tower and NE wing match, but both roof colors are inverted (tower deck black instead of light beige; NE wing light gray instead of dark charcoal), 2 circular penthouse fan units are missing, and curved SW wing roof is absent. |
| Facade | 15 | 4 | OFF | Every facade zone is missing the signature terracotta vertical+horizontal structural grid across the bays, uses wrong window/spandrel/podium treatments, wrong NE wing walls, and omits signage. |
| Site parts | 25 | 2 | OFF | 7 of 8 site parts are missing (curved patio/umbrellas, slatted canopy, entry terrace/steps, turnaround island, surface parking/curbs, skybridge, planters); only simplified perimeter sidewalks are present. |
| Colors and materials | 10 | 4 | OFF | Tower masonry is too dark/dull and restricted to corner piers; roof colors are inverted; NE wing walls and SE podium base are too light/brown instead of dark charcoal; glass lacks blue-gray reflectivity. |
| No visible defects | 5 | 5 | MATCH | No floating, clipping, flickering, or z-fighting geometry visible on 2525 West End across the rendered views. |
| **Total** | **100** | **37** | **FAIL** | Denominator is 100 (all 7 rubric categories were judgeable from the 5 valid angles). |

## Per-Item Breakdown

### 1. Plan and silhouette from above: 9 / 20 (OFF)
- **Main tower footprint** (`ge-top.png`): Matches location, orientation (parallel to West End Ave), and rectangular proportions (~56 m x 25 m).
- **NE low rectangular wing** (`ge-top.png`, `ge-ne.png`): Present and extends ~18 to 20 m NE toward 25th Ave S, but it only covers ~45 to 50% of the tower's NE width on the SE half (~11 to 12 m wide). Reference shows it spanning nearly the full width of the tower (~22 to 24 m wide), extending nearly flush with the NW corner.
- **SW curved 2-story wing (P.F. Chang's)** (`ge-top.png`, `ge-sw.png`): Completely missing. Render shows bare grass against the flat SW end wall.
- **Elevated pedestrian skybridge** (`ge-sw.png`): Completely missing on the S/SE corner bridging to the adjacent 2545 building.
- **Numeric fix:** Add the curved 2-story SW wing (~20 m wide, ~10 to 12 m projection SW, ~8 to 9 m tall); widen the NE low wing from ~12 m to ~22 to 24 m (aligned toward the NW corner); add the S/SE skybridge (~3 to 4 m wide, ~10 to 12 m long, ~8 to 11 m elevation).

### 2. Heights within 10 percent: 9 / 15 (CLOSE)
- **Tower height / floor count** (`ge-se.png`, `ge-ne.png`, `sv-w.png`): Reference SE face shows 10 full office window rows inside the terracotta grid above a ~1.5 to 2 story dark charcoal podium base (~11 to 12 stories total above West End Ave grade). Render shows 9 ribbon window rows above a 1-story ground base (~10 stories total), leaving the tower visually ~1 to 1.5 stories (~4 to 6 m, ~10 to 14%) short.
- **NE low wing height** (`ge-ne.png`, `ge-se.png`): Close (roughly 2 stories, ~7 to 8 m in render vs ~8 to 9 m in photo).
- **Penthouse height**: Close relative to parapet (~4 to 5 m above roof deck).
- **SW curved wing height**: Missing (0 m vs ~8 to 9 m, 2 stories).
- **Numeric fix:** Raise main tower parapet by ~4 to 6 m (to 10 full grid rows over a ~1.5 to 2 story dark podium base, ~44 to 48 m total above street grade); set NE wing to ~8 to 9 m and new SW curved wing to ~8 to 9 m.

### 3. Roof shapes and colors: 4 / 10 (OFF)
- **Main tower roof** (`ge-top.png`, `ge-sw.png`): Flat roof shape with central rectangular penthouse matches, but deck color is inverted (render is black/dark charcoal with a wide cream inner border; reference is light warm beige/cream across the deck with a narrow terracotta coping).
- **Mechanical penthouse** (`ge-top.png`): Render shows a solid tan box with a flat black top. Reference shows a light-beige penthouse with 2 large circular chiller/cooling fan shrouds side-by-side on the NE half.
- **NE low wing roof** (`ge-ne.png`, `ge-top.png`): Flat shape matches, but color is inverted (render is light gray; reference is dark charcoal/slate membrane with light coping and subtle diagonal drainage ridge).
- **SW curved wing roof** (`ge-top.png`, `ge-sw.png`): Missing (should be light gray/white curved flat roof with raised curved parapet and rooftop mechanical screen).
- **Numeric fix:** Change tower roof deck from black to light beige/cream (`#cfc5b4`) with ~0.3 to 0.5 m terracotta coping; add 2 circular fan units (~3 to 4 m diameter each) on the NE half of the penthouse and match top color to light beige/gray; recolor NE wing roof to dark charcoal/slate with ~0.3 m light coping.

### 4. Facade: 4 / 15 (OFF)
Scored per facade zone:
- **Tower SE long facade (`ge-se.png`): OFF.** Reference has a full-facade terracotta/salmon-brick grid (horizontal bands + ~12 vertical piers framing ~12 bays) over 10 full rows, with pale cream spandrels and reflective blue-gray ribbon glazing. Render has thick brown piers at the outer corners only, plain horizontal beige bands, dark flat windows, and only 9 ribbon rows above the ground band.
- **Tower NW long facade (`sv-w.png`, `ge-ne.png`): OFF.** Reference carries the same full-facade terracotta vertical+horizontal grid along West End Ave. Render uses the same generic corner-piers-only horizontal ribbon grid. (True NW corner angle `ge-nw.png` was unusable; judged via `sv-w.png` and `ge-ne.png`.)
- **Tower NE and SW narrow end walls (`ge-ne.png`, `ge-sw.png`): OFF.** Reference shows the terracotta vertical+horizontal grid spanning the entire end walls (~6 to 7 vertical bays). Render shows only thick brown corner piers flanking flat continuous horizontal window bands.
- **Tower ground floor / podium base (`ge-se.png`, `ge-sw.png`, `sv-w.png`): OFF.** SE side in `ge-se.png` has a ~1.5 story dark charcoal masonry podium with vents/service openings above the garage deck; render has a plain light gray/beige base. On the NW/SW corner, render adds a chunky white 2-story box with a punched 4x2 square window grid and flat dark canopy instead of the curved 2-story P.F. Chang's glass storefront and tower lobby entry.
- **NE low wing facade (`ge-ne.png`, `ge-se.png`): OFF.** Reference has dark charcoal/slate masonry walls with recessed vertical bays/louvers on the NE end. Render uses brown brick lower wall and beige upper strip with no vertical bay rhythm.
- **Signage and small fixtures (`ge-sw.png`, `sv-w.png`): OFF.** Missing P.F. Chang's circular logo sign on the SW/W curved wing and storefront/entry fixtures.
- **Numeric fix:** Add projecting terracotta vertical piers (~0.4 to 0.6 m wide, ~0.15 to 0.3 m deep) across all 4 tower faces (~12 bays SE/NW, ~6 to 7 bays NE/SW) with matching ~0.4 m horizontal bands over 10 rows; replace the 4x2 white ground box with the curved 2-story glass storefront + sign; add the ~1.5 story dark charcoal podium base on SE; recolor NE wing walls dark charcoal with vertical recessed bays.

### 5. Site parts: 2 / 25 (OFF)
Split evenly across the 8 visible site parts belonging to 2525 West End (3.125 pts each). Adjacent separate buildings (2525 West End Garage and cars on its roof) are excluded so they are not double-penalized. Street trees are noted separately because foliage may come from a separate system.
1. **Curved SW outdoor patio + ~7 to 8 red patio umbrellas** (`ge-sw.png`, `ge-top.png`): **0 / 3.125** (missing).
2. **Slatted covered entry canopy** (~12 to 15 m long x ~5 to 6 m wide, `ge-sw.png`, `ge-top.png`): **0 / 3.125** (missing).
3. **SW entry plaza / terrace, steps & ramp approach** (`ge-sw.png`, `ge-top.png`): **0 / 3.125** (missing).
4. **SW curved drive aisle, teardrop landscaped turnaround island & curbs** (`ge-sw.png`, `ge-top.png`): **0 / 3.125** (missing; bare grass and generic road loop).
5. **NW & SW surface parking lots with stalls & curbs** (`ge-ne.png`, `ge-top.png`, `ge-sw.png`): **0 / 3.125** (missing).
6. **Elevated S/SE pedestrian skybridge to 2545** (`ge-sw.png`): **0 / 3.125** (missing).
7. **Low planter walls, retaining curbs & landscape beds** around SW patio and NE wing (`ge-sw.png`, `ge-top.png`, `ge-ne.png`): **0 / 3.125** (missing).
8. **Perimeter sidewalks/curb edges** along West End Ave and 25th Ave S (`ge-ne.png`, `sv-w.png`, `ge-top.png`): **~2 / 3.125** (present as simplified strips; missing wider concrete apron, crisp curb lines, and tree wells).
- **Numeric fix:** Add all 7 missing site parts sized per the reference photos (see Ranked Fixes #1).

### 6. Colors and materials: 4 / 10 (OFF)
- Tower frame brick is too dark/rusty and restricted to corners; real facade is brighter, warmer terracotta/salmon brick.
- Spandrels are slightly too tan/muddy on narrow ends; real panels are pale warm cream/stone.
- Glazing is flat dark gray/brown; real glazing reflects sky-blue/silver-gray.
- Both flat roofs are inverted (tower black instead of light beige; NE wing light gray instead of dark charcoal).
- NE wing walls and SE podium base are too light/brown instead of dark charcoal/slate.
- **Numeric fix:** Set terracotta grid `#b55d47` to `#c0664e`, spandrels `#d9d2c5`, glass `#6c869c`, tower roof `#cfc5b4`, NE wing roof/walls and SE podium base `#3d4248` to `#4d5258`.

### 7. No visible defects: 5 / 5 (MATCH)
- Clean contact at ground across all 6 rendered angles (`ne`, `se`, `sw`, `nw`, `top`, `photo2`). No floating pieces, z-fighting, flickering, or clipping detected on 2525 West End. Missing design elements are scored under Plan, Facade, and Site parts rather than double-counted here.

## Ranked Numeric Fixes (by points recovered)

1. **+23 pts | Site parts (2 -> 25):** Add curved SW patio (~20 m arc) with 7 to 8 red patio umbrellas (~3 m diameter each); add slatted covered entry canopy (~12 to 15 m long, ~5 to 6 m wide, ~3.5 to 4 m tall) over SW entry terrace/steps/ramp; add teardrop landscaped turnaround island (~8 to 10 m) and curved drive aisle with curbs; add NW and SW surface parking stalls with curbs; add low planter/retaining curbs (~0.5 to 0.8 m high); add S/SE elevated skybridge (~3 to 4 m wide, ~10 to 12 m long at ~8 to 11 m elevation); widen perimeter sidewalks/curbs along West End Ave and 25th Ave S.
2. **+11 pts | Facade (4 -> 15):** Add projecting terracotta vertical piers (~0.4 to 0.6 m wide, ~0.15 to 0.3 m deep) dividing SE/NW long faces into ~12 bays and NE/SW narrow faces into ~6 to 7 bays with ~0.4 m horizontal bands over 10 full grid rows; replace the NW/SW 4x2 white ground box with the curved 2-story P.F. Chang's glass storefront and circular logo sign; add ~1.5 story dark charcoal podium base on the SE side with recessed vents; update NE wing walls to dark charcoal masonry with recessed vertical bays.
3. **+11 pts | Plan and silhouette (9 -> 20):** Add curved 2-story SW restaurant wing (projecting ~10 to 12 m SW, ~20 m wide, ~8 to 9 m tall); widen NE low wing from ~12 m to ~22 to 24 m (nearly full tower width, aligned toward NW face) keeping ~18 to 20 m NE projection; add the S/SE elevated skybridge connector.
4. **+6 pts | Roof shapes and colors (4 -> 10):** Recolor main tower roof deck from black to light beige/cream (`#cfc5b4`) with ~0.3 to 0.5 m terracotta coping; add 2 circular cooling fan shrouds (~3 to 4 m diameter each) on the NE half of the mechanical penthouse and match penthouse top to light beige/gray; recolor NE wing roof from light gray to dark charcoal/slate with ~0.3 m light coping; add curved light-gray roof with parapet and mechanical screen on the SW curved wing.
5. **+6 pts | Colors and materials (4 -> 10):** Shift tower frame masonry to warmer terracotta (`#b55d47` to `#c0664e`), lighten inner spandrels to pale cream/stone (`#d9d2c5`), shift glass to reflective sky-blue/gray (`#6c869c`), and set NE wing walls/roof and SE podium base to dark charcoal/slate (`#3d4248` to `#4d5258`).
6. **+6 pts | Heights (9 -> 15):** Raise main tower parapet by ~4 to 6 m (to 10 full grid rows over a ~1.5 to 2 story dark podium base, ~44 to 48 m total above West End Ave grade); keep NE wing at ~8 to 9 m (2 stories) and model new SW curved wing at ~8 to 9 m (2 stories).

## Unusable Reference Angles

- **`ge-nw.png` (sheet 2, bottom-left): UNUSABLE.** Shows 6 unrelated Google Maps photo thumbnails for "Multicultural Community Space" (an interior group photo with an Afghanistan flag and a 1-story brick house) rather than 2525 West End.
  - **Capture needed to unblock:** An elevated Google Earth NW oblique capture looking SE across West End Ave toward the NW long facade, clearly showing the West End Ave parking strip, NW corner of the NE low wing, and the NW/SW transition into the curved P.F. Chang's wing.

## Round 2 update (2026-12-22, not re-scored)
Switched the main tower roof to light beige/cream (`we2525Roof`) with terracotta perimeter coping strips, widened and recolored the NE low wing to dark charcoal (`we2525Charcoal`) with a `P.F. CHANG'S` sign, added projecting terracotta vertical piers across the West End Ave front grid, added two rooftop chiller enclosures on the 62.0 m penthouse, dark charcoal SE podium trim, slatted covered SW entry canopy, teardrop landscaped drive island, widened perimeter sidewalks, and SW outdoor patio with umbrellas. Kept USGS LiDAR heights (tower 56.3 m, penthouse 62.0 m, low wing 11.2 m).

## Still open
- Curved 2-story SW corner storefront geometry and S/SE elevated skybridge to the parking garage.
- NW/SW surface parking stalls with curbs and circular chiller housings.
- Fresh elevated Google Earth NW oblique capture (`ge-nw.png` showed unrelated map thumbnails).
- Score remains 37/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
