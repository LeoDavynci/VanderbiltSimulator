# Wesley Place Retail (`way/544597194`) Fit Validation Report

Score: **51 / 100** (FAIL; pass bar is 90). This score is **rubric-only**, judged from the four contact sheets:
- [sheet-wesley-place-1.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-wesley-place-1.png) (`ge-ne`, `ge-se`)
- [sheet-wesley-place-2.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-wesley-place-2.png) (`ge-sw`, `ge-nw`)
- [sheet-wesley-place-3.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-wesley-place-3.png) (`ge-top`, `sv-w` vs `photo1`)
- [sheet-wesley-place-4.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-wesley-place-4.png) (`sv-nw` vs `photo2`)

All 7 rubric categories were judgeable (denominator: 100).

## Rubric Table

| Item | Max | Score | Status | Summary |
|---|---:|---:|---|---|
| Plan and silhouette from above | 20 | 15 | CLOSE | Two-wing elongated footprint and orientation perpendicular to 21st Ave S match well, but the central roof notch is compressed, the east wing's ~2-3 m south step is understated, and the central cross-gables are simplified to one small cap. |
| Heights within 10 percent | 15 | 11 | CLOSE | Overall total height (~21-23 m ridge) tracks neighboring Ben & Jerry's and campus buildings reasonably well, but Floor 1 red brick height is short (~3.8-4.0 m vs ~5.0-5.5 m), the east-end brick base is 1 story instead of ~2 stories, and the 6th-floor penthouse wall looks ~0.5-1.0 m too boxy relative to the roof pitch. |
| Roof shapes and colors | 10 | 6 | CLOSE | Twin gabled penthouses and the west-end black pergola are present, but roof color is cool slate gray instead of warm tan-brown/taupe shingles, twin white central cross-gables are missing, dormers/white eave trim are absent, and the SW corner gable peak on the west facade is missing. |
| Facade (6 zones scored separately) | 15 | 5 | OFF | Correct 4 garage floors above retail, but openings are flat solid black rectangles with no depth, west facade shows oversized blank corner walls with only 2 narrow slot columns instead of 3 open bay columns, east end exposes garage slots instead of a solid wall, ground floor lacks projecting awning and signage, and penthouse uses a generic tiny square window grid. |
| Site parts (10 parts, 2.5 pts each) | 25 | 6 | OFF | North sidewalk/crosswalk and west pergola are present, but the projecting retail awning, 5th-floor white terrace railings, NW outdoor patio, SW asphalt parking lot, SE parking/service drive, flush west storefront sidewalk, and intersection/street fixtures are missing or misplaced. |
| Colors and materials | 10 | 5 | CLOSE | Red brick is close (slightly darker/less warm than `sv-w.png`) and precast is in the ballpark (slightly too olive-gray), but roof color is the wrong family (cool gray vs warm taupe), penthouse lacks crisp off-white contrast, garage bays are opaque flat black, and standing-seam awning metal is absent. |
| No visible defects | 5 | 3 | CLOSE | Wesley Place building mesh is clean with no Z-fighting, floating roofs, or missing walls. Minor deductions for 2-3 misplaced flat tan rectangles on the south lawn, the bare U-loop road stub replacing the SW parking lot, and perimeter shrubs/grass intruding onto the west retail storefront sidewalk. |
| **Total** | **100** | **51** | **OFF (FAIL)** | Pass bar: 90 |

## Facade Breakdown by Zone (5.0 / 15)

