# Fit validation report: Caterpillar Financial Center (`way/592153817`)

**Score: 42 / 100 (rubric-only)**  
**Pass bar:** 90 / 100 (FAIL)  
**Denominator:** 100 (all rubric categories were judgeable from the four contact sheets; partial obstructions on specific reference photos are noted below)  
**Contact sheets inspected:**
- `tests/e2e/out/sheet-caterpillar-1.png` (`ge-ne.png`, `ge-se.png`)
- `tests/e2e/out/sheet-caterpillar-2.png` (`ge-sw.png`, `ge-nw.png`)
- `tests/e2e/out/sheet-caterpillar-3.png` (`ge-top.png`, `sv-s.png`)
- `tests/e2e/out/sheet-caterpillar-4.png` (`sv-e.png`)

## Rubric summary

| Item | Max | Score | Rating | Key gap |
|---|---:|---:|---|---|
| Plan and silhouette from above | 20 | 14 | CLOSE | Overall footprint, orientation, podium, and SW wing placement match well; central SE/NW bay articulation is too wide and the penthouse is a plain rectangle instead of a stadium/chamfered shape |
| Heights within 10 percent | 15 | 10 | CLOSE | Floor count matches (8 tower stories above 2-story podium = 10 total), but the tower reads roughly 10 to 15 percent shorter relative to the podium and footprint in `ge-se.png` and `sv-e.png`, and the penthouse screen is slightly low |
| Roof shapes and colors | 10 | 3 | OFF | Flat roof typology matches, but tower roof membrane is cream instead of dark charcoal/black, SW brick wing roof is dark red-brown instead of light tan/buff, podium terrace roof is red-brown instead of gray, and the penthouse lacks its stadium/chamfered dark enclosure and open HVAC well |
| Facade | 15 | 4.5 | OFF | SE front center glass bay is roughly double the real width with no 3-column window piers or `CATERPILLAR` parapet sign; NW rear face lacks the central vertical dark glass curtain wall entirely; NE podium glass corner bay and SE entry canopy are missing |
| Site parts | 25 | 2.5 | OFF | Circular drive loop and rough NW lot pad exist as flat asphalt, but diagonal buff plaza paving, raised island curb, NE fountain, curved retaining walls/railings, plaza steps, flagpoles, West End Ave curved monument wall, wide driveway apron, parking stalls/deck ramp, SW service yard wall, and planters/bollards/lamps are missing |
| Colors and materials | 10 | 4 | OFF | Brick is too dark/brown, tower precast reads too yellowish-cream rather than neutral cool-warm gray/off-white, curtain-wall glass lacks dark reflectivity and crisp mullion grid contrast, and roof membrane colors are wrong |
| No visible defects | 5 | 4 | CLOSE | Mostly clean and grounded with no floating geometry; minor clipped/unfinished beige panel on the NE podium bottom corner (`fit-caterpillar-photo2`) and flat pinched tan vestibule box on the NW base (`fit-caterpillar-nw`). Flickering cannot be judged from static frames |
| **Total** | **100** | **42** | **OFF** | Rubric-only score; 58 points recoverable below |

## Per-item breakdown

### 1. Plan and silhouette from above (14 / 20, CLOSE)
- **What matches:** Main tower orientation along West End Ave, approximate 45 m x 29 m rectangular footprint, 2-story brick podium wrapping the base with NE extension toward the plaza, and SW low brick wing offset forward toward West End Ave (`ge-top.png` vs `fit-caterpillar-top`).
- **What is off:** The subtle recessed/bowed central curtain-wall bay and notched precast corner piers visible on SE/NE/NW views are over-flattened and misproportioned (center bay too wide). The rooftop mechanical penthouse is a plain stepped cream rectangle instead of the rounded/chamfered stadium-shaped enclosure oriented SW-NE. NW rear loading pad and SW corner service enclosure lack exact outline articulation.
- **Fix:** Narrow the SE central recess to ~12 m (~27 percent of the ~45 m face), add notched corner pier setbacks, and reshape the rooftop penthouse to a chamfered/stadium footprint (~22 m x 11 m).

