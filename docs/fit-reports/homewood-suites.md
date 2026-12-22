# Building Fit Report: Homewood Suites by Hilton Nashville Vanderbilt

- **OSM ID:** `way/662260823`
- **Slug:** `homewood-suites`
- **Massing file:** `shared/fitHomewoodSuites.ts` (`grid: 58`: `+u` ENE along West End Ave, `+w` SSE toward West End Ave, `-w` NNW toward Elliston Pl)
- **LiDAR reference:** USGS CHM (wings 25.2-25.8 m, NE corner 25.3-26.1 m, rear center cap 26.5 m)
- **Contact sheets reviewed:** `tests/e2e/out/sheet-homewood-suites-{1,2,3}.png`, plus full-size verification on `data/reference/homewood-suites/{ge-ne,ge-se,ge-sw,ge-top,sv-se}.png` and `tests/e2e/out/fit-homewood-suites-{ne,se,sw,nw,top,photo1}-clean.png`
- **Score note:** This score is **rubric-only** (evaluated strictly against `.claude/skills/building-fit/rubric.md`, without modifying code or running renders, tests, or builds).

## Total Score

- **Earned:** **44.5 / 95.0** (adjusted denominator excluding 5.0 unjudgeable points from `ge-nw.png`)
- **Normalized:** **46.8 / 100** (rubric pass bar: 90+)
- **Result:** **FAIL**

| Item | Max | Excluded | Adj. Max | Earned | Rating |
|---|---:|---:|---:|---:|---|
| Plan and silhouette from above | 20 | 0 | 20.0 | 11.0 | CLOSE |
| Heights within 10 percent | 15 | 0 | 15.0 | 14.0 | MATCH |
| Roof shapes and colors | 10 | 0 | 10.0 | 6.0 | CLOSE |
| Facade (6 zones at 2.5 pts; NW rear excluded) | 15 | 2.5 | 12.5 | 3.75 | OFF |
| Site parts (10 parts at 2.5 pts; NW rear edge excluded) | 25 | 2.5 | 22.5 | 3.75 | OFF |
| Colors and materials | 10 | 0 | 10.0 | 5.0 | CLOSE |
| No visible defects | 5 | 0 | 5.0 | 1.0 | OFF |
| **Total** | **100** | **5.0** | **95.0** | **44.5** | **FAIL** |

## Unusable Reference Angles

- **`ge-nw.png` (unusable):** Captured a Google Maps photo gallery overlay for **Rothschild College** instead of Homewood Suites. Because of this, two sub-items are marked **could not judge** and excluded from the denominator:
  1. Facade zone: NW rear exterior elevation facing Elliston Place, lower floors, base course, doors, and rear window bays (2.5 pts excluded).
  2. Site parts: NW rear Elliston Place frontage edge, sidewalk/curb transition, service doors, planters, or retaining wall (2.5 pts excluded).
- **Capture needed to unblock:** A clean Google Earth 3D oblique shot from the northwest (`ge-nw.png` re-capture looking SE across Elliston Place and 25th Ave N toward the rear chamfered corner, at roughly the same ~260 m camera distance as `ge-ne.png` and `ge-sw.png`) plus a Google Street View shot along Elliston Place looking south/east at the rear base wall and service entry.

## Item-by-Item Breakdown

### 1. Plan and silhouette from above: CLOSE (11.0 / 20)
The U-shape orientation, `grid: 58` alignment, main wing widths, and West End Ave setback match `ge-top.png` and `ge-se.png` (NE wing reaching ~1 m closer to West End at `w = -162.2` vs SW wing `w = -163.2`). However, four major plan differences hurt the silhouette:
- **Missing 45-degree chamfered NW rear corner** hugging Elliston Place (`ge-top.png`, `ge-ne.png`): the render meets the SW wing (`u: [-377.3, -359.7]`) and rear bar (`w: [-223.1, -200.2]`) with a sharp boxy 90-degree step.
- **Missing faceted/chamfered upper NE corner** above the curved 2-story podium (`ge-ne.png`, `ge-top.png`): the upper 6 stories form an angled prow facing Elliston Pl / 24th Ave N, not a sharp rectangle (`u: [-326.2, -304.8], w: [-218.0, -162.2]`).
- **Oversized inner courtyard tower:** `courtTower` (`u: -343.0..-325.8, w: -200.2..-181.9`, ~11 m x 14 m) consumes far too much of the motor court. In `ge-top.png` and `ge-se.png`, the real angled tower is much narrower (~6-7 m x 9 m) and tucked tightly into the NE inner corner.
- **Boxy 1-story NE courtyard podium:** The lobby/retail extension (`u: [-334.0, -325.8], w: [-176.5, -162.8]`) should have a concave curved inner edge facing the courtyard driveway (`ge-se.png`).