| Zone | Max | Score | Status | Notes |
|---|---:|---:|---|---|
| Ground floor retail (west & NW corner) | 2.5 | 0.8 | OFF | Red brick base and dark glass panes present, but no projecting sloped awning, no framed CVS double entrance doors, no `CAVA` / `CVS/pharmacy` / `WESLEY PLACE` signage, and brick height is short. |
| West facade garage (Floors 2-5) | 2.5 | 0.7 | OFF | Right floor count (4 levels), but `photo2` and `sw` show 2 narrow dark slot columns between oversized blank corner walls instead of the 3 open bay columns in `sv-w.png` and `sv-nw.png` (~5.5 m north, ~5.5 m center, ~2.8 m south); flat opaque black with no slab/column depth or concrete belt course. |
| North facade garage (Floors 2-5) | 2.5 | 1.3 | CLOSE | Right floor count and general horizontal bay rhythm, but flat opaque black strips with no depth and slightly too dark/olive precast tone vs bright warm cream-tan in `ge-ne.png` and `ge-nw.png`. |
| South facade garage (Floors 2-5) | 2.5 | 1.3 | CLOSE | Right floor count and general horizontal bay rhythm (lower level partially obscured by trees in reference), but flat opaque black strips with no depth and compressed central notch break. |
| East end wall | 2.5 | 0.5 | OFF | Reference (`ge-ne.png`, `ge-se.png`) shows a tall solid bright white/cream wall above a ~2-story red brick base. Render wraps wide dark garage slots and a 1-story brick base across the east end. |
| 6th-floor penthouse residential facade | 2.5 | 0.4 | OFF | Generic punched grid of tiny isolated dark square windows with no frames, mullions, or grouping. Reference shows bright white/cream siding with larger grouped vertical white-framed residential windows/balcony bays. |

## Site Parts Breakdown (6.0 / 25)

| Part | Max | Score | Status | Notes |
|---|---:|---:|---|---|
| West sidewalk flush to storefront | 2.5 | 1.0 | OFF | Sidewalk exists but is separated from the brick retail wall by a grass/mulch strip with bushes (`photo1`, `photo2`), whereas `sv-w.png` and `sv-nw.png` have wide concrete flush to the storefront. |
| North sidewalk & curb (Scarritt Pl) | 2.5 | 1.8 | CLOSE | Present and placed along Scarritt Pl; minor curb-cut apron detail missing. |
| NW corner outdoor cafe patio (CAVA) | 2.5 | 0.0 | OFF | Missing outdoor tables/chairs visible in `sv-nw.png`. |
| Covered retail awning/canopy | 2.5 | 0.0 | OFF | Render has a flush flat dark band instead of a projecting sloped awning over the sidewalk (`sv-w.png`, `sv-nw.png`). |
| West-end rooftop pergola/trellis | 2.5 | 1.8 | CLOSE | Black pergola is present on the west roof edge (`sw`, `nw`, `photo2`); slightly wide across the edge vs north-center placement in `sv-w.png`, and lacks white terrace railing. |
| 5th-floor terrace white railing (all sides) | 2.5 | 0.0 | OFF | Missing along north, south, east, and west edges (`ge-ne`, `ge-se`, `ge-nw`, `ge-sw`, `sv-w`). |
| East-end rooftop terrace setback | 2.5 | 0.8 | OFF | Slight setback exists, but lacks terrace railing and finished deck surface. |
| SW paved surface parking lot | 2.5 | 0.0 | OFF | Missing rectangular asphalt lot south of the west wing along 21st Ave S (`ge-sw.png`, `ge-top.png`); replaced by a bare U-shaped black road loop on grass. |
| SE parking/service drive & south buffer | 2.5 | 0.0 | OFF | Missing SE asphalt lot/drive and south walkway/tree line; 2-3 flat tan rectangular patches sit on the south lawn instead (`ge-se.png`, `ge-top.png`). |
| Street furniture & intersection fixtures | 2.5 | 0.6 | OFF | Crosswalk is present, but traffic signal mast arms are replaced by short thin black poles with round white signs; fire hydrant, utility poles, and trash receptacle (`sv-w.png`) are missing. |

## Ranked Numeric Fixes (by Points Recovered)