### 2. Heights within 10 percent (10 / 15, CLOSE)
- **What matches:** Story count is accurate (8 office stories on the tower above the 2-story brick podium). SW low brick wing parapet correctly steps down below the main podium parapet.
- **What is off:** Comparing matched angles (`sv-e.png` vs `fit-caterpillar-photo2`, `ge-se.png` vs `fit-caterpillar-se`), the tower above the podium appears roughly 2.8 to 3.0x the podium height in the render vs roughly 3.5 to 4.0x in the real photos. The mechanical penthouse also reads slightly shorter than the real dark screen wall/enclosure.
- **Fix:** Raise tower top parapet by ~4 to 6 m (to ~42 to 44 m above grade while keeping 8 tower stories above a ~9.5 m podium), keep the SW brick wing at ~6.5 to 7.0 m, and raise the penthouse enclosure to ~4.0 to 4.5 m above the parapet.

### 3. Roof shapes and colors (3 / 10, OFF)
- **What matches:** Flat roof geometry on the tower, podium, and SW wing; centered penthouse placement.
- **What is off:**
  - Tower roof membrane is bright cream/beige in all aerial renders instead of dark charcoal/black (`ge-ne.png`, `ge-se.png`, `ge-sw.png`, `ge-nw.png`, `ge-top.png`).
  - Penthouse lacks the chamfered/stadium-shaped dark-gray screen walls, bright rim trim, and open equipment well with white rooftop HVAC units.
  - SW low brick wing roof is dark reddish-brown instead of light tan/buff membrane (`ge-se.png`, `ge-sw.png`, `ge-top.png`).
  - Podium terrace roof reads dark reddish-brown instead of medium-dark gray membrane (`ge-nw.png`, `ge-top.png`).
- **Fix:** Recolor tower flat roof membrane to dark charcoal (`#2b2d30`), rebuild the penthouse as a ~22 m x 11 m x 4.2 m chamfered dark-gray screen enclosure with light coping and rooftop HVAC units, recolor the SW wing roof to light tan/buff, and recolor the podium terrace roof to medium-dark gray.

### 4. Facade (4.5 / 15, OFF)
Scored separately per zone:

- **Zone A: Tower SE front facade (0.5 / 3, OFF):** Floor count matches (8), but the central recessed glass bay spans ~55 percent of the front width in the render instead of ~25 to 28 percent (~12 m). Each flanking precast wing spans only ~22 percent instead of ~35 to 38 percent (~16 m) and shows continuous horizontal ribbons rather than 3 distinct vertical window columns separated by vertical stone piers. The bold dark `CATERPILLAR` lettering centered on the upper SE parapet is completely missing.
  - *Fix:* Narrow center glass bay to ~12 m, widen each flanking wing to ~16 m with 3 vertical window columns per floor (8 floors), and add centered `CATERPILLAR` parapet signage (~14 m wide, ~1.8 to 2.2 m cap height).
- **Zone B: Tower NW rear facade (0 / 3, OFF):** Floor count matches (8), but `ge-nw.png` clearly shows a prominent central vertical dark glass curtain-wall shaft (~14 to 15 m wide, ~30 to 35 percent of width) flanked by grouped vertical window bays (2 bays on NE wing, 3 bays on SW wing). The render uses unbroken horizontal blue ribbon stripes across the entire NW face with no central glass bay.
  - *Fix:* Add a full-height ~14 to 15 m central vertical dark glass curtain wall on the NW face flanked by 2 grouped window bays (NE side) and 3 grouped window bays (SW side) with vertical precast piers.
- **Zone C: Tower NE and SW side facades (1.5 / 3, CLOSE):** The NE side correctly uses a full-height glass curtain wall framed by corner precast piers (`ge-ne.png`, `sv-e.png`), though it lacks crisp mullion grid contrast, darker aerial glass depth, and subtle corner pier setbacks. The SW side (`ge-sw.png`) incorrectly renders continuous unbroken horizontal blue ribbons without intermediate vertical stone mullions.
  - *Fix:* Add crisp ~1.5 to 2.0 m vertical mullion grid and corner setbacks to the NE curtain wall, and split SW ribbon windows with vertical precast piers into grouped bays.