**Fix:** Replace the orthogonal NW rear junction with a chamfered polygon connecting `(-377.3, -200.0)` to `(-355.0, -223.1)`, chamfer the upper NE corner (`u: [-326.2, -304.8], w: [-218.0, -204.0]`) at ~45 deg to echo the curved podium, shrink `courtTower` to ~7 m x 9 m tucked inside `u: [-335.5, -326.0], w: [-202.0, -191.5]`, and give the NE 1-story podium a curved inner-courtyard edge.

### 2. Heights within 10 percent: MATCH (14.0 / 15)
All primary wing heights match USGS LiDAR within 2%: SW wing `25.6 m` (LiDAR 25.2-25.8 m), rear center bar `25.4 m` (LiDAR 25.2-25.8 m), NE wing `25.5 m` (LiDAR 25.2-25.8 m), NE corner cap `26.1 m` / ridge `26.2 m` (LiDAR 25.3-26.1 m), curved NE podium `8.6 m`, ground base `5.4 m`. Relative heights between projecting West End bays (`26.0 m` SW, `26.3 m` NE) and courtyard tower (`26.2 m`) match `sv-se.png`.
- Minor deduction (-1.0): Rear center hip cap (`y0: 25.0, eave: 26.5, ridge: 0.5`) peaks at `27.0 m` (+0.5 m above the 26.5 m LiDAR cap).

**Fix:** Lower the rear center cap bump (`u: [-360.0, -344.0], w: [-218.5, -214.0]`) to `y0: 25.2, eave: 26.0, ridge: 0.5` so the peak lands at `26.5 m`.

### 3. Roof shapes and colors: CLOSE (6.0 / 10)
The flat membrane deck concept with raised perimeter parapets matches `ge-top.png`. Deductions:
- **Erroneous gable roof on NE corner:** The real NE corner roof (`ge-ne.png`, `ge-top.png`) is a multi-level flat membrane roof, not a pitched gable. The gable volume `{ u: [-319.0, -308.0], w: [-207.0, -189.0], y0: H_FRIEZE, eave: 25.3, roof: "gable", ridge: 0.9 }` sits below `H_MAIN = 25.5` and pierces diagonally through the roof deck.
- **Wrong roof color:** Real TPO membrane roofs in `ge-top.png`, `ge-ne.png`, and `ge-se.png` are bright crisp off-white (`#e8e8e6`), whereas `homewoodRoof` reads as warm dull beige-grey barely contrasting with the coping.
- **Bulkheads / mechanical units:** Real roof has a distinct raised white elevator penthouse right above the angled courtyard tower (`ge-ne.png`, `ge-top.png`) and clustered low HVAC curbs rather than oversized cream cubes placed symmetrically in open roof areas.

**Fix:** Replace the NE corner gable volume with a flat `26.1 m` cap (`coping: true`), lighten `homewoodRoof` to bright off-white (`#e8e7e3`), add a ~2.6 m tall elevator penthouse above `courtTower` (top ~`28.8 m`, matching `ge-ne.png`), and cluster low HVAC units (0.8-1.4 m tall) matching `ge-top.png`.

### 4. Facade: OFF (3.75 / 12.5 judgeable; 2.5 excluded)
Scored per facade zone (6 zones at 2.5 pts each; NW rear elevation excluded due to `ge-nw.png`):

