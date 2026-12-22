# Baker Building (`way/544413699`) Fit Validation Report

- **Total score: 42 / 100** (denominator: 100; all 7 rubric categories were judgeable from the contact sheets)
- **Result: FAIL** (pass bar: 90 or more)
- **Note:** This score is rubric-only, judged solely from `tests/e2e/out/sheet-baker-building-1.png` through `sheet-baker-building-4.png` against `.claude/skills/building-fit/rubric.md`. No full-size source images were opened, no code was edited, and no renders, tests, or builds were run.

## Rubric Summary

| Item | Points | Score | Status | Key Finding |
|---|---:|---:|---|---|
| Plan and silhouette from above | 20 | 15 | CLOSE | Rectangle footprint, ~1.3:1 aspect ratio, and orientation match `ge-top.png`, but the ~65-75% roof penthouse alters the corner and top-down silhouette from a flat slab with a small off-center mechanical box. |
| Heights within 10 percent | 15 | 11 | CLOSE | Main shaft parapet matches Warren College, parking garage ratio (~40-45%), and `sv-se.png` width-to-height ratio (~1:1.1), but the two-tier penthouse rises roughly 6-8 m above the roof vs ~3.5-4.5 m real. |
| Roof shapes and colors | 10 | 2 | OFF | Flat roof surface is cream/white instead of rusty-brown membrane; penthouse covers ~65-75% of the roof instead of ~20-25%; exposed silver rooftop HVAC/chiller units are missing. |
| Facade | 15 | 5 | OFF | NE and SW middle ~75% are blank grey slabs (only 2 corner columns each); top floor ribbon is a solid flat-black stripe without mullions; SE/NW lower ~5 floors show punched windows instead of solid concrete panels; SE/SW canopies missing. |
| Site parts | 25 | 2 | OFF | SE awning, SW entry vestibule/canopy, building-perimeter concrete sidewalks/curbs, SW base planters, NW paved service court/enclosure, SE surface parking lot, and NE paved alley are missing or left as raw grass/roads. |
| Colors and materials | 10 | 5 | CLOSE | Precast off-white concrete and dark upper glass match well, but roof membrane is cream instead of rusty-brown, top ribbon is solid matte black instead of tinted glass, and lower SE/NW panel infill is too dark slate grey. |
| No visible defects | 5 | 2 | OFF | `photo2` shows a floating dashed line of tiny brown parapet teeth and a hovering tan overhang clipping across the sky and building (camera positioned inside the back-face-culled neighboring garage), plus a proud blank slab edge stepping onto the corner window pier. |
| **Total** | **100** | **42** | **FAIL** | **Rubric-only score; 58 points open.** |

## Facade Zone Breakdown (15 pts, 6 zones x 2.5 pts)

| Zone | Rating | Score | Notes |
|---|---|---:|---|
| SE shaft (11 bays, `ge-se.png`, `sv-se.png` vs `se`, `photo1`) | CLOSE | 1.5 / 2.5 | Correct 11-bay width and projecting vertical white fins. However, the render shows 10 rows of dark punched windows down to the ground floor, whereas `ge-se.png` shows ~5 solid windowless concrete floors on the lower half and only 5 dark windowed rows on the upper half. |
| NW shaft (11 bays, `ge-nw.png` vs `nw`) | CLOSE | 1.5 / 2.5 | Correct 11-bay width and vertical fins, same issue as SE: lower ~5 floors should be solid recessed off-white concrete panels rather than dark punched windows. |
| NE shaft (~15 bays, `ge-ne.png` vs `ne`, `photo2`) | OFF | 0.0 / 2.5 | Middle ~75% of the facade is a blank flat grey slab with only 2 window columns on each end. Real building has continuous vertical precast fins and dark recessed windows across all ~15 bays. |
| SW shaft (~15 bays, `ge-sw.png` vs `sw`) | OFF | 0.0 / 2.5 | Middle ~75% of the facade is a blank flat grey slab with only 2 window columns on each end. Real building has continuous vertical precast fins and dark recessed windows across all ~15 bays. |
| Top floor ribbon and frieze (all 4 sides) | OFF | 0.5 / 2.5 | Render shows a solid unmullioned matte-black horizontal stripe with a thick cream parapet above it. Real building has a recessed dark glass ribbon floor (~2.2-2.5 m tall) divided by thin vertical mullions, sitting above a ~1.5 m thick white concrete frieze band and below a ~0.6 m white roof parapet. |
| Ground floor storefront and fixtures (`sv-se.png`, `ge-sw.png` vs `photo1`, `photo2`) | CLOSE | 1.5 / 2.5 | Recessed dark glass storefront with vertical mullions and right-bay opening are present on SE (`photo1`). Missing the ~25 m wide dark metal SE awning/canopy, the ~7 m wide SW entry canopy/vestibule, and small storefront signage/lettering. |