1. **Rebuild 6th-floor penthouse facade, roof color, and roof trim (+7.0 pts: Roof +3.0, Facade +2.1, Colors +1.9)**
   - Change both wing gable roofs from cool slate gray to warm tan-brown/sandy taupe shingles.
   - Brighten penthouse siding from beige-gray to crisp off-white/cream, reduce wall height ~0.5-1.0 m, and steepen gable pitch slightly.
   - Replace the generic tiny square window grid with grouped white-framed vertical residential windows (~1.4 m x 2.0 m pairs/triples).
   - Add white eave/rake trim, small roof dormers along north and south slopes, and a sloped gable peak at the SW corner of the west facade (`sv-w.png`).

2. **Add SW and SE parking lots and remove south-lawn tan patches (+6.0 pts: Site parts +5.0, Defects +1.0)**
   - Replace the bare black U-shaped driveway loop south of the west wing with a paved asphalt parking lot (~45 m x 22 m) meeting 21st Ave S via a curb cut (`ge-sw.png`, `ge-top.png`).
   - Add the SE service driveway/parking lot east of the south lawn and a paved walkway strip along the south edge.
   - Remove the 2-3 flat tan rectangular ground patches on the south lawn (`ge-se.png`, `ge-top.png`).

3. **Rework west facade bay layout, add recessed open garage decks, and tune precast color (+5.0 pts: Facade +3.5, Colors +1.5)**
   - Replace flat opaque black rectangles across Floors 2-5 on all sides with ~1.5-2.0 m recessed open decks showing concrete slab bands, interior columns, and ~1.1 m parapets.
   - Rebuild the west facade from 2 narrow slot columns + oversized blank corners to 3 open bay columns (~5.5 m north, ~5.5 m center, ~2.8 m south) with ~3.0-3.5 m solid corner piers (`sv-w.png`, `sv-nw.png`).
   - Shift precast wall tone lighter and warmer (light cream-sand) and add a ~0.3 m concrete belt course separating the red brick base from the precast garage wall.

4. **Add 5th-floor terrace white railings and east-end terrace deck (+4.5 pts: Site parts +4.2, Roof +0.3)**
   - Add ~1.1 m tall white metal perimeter guardrails/balustrades along the 5th-floor terrace edge on north, south, west, and east sides (`ge-ne`, `ge-se`, `ge-nw`, `ge-sw`, `sv-w`).
   - Narrow/align the west-end black pergola to ~10-12 m across the north-center section of the west roof edge (`sv-w.png`).
   - Finish the east-end rooftop terrace setback surface above the brick base (`ge-ne.png`).

5. **Fix ground-floor awning, retail signage, and brick base height (+4.5 pts: Site parts +2.5, Facade +1.0, Heights +0.5, Colors +0.5)**
   - Replace the flush dark band with a continuous projecting sloped dark-blue/slate standing-seam awning (~1.0 m projection, ~30 deg slope) across the west facade and wrapping ~8-10 m onto the north/NW corner.
   - Raise Floor 1 red brick base from ~3.8-4.0 m to ~5.0-5.5 m and warm the brick hue slightly to match `sv-w.png`.
   - Add framed CVS double entrance doors and ~0.4-0.6 m raised lettering for `CAVA`, `CVS/pharmacy`, and `WESLEY PLACE` (`sv-w.png`, `sv-nw.png`).

6. **Make west storefront sidewalk flush, remove perimeter bushes, and add NW cafe patio (+4.5 pts: Site parts +4.0, Defects +0.5)**
   - Extend the west concrete sidewalk ~4.5-5.0 m wide flush against the red brick storefront wall with zero grass strip, and delete the mulch/shrub beds intruding along the west wall (`photo1`, `photo2`).
   - Add ~4-6 outdoor cafe tables/chairs along the NW corner sidewalk (CAVA patio in `sv-nw.png`).