| Zone | Rating | Earned / Max | Main Issue |
|---|---|---:|---|
| West End projecting bays (SW & NE) | OFF | 0.5 / 2.5 | 6 floors rendered vs **7 real** (1 base + 5 brick + 1 top cream); oversized square curtain-wall grid instead of 3 narrow vertical recessed bays with pilasters; missing **arched lunette top windows** on flanking brick piers (`sv-se.png`); missing limestone base wrapping up to Floor 3 on NE corners |
| Brick mid-sections (SW, NE, rear courtyard) | OFF | 1.0 / 2.5 | **4 brick rows** rendered vs **5 real** (`sv-se.png`, `ge-ne.png`); tiny square punched windows with no sills/lintels/cream pilasters instead of tall vertical windows (approx 1:1.7 aspect) in paired bays; missing solid **blank brick shear wall** on SW wing West End-facing corner (`ge-sw.png`) |
| Ground podium & curved NE colonnade | CLOSE | 1.25 / 2.5 | Curved 2-story corner podium is present at right height (`8.6 m`), but lacks lower-level **arched arcade openings** (`ge-ne.png`) and horizontal stringcourse; West End NE retail base lacks sage-tinted storefront glass with bronze mullions and paired doors (`sv-se.png`); SW corner lacks recessed **garage/loading opening** (`ge-sw.png`) |
| Inner courtyard angled tower | OFF | 0.5 / 2.5 | Generic oversized square grid wraps all faces instead of the narrow 2-column vertical curtain-wall slot with arched top window flanked by crisp cream pilasters (`ge-se.png`, `ge-sw.png`) |
| Signage, lettering & small fixtures | OFF | 0.5 / 2.5 | All 3 `HOMEWOOD SUITES by Hilton` signs are placed in roughly the right zones, but SW and NE signs render as nearly blank pale rectangles with tiny unreadable specks, and the courtyard tower sign clips sideways inside the wall. Wall sconces/lanterns along the West End storefront piers are absent |
| NW rear Elliston Pl elevation (lower floors) | COULD NOT JUDGE | excluded (2.5) | Blocked by Rothschild College overlay in `ge-nw.png` |

**Fix:** Split the brick mid-body (`y0: 5.4` to `eave: 21.0`) into **5 floors** (total building **7 floors**: 1 base + 5 brick + 1 cream). Create distinct facade tiles for: (a) `homewood_brick` with tall vertical ~1.2 x 2.0 m windows, light sills/lintels, and cream vertical pilasters every 2 bays; (b) `homewood_bay` for West End projecting pavilions with 3 tall narrow recessed window columns and **arched top-floor windows** on the flanking brick piers; (c) `homewood_colonnade` with an arched ground arcade on the curved NE corner; and (d) blank terracotta brick shear panel on the SW corner face. Fix all 3 sign placements and font contrast (`bg: "#ebe5d8"`, bold `#2a433d` text filling ~80% height, offset 0.25 m clear of walls; enlarge SW and NE signs to `7.5 x 2.4 m`; mount courtyard tower sign flat on the front SW-facing parapet face of the resized tower).

### 5. Site parts: OFF (3.75 / 22.5 judgeable; 2.5 excluded)
Split evenly across 10 site parts at 2.5 pts each (1 rear Elliston edge part excluded due to `ge-nw.png`):

| Site part | Rating | Earned / Max | Notes |
|---|---|---:|---|
| 1. Terracotta brick motor court | CLOSE | 1.5 / 2.5 | Present at `u: [-360, -326], w: [-200.5, -162.5]` with good tone, but a dark OSM asphalt loop clips straight across it and narrows the West End driveway apron |
| 2. Central oval planter island | OFF | 0.0 / 2.5 | Defined at `u: [-346, -339], w: [-176.5, -170.5], h: 0.45`, but completely hidden/buried under the road loop and canopy slab; missing stone curb ring, 4 corner shrub beds, and central monument/ornament (`ge-top.png`, `ge-se.png`) |
| 3. Porte-cochere canopy | OFF | 0.5 / 2.5 | Flat beige slab (`turn: -25`, `u: [-345, -332.5], w: [-184.5, -171.5]`) jutting sideways off the NE tower with **no columns**. Real canopy (`ge-top.png`, `ge-se.png`) is a **curved barrel-vault taupe fabric awning** projecting straight SSE (`turn: 0`) from the rear-center lobby (`u: [-348, -337], w: [-200.5, -182.5]`) |
| 4. Raised NE West End patio terrace & railing | OFF | 0.0 / 2.5 | Missing the ~1.0 m raised concrete/limestone terrace with stone piers, dark balustrades, steps, and seating in front of the NE 1-story wing left of the lobby (`sv-se.png`) |
| 5. Perimeter sidewalks & curbs | CLOSE | 1.75 / 2.5 | Sidewalks exist along West End and 24th Ave N, but courtyard apron curb is broken by the black road loop and Elliston corner grass separates the curved podium from the curb |
| 6. Street & courtyard tree pits / hedges | OFF | 0.0 / 2.5 | Missing 3 bordered mulch tree pits with dark evergreen shrubs along West End Ave (`sv-se.png`), courtyard entry trees, and curved NE corner shrubs (`ge-ne.png`) |
| 7. Courtyard perimeter curbing & ramps | OFF | 0.0 / 2.5 | Missing curved dark stone/brick perimeter curbing around the motor court drive and accessible ramps at the West End sidewalk junction (`ge-se.png`) |
| 8. SW corner loading apron & retaining wall | OFF | 0.0 / 2.5 | Missing ~8 m wide paved brick/concrete apron extending SW of `u = -377.3` along West End Ave with low concrete retaining wall next to the adjacent lot (`ge-sw.png`) |
| 9. Bollards, streetlamps, signs & receptacles | OFF | 0.0 / 2.5 | Missing dark West End lamp posts, parking/entry signposts beside the patio, and courtyard bollards (`sv-se.png`, `ge-se.png`) |
| 10. NW rear Elliston Pl site edge | COULD NOT JUDGE | excluded (2.5) | Blocked by Rothschild College overlay in `ge-nw.png` |