- **Zone D: Brick podium and NE corner (1.0 / 3, OFF):** 2-story brick base massing is present, but it is missing the prominent light-gray/white SE main entrance portico/canopy (`ge-se.png`), the 2-story glass curtain-wall corner wrap on the NE corner facing the fountain plaza (`sv-e.png`), the low 1-story light-gray concrete annex stub on the NE side, and subtle limestone belt course/cornice trim. On the NW rear, the dark covered entry alcove is rendered as a light tan stub.
  - *Fix:* Add a ~10 m wide, ~3.5 m projecting light-gray SE entry canopy, add the ~6 m x 6 m 2-story NE corner glass wrap plus low gray annex stub, add light limestone belt/coping trim (~0.3 to 0.4 m bands), and darken the NW rear entry alcove (~6 m wide canopy).
- **Zone E: SW low brick wing (1.5 / 3, CLOSE):** Approximate brick massing and placement match (`ge-se.png`, `sv-s.png`), but the window tile reads as oversized identical dark punched rectangles across 2 uniform stories rather than a grounded recessed base arcade + upper band with clean coping trim.
  - *Fix:* Replace uniform oversized window grid with a recessed ground-level storefront/arcade rhythm, smaller upper-band windows, and a light stone coping cap (~0.3 m).

### 5. Site parts (2.5 / 25, OFF)
Split evenly across 10 clearly visible site parts (2.5 pts each):

| Site part | Score | Status | Concrete fix |
|---|---:|---|---|
| SE circular drop-off driveway loop (`ge-se.png`, `ge-top.png`) | 1.5 / 2.5 | CLOSE | Keep ~14 m outer loop; switch flat black asphalt to paved drive surface with concrete curb ring and ~6 m diameter raised planted center island |
| SE & NE diagonal buff/tan paved plaza (`ge-se.png`, `ge-top.png`, `sv-e.png`) | 0 / 2.5 | OFF | Replace front green lawn between tower/podium and West End Ave with warm buff/tan diagonal-striped paved plaza |
| NE tiered stone water fountain + jets (`ge-se.png`, `ge-top.png`, `sv-e.png`) | 0 / 2.5 | OFF | Add ~12 m x 6 m curved tiered light-stone fountain basin (~0.8 to 1.2 m wall height) with water surface and vertical jets on the NE plaza |
| NE curved retaining/seat walls, metal railings & steps (`sv-e.png`, `ge-se.png`) | 0 / 2.5 | OFF | Add curved concrete seat/retaining walls (~0.5 to 1.1 m tall), dark metal safety railings, and concrete plaza steps dropping toward 21st Ave |
| Flagpoles on NE plaza (`sv-e.png`, `ge-se.png`) | 0 / 2.5 | OFF | Add 2 white flagpoles (~12 to 14 m tall) along the NE plaza edge |
| Curved light-stone monument sign wall on West End Ave (`sv-s.png`) | 0 / 2.5 | OFF | Add ~8 m long, ~1.1 m tall curved light-stone monument wall along the West End Ave frontage edge |
| West End Ave wide driveway apron, curb cuts & sidewalks (`sv-s.png`, `ge-se.png`) | 0.5 / 2.5 | OFF | Replace thin dark paths with ~3 to 4 m wide buff concrete sidewalks, broad paved driveway apron, curb cuts, and crosswalk striping |
| NW surface parking lot, stalls, curbs & deck ramp (`ge-nw.png`, `ge-top.png`) | 0.5 / 2.5 | OFF | Add painted parking stalls, concrete wheel stops/curbs, low perimeter wall/fence, and the raised single-level concrete deck ramp edge along the NW boundary |
| SW service yard, retaining wall & loading enclosure (`ge-sw.png`, `ge-top.png`) | 0 / 2.5 | OFF | Add paved concrete service yard and ~2.0 m concrete retaining/screen wall between the SW brick wing, tower, and West End Methodist lot edge |
| Planter beds, low curbs, bollards, lamps & receptacles (`ge-se.png`, `sv-e.png`, `sv-s.png`) | 0 / 2.5 | OFF | Add mulched shrub planter beds with low curbs around the plaza/podium perimeter, bollards, and pedestrian lamp posts |