7. **Refine two-wing split, east-wing offset, and central twin cross-gables (+4.7 pts: Plan +4.0, Roof +0.7)**
   - Widen the central roof break/notch between the west and east wings to ~3-5 m.
   - Shift the east wing ~2-3 m south relative to the west wing to match `ge-top.png`.
   - Replace the single small central gable cap with twin bright-white cross-gables (~5-6 m wide) flanking the central notch (`ge-se.png`).

8. **Rebuild east end wall massing (+3.5 pts: Facade +2.0, Heights +1.0, Plan +0.5)**
   - Replace the single-story brick base and exposed wide garage slots on the east end with a ~2-story (~7-8 m) red brick base topped by a solid bright off-white/cream wall matching `ge-ne.png` and `ge-se.png`.

9. **Add intersection and street furniture (+2.0 pts: Site parts +2.0)**
   - Replace the short thin black poles at 21st Ave S and Scarritt Pl with full black traffic signal mast arms (~6 m tall, ~6-8 m horizontal arm).
   - Add a red fire hydrant near the SW corner, utility poles along 21st Ave S, and a trash receptacle near the NW corner (`sv-w.png`).

10. **Polish eave/ridge heights after Floor 1 and penthouse changes (+2.5 pts: Heights +2.5)**
    - Re-check final Floor 2-5 deck heights (~3.0 m each) so garage parapet lands at ~17-18 m and gable ridge lands at ~22-23 m after raising Floor 1 to ~5.0-5.5 m and trimming penthouse wall height by ~0.5-1.0 m.

Estimated maximum total after applying these fixes: ~95 / 100 (subject to visual re-check).

## Unusable or Limited Reference and Render Angles

- **South facade ground level (`ge-se.png`, `ge-sw.png`)**: partially blocked by mature trees along the south lawn, so ground-floor openings, doors, bollards, or retaining edges on the south wall could not be verified. Capture needed: leaf-off winter photo or low aerial shot from the south lawn facing north.
- **East end ground level (`ge-ne.png`, `ge-se.png`)**: steep aerial angles and nearby trees near Special Collections Library hide lower east-end doors/trim. Capture needed: eye-level photo from the walkway between Special Collections Library and Wesley Place facing west.
- **West facade render framing (`fit-wesley-place-photo1` vs `sv-w.png`)**: the `sv-w.png` reference is sharp and usable, but the `photo1` render camera is too close, cropping the north half, Floor 5, parapet, pergola, and penthouse gable. Capture needed: pull `photo1` back ~30-35 m west across 21st Ave S so the full west facade matches `sv-w.png`.
- **Note on neighbor mesh**: in `photo2`, the foreground blue Ben & Jerry's house shows a jagged green band along its lower wall (out of scope for Wesley Place itself).

## Round 2 update (2026-12-22, not re-scored)
Trimmed the NW and SW cream corner stair towers to open three clear west garage deck bays, rebuilt the rooftop apartment wings with warm taupe shingle roofs (`wesleyRoof`), off-white siding, taller grouped white-framed vertical windows (`wesley_apt`), a widened central courtyard notch, and twin bright-white cross-gables, rebuilt the east end wall with a two-story red brick base under solid cream upper precast, added the projecting dark-slate awning wrapping the NW corner, `WESLEY PLACE`, `CAVA`, and `CVS/pharmacy` signs, flush west concrete sidewalk apron, NW outdoor cafe tables, 5th-floor terrace safety railings around all four sides, realigned west black steel pergola, and SW paved parking lot. Repositioned `photo1` onto the 21st Ave S curb edge east of Central Library.

## Still open
- Deep 3D recessed open parking deck slabs/columns on Floors 2 to 5 (currently crisp dark shadowed openings with safety-rail lines in `wesley_garage`).
- Corner CVS framed double-door vestibule detail and West End / Scarritt traffic signal mast arms.
- Removal of legacy flat tan ground patches on the south lawn layer and additional ground photos of the south/east faces.
- Score remains 51/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