**Fix:** Suppress/mask the black OSM service road loop inside `u: [-360, -326], w: [-200.5, -162.5]` (or raise courtyard brick paving cleanly above it with curbing). Rebuild the central island centered at `u: -343.0, w: -179.0` (~8 m x 7 m oval, `y0: 0, h: 0.45`, light stone curb rim, 4 shrub beds, central feature). Re-center and straighten the porte-cochere canopy to `u: [-348.0, -337.0], w: [-200.5, -182.5], y0: 4.8, turn: 0` with an arched taupe fabric profile and 4 corner support columns down to `y0: 0`. Add the ~14 m x 5 m raised limestone patio terrace (`y0: 0, h: 1.0`) with stone piers and 1.0 m balustrade along `u: [-340, -326], w: [-169, -163]` in front of the NE lobby (`sv-se.png`). Add 3 mulch tree pits (`2.2 x 1.8 m`) along West End Ave, an ~8 m SW paved apron with a 1.0 m retaining wall (`u: [-385.5, -377.3], w: [-200, -163]`), perimeter courtyard curbing, bollards, and lamp posts.

### 6. Colors and materials: CLOSE (5.0 / 10)
The overall two-tone brick-and-cream hotel scheme and terracotta courtyard pavers are recognizable, but values are noticeably off against `sv-se.png`, `ge-ne.png`, and `ge-top.png`:
- Brick is too dark and brownish instead of warm salmon-terracotta red (target ~`#bf6f57`).
- Limestone trim (`homewoodCream`) reads as muted khaki/tan rather than crisp pale ivory (target ~`#e6dfd1`).
- Flat roof (`homewoodRoof`) is warm beige-grey rather than bright off-white TPO membrane (target ~`#e8e7e3`).
- Window glass is flat matte grey-green instead of cool reflective blue-grey upper glazing and sage-tinted ground storefront glass with bronze mullions.

**Fix:** Shift `homewood_brick` wall tone brighter/warmer toward `#bf6f57`, brighten `homewoodCream` to `#e6dfd1`, lighten `homewoodRoof` to `#e8e7e3`, add reflective blue-grey upper glass tint and sage-green storefront glazing, and change the porte-cochere canopy material to muted taupe fabric (`#a89d8b`).

### 7. No visible defects: OFF (1.0 / 5)
Solid main wing grounding earns 1 point, but multiple visible defects remain across the clean renders:
1. **Heavy diagonal z-fighting on the NE wing roof** (`ne`, `se`, `nw`, `top`): gable volume `u: [-319, -308], w: [-207, -189], eave: 25.3, ridge: 0.9` clashes with flat `25.5 m` deck.
2. **Clipped courtyard tower sign** (`photo1`, `se`): `HOMEWOOD SUITES` sign (`u: -332.5, w: -183.5, turn: -28`) intersects the angled corner of `courtTower`.
3. **Unreadable/blank sign lettering** (`ne`, `sw`): SW and NE signs render as faint pale rectangles with illegible specks.
4. **Black road loop clipping the courtyard brick, planter island, and canopy zone** (`se`, `top`).
5. **Floating porte-cochere canopy slab** (`se`, `photo1`, `top`): no support columns underneath and collides into the courtyard tower side.
6. **Rear center cap hip seam artifact** (`nw`): dark sliver along the rear coping where `y0: 25.0` hip overlaps `25.4 m` roof/coping.

**Fix:** Remove the NE corner gable (use a flat `26.1 m` cap), offset and re-render all 3 sign panels cleanly outside their host walls with bold high-contrast text, mask the courtyard OSM road loop, add 4 vertical columns under the repositioned arched canopy, and align the rear center cap base at `y0: 25.4` inside the coping boundary.

## Concrete Numeric Fixes Ranked by Points Recovered