## Site Parts Breakdown (25 pts, 6 visible items x ~4.17 pts)

| Site Part | Reference Evidence | Render Status | Score |
|---|---|---|---:|
| SE storefront canopy / covered awning (~25 m x 1.8 m) | `sv-se.png`, `ge-se.png` | Missing | 0.0 / 4.2 |
| SW entrance canopy / vestibule (~7 m x 2.5 m) | `ge-sw.png`, `ge-top.png` | Missing | 0.0 / 4.2 |
| Perimeter concrete sidewalk and curb apron (SE, SW, NW) | `ge-se.png`, `ge-sw.png`, `ge-nw.png`, `sv-se.png` | Partial (OSM streets/crosswalks exist, but raw grass abuts the building base with no sidewalk apron or raised curb) | 1.5 / 4.2 |
| SE surface parking lot (striped spaces, handicap stalls, curb islands) | `sv-se.png`, `ge-se.png`, `ge-top.png` | Missing (rendered as grass and a road bisecting `photo1`; note: may belong to world/site surface layer) | 0.0 / 4.2 |
| NW paved service/parking court and low enclosure wall | `ge-nw.png`, `ge-top.png` | Missing (rendered as green grass inside a road loop; note: court paving may belong to world/site layer) | 0.0 / 4.2 |
| Base planter beds / curb edges (SW) and narrow paved NE alley | `ge-sw.png`, `ge-se.png`, `sv-ne.png` | Missing (bare grass abuts wall on NE and SW) | 0.0 / 4.2 |

## Ranked Numeric Fixes (by Points Recovered)

1. **Add missing site parts and immediate perimeter hardscape (+23 pts max in Site parts; ~12 pts building-attached, ~11 pts adjacent world/lot layer)**
   - Add a dark metal SE storefront awning/canopy: **25 m wide x 1.8 m deep**, **0.35 m fascia**, mounted **~3.8 m** above grade along the SE facade (`sv-se.png`).
   - Add a SW entrance vestibule/canopy: **7 m wide x 2.5 m deep x 3.5 m tall**, centered on the SW wall (`ge-sw.png`).
   - Add a **2.5-3.5 m wide** concrete perimeter sidewalk with **0.15 m** raised curb wrapping the SE, SW, and NW bases.
   - Add low planted curb beds (**~1.5 m wide, 0.3-0.5 m tall**) along the SW base, and a **~2 m tall** low concrete enclosure/retaining wall in the NW service court.
   - In the site/world surface layer: pave the SE surface parking lot (replacing the grass and bisecting road seen in `photo1`), pave the NW service court, and pave the **~5 m wide** NE alley between Baker Building and the parking garage.

2. **Shrink and lower the rooftop penthouse and add HVAC equipment (+12 pts combined: ~4 pts Plan/silhouette, ~4 pts Heights, ~4 pts Roof shapes)**
   - Reduce the penthouse footprint from **~65-75%** of the roof to **~20-25%** (an off-center **~12 m x 10 m** stepped L-shape on the SE-center quadrant, per `ge-top.png`).
   - Lower the penthouse height from **~6-8 m** above the main roof deck to **~3.5-4.5 m** total (one mechanical tier plus a low **~1.5 m** bulkhead).
   - Add exposed silver rooftop HVAC chillers/ductwork (**~1.5-2 m tall**) adjacent to the west and north sides of the penthouse (`ge-top.png`, `ge-sw.png`).