*Note:* The diagonal paved plaza, NE fountain, curved walls/railings, and flagpoles visually form the continuous SE/NE frontage plaza shared between Caterpillar and the adjacent 2100 West End building in `ge-se.png`, `ge-top.png`, and `sv-e.png`.

### 6. Colors and materials (4 / 10, OFF)
- **What is off:** Tower precast concrete is too yellowish-cream compared to the cooler neutral warm gray/off-white visible in `ge-ne.png`, `ge-se.png`, `ge-nw.png`, and `sv-s.png`. Curtain-wall glass is a flat muted mid-blue lacking dark aerial charcoal-blue depth and crisp sunlit sky-blue reflectivity/mullions (`sv-e.png`). Red-brown brick on the podium and SW wing reads too dark/chocolate-brown rather than warmer medium terracotta red-brown. Roof membrane colors are inverted/wrong on tower (cream vs charcoal) and SW wing (red-brown vs tan/buff).
- **Fix:** Shift precast to neutral cool-warm gray/off-white with subtle horizontal panel seams; deepen curtain-wall glass albedo/reflectivity with darker mullions; lighten/warm brick to medium red-brown with light limestone trim; apply charcoal tower roof and buff SW wing roof membranes.

### 7. No visible defects (4 / 5, CLOSE)
- **What matches:** Building sits grounded on terrain with no obvious floating blocks or severe z-fighting across the contact sheets.
- **Minor defects:** Odd flat light-beige rectangular panel flush on the bottom-right NE corner of the brick podium in `fit-caterpillar-photo2` (`sheet-caterpillar-4.png`) looks unfinished/clipped; NW rear tan entry vestibule box looks slightly flat/pinched against the podium wall (`fit-caterpillar-nw`). Flickering cannot be judged from static contact sheets.
- **Fix:** Remove/replace the clipped beige corner patch on the NE podium with the proper 1-story gray annex/glass corner wrap, and cleanly inset the darkened NW rear entry alcove.

## Unusable or partially obstructed reference angles
- **`sv-s.png` (`sheet-caterpillar-3.png`):** Partially blocked. A large tree canopy hides the right ~45 to 50 percent (NE half) of the tower and main podium facade. Still usable for the SW brick wing, upper SW tower edge, driveway apron, and foreground curved stone monument wall. **To unblock:** capture a Street View frame slightly west/southwest along West End Ave (past the tree) or a leaf-off angle directly opposite the circular drive.
- **`sv-e.png` (`sheet-caterpillar-4.png`):** Moderate sun glare/flare on the left edge washes out the flagpoles and softens the SE corner transition, though still usable for the NE tower curtain wall, NE podium glass corner, concrete annex, and foreground fountain plaza. **To unblock:** capture an overcast or afternoon Street View frame from 21st Ave.
- **`ge-ne.png` (`sheet-caterpillar-1.png`):** Adjacent white 2100 West End building obscures the lower NE podium base and plaza grade in the foreground. Usable for upper NE curtain wall and roof penthouse. **To unblock:** add a lower-angle capture from the NE plaza corner.
- **`ge-se.png`, `ge-sw.png`, `ge-nw.png`, `ge-top.png`:** Clear and usable. (Optional ground-level photos of the NW loading dock and SW service yard would sharpen wall-height and door details.)

## Ranked numeric fixes (by points recovered)