| Rank | Fix (grid 58 coords) | Est. Points Recovered | Category |
|---:|---|---:|---|
| 1 | Rebuild **site parts** inside the courtyard & West End frontage: suppress black road loop in `u: [-360, -326], w: [-200.5, -162.5]`; rebuild oval island at `u: -343, w: -179` (8 x 7 m, curb + 4 shrub beds); reposition arched taupe canopy to `u: [-348, -337], w: [-200.5, -182.5], y0: 4.8, turn: 0` with 4 columns; add NE raised terrace/balustrade (`u: [-340, -326], w: [-169, -163], h: 1.0`), 3 West End tree pits, ~8 m SW paved apron + retaining wall (`u: [-385.5, -377.3]`), courtyard curbing, bollards & lamps | **+16.0** | Site parts (+1.5 from Defects) |
| 2 | Rebuild **facade zones & floor count**: change brick mid-body (`y0: 5.4..21.0`) from **4 to 5 floors** (7 total); add tall vertical bay windows (~1.2 x 2.0 m) with sills/lintels & cream pilasters, 3-column West End bay pavilions with **arched top-floor windows** on flanking piers, arched lower arcade on curved NE podium, sage storefront glass on NE base, narrow 2-column vertical curtain wall on `courtTower`, SW blank brick shear corner, and SW loading opening | **+7.5** | Facade |
| 3 | Fix **plan chamfers & tower scale**: chamfer NW rear corner (`(-377.3, -200.0)` to `(-355.0, -223.1)`) along Elliston Pl, chamfer upper NE corner (`u: [-326.2, -304.8], w: [-218.0, -204.0]`), shrink `courtTower` to ~7 x 9 m inside `u: [-335.5, -326.0], w: [-202.0, -191.5]`, and curve the inner edge of the 1-story NE podium (`u: [-334.0, -325.8]`) | **+7.5** | Plan & silhouette |
| 4 | Fix **colors, materials & roof brightness**: warm brick to `#bf6f57`, brighten `homewoodCream` to `#e6dfd1`, brighten `homewoodRoof` to `#e8e7e3`, add reflective blue-grey upper glass / sage ground glass, taupe canopy `#a89d8b`; replace erroneous NE gable with flat `26.1 m` cap + add `2.6 m` elevator penthouse on `courtTower` + clustered low HVAC curbs | **+7.5** | Colors (+4.0), Roof (+3.5) |
| 5 | Fix **remaining defects & signage**: eliminate NE roof z-fighting (from gable removal), re-seat rear center hip cap (`y0: 25.4, eave: 26.0, ridge: 0.5` to hit 26.5 m LiDAR), fix all 3 `HOMEWOOD SUITES by Hilton` signs (`bg: "#ebe5d8"`, bold `#2a433d` text, +0.25 m offset clear of walls, SW/NE enlarged to `7.5 x 2.4 m`, tower sign flush on SW parapet face) | **+5.0** | Defects (+3.0), Facade signs (+1.0), Heights (+1.0) |

*Note:* Applying all 5 fix groups targets ~`88-90 / 95` (~`92-94 / 100`), clearing the 90 pass bar once `ge-nw.png` is also re-captured cleanly to verify the NW rear corner.

## Round 2 update (2026-12-22, not re-scored)
Increased the brick mid-body from 4 to 5 floors (7 total: 1 base, 5 brick, 1 cream frieze), removed the overlapping NE corner gable that caused diagonal roof z-fighting in favor of a flat 26.1 m cap, re-seated the rear center hip cap to 25.4..26.5 m, shrunk and tucked the courtyard stair tower (~7 x 9 m) with a 2.6 m elevator penthouse, repositioned the taupe porte-cochere canopy (`homewoodCanopy`) with 4 columns at the inner NE motor court edge, rebuilt the raised central oval planter island with curb and shrubs, added the raised NE West End patio terrace with perimeter balustrade, added the SW blank brick shear wall, loading opening, paved apron, retaining wall curb, tree pits, and courtyard bollards, chamfered the NW rear corner along Elliston Pl, warmed brick/cream/TPO palette tones, and enlarged/offset all three `HOMEWOOD SUITES` signs.

## Still open
- The black OSM road loop drawn by the world road layer still passes across the courtyard motor court.
- Arched top-floor corner windows, arched lower arcade on the curved NE corner podium, and fine masonry pilasters remain simplified in the repeating tile.
- Valid NW Elliston Pl Google Earth capture (without the Rothschild College gallery overlay) to inspect the rear elevation and sidewalk edge.
- Score remains 44.5/95.0 (46.8/100 normalized, round 1, rubric-only); round 2 fixes were applied and not re-scored.