3. **Restore NE/SW full-width window bays, top ribbon floor, and SE/NW solid lower panels (+10 pts in Facade)**
   - Remove the blank flat grey center walls on both NE and SW faces and extend the full vertical fin and recessed window-bay grid across **all ~15 bays** on each long face (matching `ge-ne.png` and `ge-sw.png`, instead of only 2 columns at each corner).
   - Replace the solid flat-black stripe on all 4 sides with a **~2.2-2.5 m tall** recessed dark glass ribbon floor divided by thin vertical white mullions (**11 bays** on SE/NW, **~15 bays** on NE/SW), placed **above** a **~1.5 m** white concrete frieze band and **below** a **~0.6 m** white parapet.
   - On the SE and NW faces (11 bays each), replace the dark punched windows on the **lower ~5 floors** (roughly **4-19 m** above grade) with solid light off-white/pale-tan recessed precast concrete panels between the vertical fins, keeping dark recessed windows on only the **upper 5 shaft rows** plus the top ribbon row.
   - Add simple small storefront lettering/signage along the SE canopy.

4. **Fix roof membrane color and lower SE/NW panel infill color (+9 pts combined: ~4 pts Roof shapes, ~5 pts Colors and materials)**
   - Recolor the flat roof deck from bright cream/white to a **dark rusty-brown** tar/gravel membrane, keeping a crisp **~0.4 m wide, ~0.6 m tall** off-white parapet coping around the perimeter.
   - Lighten the lower SE/NW precast infill (floors 2-6) from dark slate grey to match the off-white/pale-tan precast concrete of the vertical fins.

5. **Fix `photo2` clipping defect and proud blank-wall edge (+3 pts in No visible defects)**
   - Reposition the `photo2` camera outside the neighboring parking garage so back-face-culled garage parapet teeth and roof corner no longer float across the sky and NE facade.
   - Remove the proud flat center slab step on NE/SW that slightly overlaps the adjacent vertical window pier (resolved alongside fix #3).

## Unusable or Limited Reference Angles

- **`sv-ne.png` (`sheet-baker-building-4.png`, top-left): mostly unusable for Baker Building itself.** It looks down the narrow alley beside the brick parking garage portal, with utility wires and magnolia trees blocking all but a thin grazing sliver of Baker's corner. Moreover, `fit-baker-building-photo2` sits inside the adjacent placeholder garage facing Baker's NE wall, so the reference and render viewpoints do not match.
  - **What capture would unblock it:** A Street View or ground-level photo from 21st Ave S facing the **SW facade** (to clearly check the SW entry canopy/vestibule, sidewalk, curb, planters, and lower-floor bays), plus a clear ground-level **NW view** for the NW service court and enclosure wall.
- **`ge-ne.png` (`sheet-baker-building-1.png`, top-left): usable**, with two minor limitations: a small white Google Earth popup covers the top-left sky (barely touching distant background), and the neighboring parking garage naturally hides the lower ~40% of Baker's NE facade (expected real-world geometry).
- **`ge-se.png`, `ge-sw.png`, `ge-nw.png`, `ge-top.png`, `sv-se.png`: all usable.** Note that no exact metric elevation readout is visible on the sheets, so heights were judged visually relative to Warren College, the parking garage, and `sv-se.png` proportions.

## Round 2 update (2026-12-22, not re-scored)
Applied full-width vertical fin and window grids on NE and SW faces (removing blank center slabs), switched lower 5 floors (4.5 to 18.5 m) to solid off-white fluted precast panels (`baker_lower`), brightened the glazed top ribbon floor (`baker_top`), switched the roof deck to rusty-brown tar/gravel membrane (`bakerRoof`) with thin perimeter coping strips, shrunk the penthouse to a compact stepped L-shape (~22 percent of roof, keeping LiDAR heights 48.9 m and 52.5 m) with exposed silver HVAC chillers, added the SE storefront awning, SW entry canopy, concrete perimeter apron, and low planter beds, and pulled `photo2` outside the neighboring garage.

## Still open
- World/lot-layer hardscape around Baker Building (SE surface parking lot stripes, NW service enclosure wall, NE alley paving).
- Canopy lettering on the SE storefront awning.
- Ground-level SW and NW reference photos to confirm the base entrances and planters.
- Score remains 42/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