| Rank | Est. recovery | Target category | Concrete numeric fix |
|---:|---:|---|---|
| 1 | +9.0 pts | Site + Facade (podium & service/parking) | Add ~10 m x 3.5 m light-gray SE entry canopy; add ~6 m x 6 m 2-story NE corner glass wrap and 1-story gray annex stub; add painted stalls, wheel stops, low perimeter wall/fence, and raised concrete deck ramp edge on the NW parking lot; add paved SW service yard with ~2.0 m concrete screen/retaining wall. |
| 2 | +8.0 pts | Facade (SE & NW tower bays + sign) | Narrow SE center glass bay from ~55 percent to ~27 percent (~12 m wide), widen each flanking wing to ~16 m with 3 vertical window columns across 8 floors, and add centered dark `CATERPILLAR` parapet lettering (~14 m wide, ~1.8 to 2.2 m tall); add ~14 to 15 m central vertical dark glass curtain wall on the NW rear face flanked by 2 NE and 3 SW grouped window bays. |
| 3 | +8.0 pts | Heights + Silhouette | Raise tower top parapet ~4 to 6 m to ~42 to 44 m above grade (~3.5 to 3.8x the ~9.5 m podium height, keeping 8 tower stories), keep SW wing at ~6.5 to 7.0 m, add corner pier setbacks, and match the subtle SE/NW center recess. |
| 4 | +7.5 pts | Site parts (NE fountain plaza) | Add ~12 m x 6 m curved tiered light-stone fountain (~0.8 to 1.2 m basin wall, vertical jets), curved seat/retaining walls (~0.5 to 1.1 m tall) with dark metal railings, concrete plaza steps toward 21st Ave, and 2 white flagpoles (~12 to 14 m tall). |
| 5 | +7.0 pts | Roof shapes & colors | Recolor tower roof membrane to dark charcoal (`#2b2d30`), replace boxy cream penthouse with a ~22 m x 11 m x 4.2 m chamfered/stadium dark-gray enclosure with light coping and rooftop HVAC units inside an open well, recolor SW wing roof to light tan/buff, and recolor podium terrace roof to medium-dark gray. |
| 6 | +6.5 pts | Site parts (SE plaza & frontage) | Replace front lawn with warm buff/tan diagonal-paved plaza; add concrete curb ring (~14 m outer loop) and ~6 m raised planted island to SE circular drive; widen West End Ave concrete sidewalks/apron (~3 to 4 m) with curb cuts and crosswalk striping; add ~8 m x 1.1 m curved light-stone monument sign wall along West End Ave. |
| 7 | +6.0 pts | Colors & materials | Shift precast from yellowish-cream to neutral cool-warm gray/off-white with panel seams; deepen curtain-wall glass albedo/reflectivity with dark mullions; warm/lighten podium and SW wing brick to medium red-brown with ~0.3 to 0.4 m light limestone belt/coping trim. |
| 8 | +6.0 pts | Facade sides + Site details + Defects | Add ~1.5 to 2.0 m vertical mullion grid on NE curtain wall and intermediate piers on SW precast face; fix SW wing window tile (recessed ground arcade + smaller upper band + ~0.3 m coping); add shrub/mulch planters, bollards, and lamps; remove clipped beige NE podium corner panel and inset darkened ~6 m NW rear entry alcove. |

## Round 2 update (2026-12-22, not re-scored)
Narrowed the SE center reflective sky-blue curtain-wall bay to ~27 percent width flanked by neutral off-white precast ribbon-window wings, added the centered `CATERPILLAR` crown parapet sign, recolored the tower roof to dark charcoal (`catRoof`), the SW wing roof to light tan/buff (`catWingRoof`), and the podium terrace roof to medium-dark gray (`catPodiumRoof`), replaced the cream penthouse with a dark-charcoal stepped mechanical enclosure plus rooftop HVAC unit, added the SE entry canopy, buff front plaza pavement, circular drive planted island, limestone podium belt trim, NE tiered light-stone fountain, and two white flagpoles, and removed the extra NE corner annex stub. Kept USGS LiDAR heights (podium 14.7 m, tower 53.0 m, penthouse 58.0 m).

## Still open
- NW parking lot striping, wheel stops, perimeter wall/fence, and SW service yard screen wall.
- Curved geometry on the front drive curb ring and tiered fountain walls.
- Additional unobstructed street-level photos (tree blocks part of `sv-s.png`, sun glare on `sv-e.png`).
- Score remains 42/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
