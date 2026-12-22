# Building Fit Report: The Adelicia (`relation/9110352`)

- Slug: `adelicia`
- File reviewed: [fitAdelicia.ts](file:///home/vince/projects/VanderbiltSimulator/shared/fitAdelicia.ts) (`grid: 6.7`, `+u` ~ N, `+w` ~ E, `-u` ~ S toward Grand Ave, `-w` ~ W toward 20th Ave S)
- Sheets reviewed: [sheet-adelicia-1.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-adelicia-1.png), [sheet-adelicia-2.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-adelicia-2.png), [sheet-adelicia-3.png](file:///home/vince/projects/VanderbiltSimulator/tests/e2e/out/sheet-adelicia-3.png)
- Full-size images opened to resolve facade, site, and defect doubts: `data/reference/adelicia/ge-sw.png`, `data/reference/adelicia/ge-se.png`, `data/reference/adelicia/ge-nw.png`, `data/reference/adelicia/ge-ne.png`, `data/reference/adelicia/ge-top.png`, `data/reference/adelicia/sv-w.png`, and `tests/e2e/out/fit-adelicia-photo1-clean.png`
- USGS LiDAR reference heights: rotunda canopy top `26.1 m`, podium `21.3-21.7 m` with `24.3 m` bay piers, main tower `64.9-65.7 m`
- **Score: 56 / 100 (rubric-only)**
- Adjusted denominator: `100` (all 7 rubric categories are judgeable; specific occluded sub-zones are excluded from site-part splits and listed below)
- Pass bar: `90` (FAIL)

> This score is **rubric-only** and based on a single independent visual pass against `.claude/skills/building-fit/rubric.md`. No code edits, renders, tests, or builds were run.

## Summary Table

| Item | Max | Score | Status | Main gap |
|---|---:|---:|---|---|
| Plan and silhouette from above | 20 | 13 | CLOSE | Missing 4-story north parking podium wing (`ge-nw.png`); 3 solid 5-story front piers protrude above Grand Ave podium line |
| Heights within 10 percent | 15 | 14 | MATCH | Tower, podium, rotunda canopy, and penthouse match LiDAR within 1-2%; slight floor-density mismatch on tower and pier height extension |
| Roof shapes and colors | 10 | 7 | CLOSE | Missing curved west tower parapet coping; solid grey HVAC blocks instead of multi-unit condenser arrays; podium deck too cool/grey |
| Facade (scored per zone) | 15 | 5 | OFF | Generic horizontal-ribbon tower (~11 vs ~13 rows above podium); 3 full-height podium glass bays instead of 5 raised above floor 2; blank east podium; uniform rotunda windows |
| Site parts (12 visible parts) | 25 | 8 | OFF | 6 visible parts completely missing (rotunda fence/hedge, pool furniture/clubhouse, open deck pergolas, street trees/lamps/signs/bollards, SE garage door, curb cut) |
| Colors and materials | 10 | 6 | CLOSE | Glass muted/grey-green vs bright seafoam; single stone tone lacks warm limestone vs tan-brick connector split |
| No visible defects | 5 | 3 | CLOSE | Leftmost bronze awning reads as floating over solid wall/pickup truck in `fit-adelicia-photo1-clean.png`; 5th-floor window row clips podium coping on piers |
| **Total** | **100** | **56** | **FAIL** | **Rubric-only** |

## Item-by-Item Breakdown

### 1. Plan and silhouette from above: 13 / 20 (CLOSE)

- Matches well: curved west tower bow (`towerOutline`) matches `ge-top.png` and `ge-nw.png` closely; SW corner cylindrical rotunda and flared canopy sit in the right spot and radius; south Grand Ave podium setback (`u: [72.5, 90.2]` vs tower `u: [90.1, 119.7]`) matches overhead imagery.
- Gaps:
  - **Missing north parking podium wing** (`ge-nw.png`): a 4-story precast concrete garage podium projects roughly `5.5-6.0 m` north of the main tower face along the eastern ~65 m of the building (`u: [119.5, 125.5]`, `w: [462.0, 526.9]`, `eave: 21.5`). Currently the tower glass drops straight to `y0: 0` at `u = 119.7`.
  - **Protruding front-wall pier turrets**: the 3 projecting stone piers (`u: [72.4, 76.0]`, `eave: 24.3`) read as solid 5-story castle turrets jutting `2.8 m` above the flat Grand Ave podium roofline. On `ge-sw.png` and `ge-se.png`, the Grand Ave podium cornice runs flat at `~21.5 m`, and the `24.3 m` LiDAR hits belong to open trellis/pergola frames set on the pool terrace.
- Numeric fixes:
  - Add north podium volume: `{ u: [119.5, 125.5], w: [462.0, 526.9], y0: 0, eave: 21.5, roof: "flat", floors: 4, coping: true }`.
  - Lower the 3 Grand Ave pier projections from `eave: 24.3` to `eave: 21.5` and pull them nearly flush (`u: [72.2, 72.8]`), then model the `24.3 m` hits as open rooftop pergola frames on the pool deck (`u: [74.0, 77.5], y0: 21.5, h: 2.8`).

### 2. Heights within 10 percent: 14 / 15 (MATCH)

- Matches well (all within 1-2% of USGS LiDAR):
  - Main tower roof: `65.2 m` (LiDAR `64.9-65.7 m`).
  - Podium roof: `21.5 m` (LiDAR `21.3-21.7 m`).
  - Rotunda disc canopy top: `26.1 m` (`y0: 25.4, eave: 26.1`, LiDAR `26.1 m`).
  - Elevator core penthouse: `68.4 m` (`+3.2 m` above `TWR_H`), matches `ge-top.png` and `ge-sw.png` proportions.
  - Tower-to-podium ratio: `65.2 / 21.5 = 3.03x`, matching `ge-sw.png` and `ge-se.png`.
- Minor deduction (-1 pt): the 3 front piers run `2.8 m` above the podium cornice as solid wall volumes rather than deck pergolas, and the tower reads at ~11 visible window rows above the podium instead of ~13 rows (`16` total vs ~`17-18` total in `ge-sw.png` and `ge-se.png`).
- Numeric fix: keep `TWR_H = 65.2`, `POD_H = 21.5`, canopy `25.4..26.1`, and penthouse `68.4`; change tower `floors: 16` to `floors: 18` so ~12-13 rows sit above `y = 21.5`, and change pier `floors: 5` to `floors: 4`.

### 3. Roof shapes and colors: 7 / 10 (CLOSE)

- Matches well: flat roofs on tower, podium, and rotunda; circular canopy disc; central penthouse placement; 5 grouped HVAC banks (`w: 450..522.5`) match the 5-cluster layout in `ge-top.png`.
- Gaps:
  - **Missing curved west tower parapet coping**: `slabs` only places thick stone coping along `u: [89.8, 91.6]` (south), `u: [118.2, 120.0]` (north), and `w: [525.3, 527.2]` (east). On `fit-adelicia-nw` and `fit-adelicia-sw`, the curved west bow (`w: 438.8..459.8`) terminates raw against the grey roof membrane with no raised stone parapet frame.
  - **Solid smooth HVAC boxes**: the 5 `bakerMetal` slabs (`h: 1.8`, `u: [97.5, 113.5]`) read like solid rectangular blocks instead of dense multi-unit dark steel condenser arrays (`ge-top.png`, `ge-nw.png`).
  - **Penthouse cap & deck tones**: real penthouse has a darker grey/charcoal membrane cap; real podium terrace reads as warm beige/tan concrete pavers rather than the same cool grey `adeliciaRoof` used on the tower; real rotunda canopy has a subtle concentric rim lip/step.
- Numeric fixes:
  - Add a curved parapet ring following `towerOutline` west bow (`w: 438.8..459.8`), `1.4 m` wide, `y0: 64.7, h: 1.4`, tone `adeliciaStone`.
  - Split each of the 5 HVAC banks into 2-3 sub-banks (`h: 1.2..1.5`, recessed aisles `~1.0 m` wide) with a darker metallic/grille tone, and add a `0.25 m` dark roof cap slab atop the penthouse (`u: [98.2, 107.8], w: [478.2, 490.8], y0: 68.4`).
  - Add a `0.05 m` warm-beige concrete paver slab across the podium terrace deck (`u: [73.2, 90.0], w: [452.5, 526.2], y0: 21.5`) and a thin `0.25 m` stepped rim lip around the rotunda disc (`r: 7.3`, `y0: 26.05`).

### 4. Facade: 5 / 15 (OFF)

Scored separately per facade zone:

- **Zone A: Main tower glass curtain wall (S, N, curved W bow, E return) - 1.5 / 5 (OFF)**
  - Real (`ge-sw.png`, `ge-se.png`, `ge-nw.png`): ~13 rows visible above podium; bold precast stone vertical pilasters/fins every 2-3 bays separating tall recessed seafoam curtain-glass bays with crisp silver mullions, horizontal spandrel bands, balcony cutouts, and a stone-framed top-floor cornice band; curved west bow rests on a solid stone base transition at the NW corner.
  - Render: uniform horizontal-banded `adelicia_glass` wrapping all sides identically with ~11 visible rows above podium, zero intermediate vertical stone pilasters, no horizontal top-floor stone band, and no curved west corner coping/pier.
  - Numeric fix: change tower `floors: 16` to `floors: 18`; add `1.2-1.8 m` wide vertical `adeliciaStone` pilasters every `~14-16 m` along south (`u: [89.6, 90.4]`, `y0: 21.5, h: 44.2`) and north (`u: [119.3, 120.1]`, `y0: 21.5, h: 44.2`) faces plus a continuous horizontal stone band at `y0: 61.5, h: 0.9` and curved bow transition pier at `u: [116.0, 118.2], w: [458.0, 460.2]`.

- **Zone B: Grand Ave podium and brick connector (`-u`, floors 2-4) - 1.25 / 4 (OFF)**
  - Real (`ge-sw.png`, `ge-se.png`, `sv-w.png`): two distinct sub-zones: (1) a warmer tan brick/stone 3-bay connector east of the rotunda (`w: ~452.0..463.0`) with small square/vertical punched windows on floors 2-4, and (2) the main limestone podium (`w: ~463.0..526.8`) with **5 tall recessed seafoam glass bays** spanning **floors 2-4 (`y: 5.5..19.5`)** separated by limestone piers carrying stacked pairs of small dark windows (4 floors, stopping cleanly at `21.5 m`).
  - Render: only **3 tall glass bays** (`w: 460..469.5`, `476.5..490.5`, `497.5..512.0`), running down to `y0: 0` instead of starting at floor 2, with generic single-window punched piers jutting to `24.3 m` (`floors: 5`). Missing the tan brick connector tone/bay rhythm.
  - Numeric fix: replace the 3 full-height glass bays with 5 bays at `u: [72.2, 73.0], y0: 5.5, eave: 19.5` placed at `w: [466.5, 474.5]`, `[478.5, 486.5]`, `[490.5, 498.5]`, `[502.5, 510.5]`, `[514.5, 522.5]`; reserve `w: [452.0, 463.0]` as a warmer tan punched-window connector (`bayWidth: 3.6`, `floors: 4`, no tall glass curtain); set intervening piers to `floors: 4, eave: 21.5`.

- **Zone C: SW corner rotunda (`circleRing`, 4 floors + colonnade) - 1.75 / 3 (CLOSE)**
  - Real (`sv-w.png`, `ge-sw.png`): ground floor has a recessed dark glazed storefront under a curved flat awning (`y ~ 4.3 m`); floor 2 has low wide horizontal punched windows directly under a heavy rounded stone cornice/stringcourse (`y ~ 8.5 m`); floors 3-4 have narrower tall vertical punched windows; top is an 8-column open colonnade under the `26.1 m` disc canopy.
  - Render (`fit-adelicia-photo1-clean.png`): drum, 8-column colonnade, and 4-floor count match well, but applies one uniform oversized rectangular window tile identically across all 4 floors with no recessed storefront, no curved awning, no floor-2 horizontal windows, and no floor-2/3 cornice band.
  - Numeric fix: add a `0.4 m` proud stone ring cornice band around `r: 6.7` at `y0: 8.8, h: 0.65` and a thin crown ring at `y0: 21.6, h: 0.45`; switch floor 1 (`y0: 0, h: 4.3`) to recessed dark storefront glazing (`r: 6.2`) under a curved awning disc (`r: 7.6, y0: 4.3, h: 0.28`, tone `adeliciaBronze`); use a dedicated low-window/paired-window facade tile for floors 2-4.

- **Zone D: Ground floor storefronts, east podium return, and north garage base - 0.5 / 3 (OFF)**
  - Real (`sv-w.png`, `ge-sw.png`, `ge-se.png`, `ge-nw.png`): Grand Ave ground floor has rusticated stone entry portals, glazed lobby entries with tie-rod bronze awnings, corner street signage, and a wide light-grey roll-up **parking garage door** at the SE corner (`w: ~515..522, y: 0..3.8`); the **north half of the east podium wall** (`u: ~90..125, w: 526.8`) has a multi-bay open/screened **4-story parking garage grid** (only the south `u: ~72.5..90` portion is blank precast); the missing **north podium** (`ge-nw.png`) has ~7 open/screened garage bays.
  - Render: glass bays crash straight to `y0: 0` with no stone base portal framing; `adelicia_plain` covers the entire east podium return; SE garage door and north podium garage grid are absent.
  - Numeric fix: raise the 5 south glass bays to `y0: 5.5` and place recessed ground-floor lobby glazing + stone piers (`y0: 0..4.5`) below bays 1-4; add a recessed SE roll-up garage door (`u: [72.4, 72.9], w: [515.0, 522.0], y0: 0, h: 3.8`, light-grey metal); replace blank `adelicia_plain` on the east podium north of `u = 90.2` with a 4-tier open/screened garage bay facade spanning `u: [90.2, 125.5]`, `w: [526.4, 527.0]`, and apply the same garage facade along the new north podium (`u: [125.0, 125.6]`).

### 5. Site parts: 8 / 25 (OFF)

12 distinct site parts are clearly visible in the usable reference views (`ge-sw.png`, `ge-se.png`, `ge-top.png`, `sv-w.png`). At `25 / 12 = 2.083` points each:

| # | Visible site part | Share | Notes |
|---|---|---:|---|
| 1 | Grand Ave & 20th Ave S sidewalk aprons | 1.0 | Present, placed, and sized (`u: [66.5, 73.0]`, `w: [433.5, 439.5]`) |
| 2 | 4th-floor rectangular swimming pool | 1.0 | Present, placed, sized (`5.5 x 26.5 m`, `villagePool`) |
| 3 | 4th-floor pool terrace deck surface | 0.5 | Right elevation (`21.5 m`), but cool grey roof tone instead of warm concrete pavers with pool coping |
| 4 | Pool terrace perimeter guardrail | 0.5 | Only south solid stone coping (`u: [72.4, 73.2], h: 0.9` above deck); missing east/west/north rails and glass/metal fence |
| 5 | Pool terrace planter beds & ornamental trees | 0.5 | Two flat `ivy` slabs (`h: 0.55`) undersized vs full east/west landscaped gardens; missing stone curbs and trees |
| 6 | Ground-floor bronze entrance awnings | 0.5 | 3 slabs on Grand Ave, but missing tie rods/brackets, missing curved rotunda awning and connector awning, leftmost spans solid wall |
| 7 | SE corner roll-up parking garage door | 0.0 | Missing |
| 8 | Street curb + driveway apron / garage curb cut | 0.0 | Missing |
| 9 | SW rotunda perimeter iron fence + low hedge/retaining border | 0.0 | Missing (prominent in `sv-w.png`) |
| 10 | Poolside loungers, umbrellas & central glazed clubhouse overhang | 0.0 | Missing (prominent in `ge-sw.png`, `ge-se.png`, `ge-top.png`) |
| 11 | 3 open rooftop trellis/pergola cabana frames (`24.3 m`) | 0.0 | Modeled as solid 5-story front-wall piers instead of open deck pergolas |
| 12 | Street trees, ground-level planter beds, streetlamps, signs & bollards | 0.0 | Missing (only flat sidewalk and road verge in `fit-adelicia-photo1-clean.png`) |

Subtotal: `(4.0 / 12) * 25 = 8.33`, rounded to **8 / 25**.

Note: north-side ground-level site parts (trees, curbs, entries) are occluded in `ge-nw.png` and `ge-ne.png` and are excluded from this denominator.

Concrete numeric fixes for missing/partial site parts:
- Replace the 3 solid `24.3 m` front piers with 3 open bronze/grey pergola frames on the pool terrace (`u: [74.0, 77.5]`, centered near `w: 473.0`, `491.5`, `510.0`, `y0: 21.5, h: 2.8`, corner posts `0.25 m` square + slatted beam tops).
- Add a `1.1 m` tall glass/metal guardrail along the north, east, west, and south terrace edges (`y0: 21.5, h: 1.1`, thin posts every `2.0 m`) and expand west/east planter beds (`w: [452.5, 470.5]` and `[507.0, 524.5]`, `h: 0.7` stone curbs + low shrubs/small trees).
- Add pool deck rows of white sun loungers (`~10` north side at `u: 85.2..87.2`, `~6` south side at `u: 76.8..78.3`, `w: 478..505`) plus a central glazed clubhouse overhang against the tower wall (`u: [87.5, 90.2], w: [484.0, 496.0], y0: 21.5, h: 4.0`).
- Add curved iron fence (`h: 1.0`, `r: 8.6`) + low hedge strip (`h: 0.8`, `r: 7.7`) wrapping the SW rotunda (`u: 71.5..85.5, w: 437.5..452.0`), plus curved rotunda awning (`r: 7.6, y0: 4.3, h: 0.28`) and repositioned Grand Ave awnings aligned strictly over the 4 pedestrian entries with `0.06 m` angled tie rods.
- Add SE garage door (`w: [515.0, 522.0], y0: 0, h: 3.8`) with a `7.0 m` wide concrete driveway curb cut connecting across `u: [66.5, 73.0]`, plus raised `0.15 m` curb edging along Grand Ave and 20th Ave S, streetlamp poles every `~20 m`, and corner street-sign pole at `(70.0, 437.0)`.

### 6. Colors and materials: 6 / 10 (CLOSE)

- Matches well: turquoise pool (`villagePool`) and dark bronze awning hue (`adeliciaBronze`).
- Gaps:
  - `adelicia_glass` reads slightly muted/grey-green compared to the crisp, bright reflective seafoam blue-green glazing and bright silver mullions seen in `ge-sw.png` and `ge-se.png`.
  - Single cool greyish-beige/taupe stone (`adeliciaStone`) is used everywhere; `sv-w.png` and `ge-sw.png` clearly show a **warm pale cream limestone** main podium/tower frame paired with a **distinctly warmer tan-brown brick/stone tone** on the rotunda and west connector (`w: 452..463`).
  - `bakerMetal` HVAC slabs look too smooth and light grey; real rooftop condenser arrays read as darker textured charcoal-steel equipment.
  - `adeliciaRoof` reads slightly too cool/grey on the 4th-floor pool terrace pavers compared to warm beige concrete.
- Numeric fixes: shift `adelicia_glass` tint brighter/cooler toward seafoam blue-green (`+10-15%` saturation/luminance) with brighter grey-silver mullions; split `adeliciaStone` into a warmer cream limestone for the main podium/tower frame and a darker warm tan-ochre (`~12%` warmer/darker) for the rotunda and `w: [452.0, 463.0]` connector; darken HVAC bank material toward speckled charcoal steel.

### 7. No visible defects: 3 / 5 (CLOSE)

- **Floating-looking bronze awning (`fit-adelicia-photo1-clean.png`)**: the leftmost Grand Ave awning (`u: [70.6, 72.6], w: [454.0, 468.0], y0: 4.5, h: 0.35`) is technically embedded `0.1 m` into the `u = 72.5` wall, but cantilevers `1.9 m` out over the road/sidewalk with no brackets, rods, or columns, and spans across a solid wall bay (`w: 454..460`). From street level it visually reads as a floating dark horizontal bar directly above the pickup truck.
- **Clipped 5th-floor window row on protruding piers**: because the 3 front piers (`eave: 24.3`) use `floors: 5`, a partial row of dark windows straddles and clips behind the `21.5..22.4 m` podium coping line (visible in `fit-adelicia-photo1-clean.png`).
- Minor note: slight shadow stair-stepping/aliasing on the 20-segment rotunda drum (acceptable for low-poly game budget).
- Numeric fixes: attach angled bronze tie rods (`0.06 m` square) from every awning outer edge back to the wall at `y = 5.6 m` and align awnings strictly with doorway bays; set piers to `floors: 4, eave: 21.5`.

## Ranked Fixes by Points Recovered

| Rank | Fix (with `grid: 6.7` coords/heights) | Est. pts recovered | Categories improved |
|---:|---|---:|---|
| 1 | **Add missing 4-story north parking podium wing + open east/north garage bays**: add podium `{ u: [119.5, 125.5], w: [462.0, 526.9], y0: 0, eave: 21.5, floors: 4, coping: true }` with 7-8 open/screened garage bays; replace blank `adelicia_plain` on the north half of the east podium (`u: [90.2, 125.5], w: [526.4, 527.0]`) with a 4-tier garage bay grid (keep `u: [72.5, 90.2]` solid); add SE roll-up garage door (`w: [515.0, 522.0], y0: 0, h: 3.8`) + driveway curb cut. | **+8 to +10** | Plan, Facade (Zone D), Site parts |
| 2 | **Rebuild Grand Ave podium bay rhythm & replace 3 solid pier turrets with open deck pergolas**: keep `w: [452.0, 463.0]` as a 3-bay warmer tan brick/stone punched connector; place **5** tall glass bays at `u: [72.2, 73.0], y0: 5.5, eave: 19.5` (`w: 466.5..474.5, 478.5..486.5, 490.5..498.5, 502.5..510.5, 514.5..522.5`); lower the 3 solid piers from `24.3 m` to `21.5 m`, `floors: 4`, flush (`u: [72.2, 72.8]`); add 3 open rooftop pergola frames on the deck (`u: [74.0, 77.5], y0: 21.5, h: 2.8`). | **+7 to +9** | Plan, Site parts, Facade (Zone B), Defects, Heights |
| 3 | **Populate visible site parts (pool deck & streetscape)**: add `1.1 m` glass/metal perimeter guardrail on all 4 terrace edges; expand west/east raised planters (`w: [452.5, 470.5]` & `[507.0, 524.5]`, `0.7 m` curbs + shrubs/trees); add ~16 sun loungers + central glazed clubhouse overhang (`u: [87.5, 90.2], w: [484.0, 496.0], y0: 21.5, h: 4.0`); add SW rotunda iron fence (`r: 8.6, h: 1.0`) + hedge (`r: 7.7, h: 0.8`); add `0.15 m` road curbs, streetlamps (~20 m spacing), and corner sign post. | **+7 to +8** | Site parts |
| 4 | **Articulate main tower curtain wall, curved west parapet, and floor count**: set tower `floors: 16` -> `18`; add `1.2-1.8 m` vertical `adeliciaStone` pilasters every `~14-16 m` on S/N faces (`y0: 21.5, h: 44.2`), top horizontal stone band (`y0: 61.5, h: 0.9`), curved west bow parapet ring (`1.4 m` wide, `y0: 64.7, h: 1.4`), and brighten `adelicia_glass` toward reflective seafoam blue-green. | **+5 to +6** | Facade (Zone A), Roofs, Colors, Heights |
| 5 | **Refine rotunda, awnings, rooftop HVAC, and material split**: add floor-1 recessed dark storefront (`r: 6.2, y0: 0..4.3`), curved rotunda awning (`r: 7.6, y0: 4.3, h: 0.28`), proud floor-2/3 stone cornice (`r: 6.7, y0: 8.8, h: 0.65`), low floor-2 / tall floors 3-4 window grouping, tie rods (`0.06 m`) + entry alignment on Grand Ave awnings, warm-vs-tan stone split, warm terrace pavers, dark penthouse cap (`y0: 68.4`), and split 5 HVAC slabs into dense darker condenser arrays (`h: 1.2..1.5`). | **+5 to +6** | Facade (Zone C), Roofs, Colors, Defects |

Applying all 5 ranked fix groups would plausibly recover ~32-39 points (putting the building around **88-95 / 100**, near or above the 90 pass bar).

## Unusable / Partially Obscured Reference Angles

- **`ge-nw.png` (partially obscured)**: Google Maps place popup card ("UM FOUNDATION / DEVELOPMENT FUND TWKC") covers the right side of the frame (partially hiding the SW rotunda base, Grand Ave corner, and adjacent buildings). Additionally, dense street trees obscure the entire ground floor of the north facade and curved NW corner base. **Capture to unblock**: re-capture `ge-nw.png` with the place card dismissed (press `X`), plus a winter/leaf-off Street View angle along Division St looking south at the north podium base.
- **`ge-ne.png` (partially obscured)**: a tall neighboring building in the foreground blocks the lower half of the east face, the NE base corner, and the eastern north-side podium edge. **Capture to unblock**: closer elevated Google Earth orbit positioned northeast of the neighboring tower (or straight north looking south along the alley/Division St) plus a ground-level Street View on 19th Ave S / alley east of the building.
- **North side streetscape & ground-floor entries (unusable)**: no Street View image exists for the north side (Division St) or east service setback. **Capture to unblock**: add `sv-n.png` (Division St facing south/SW) and `sv-e.png` (east alley / 19th Ave S facing west) to verify north garage openings, curbs, entries, bollards, and east historic-house setback.
- **Grand Ave east/SE ground floor (`sv-w.png` distance)**: `sv-w.png` is taken from west of 20th Ave S, making the far-east storefronts, signage, and SE garage door small and foreshortened. **Capture to unblock**: add `sv-s.png` directly across Grand Ave near the middle of the block facing north, plus `sv-se.png` near the SE parking garage door.

## Round 2 update (2026-12-22, not re-scored)
Added the missing 4-storey north parking podium wing (`u: [119.5, 125.5]`), open/screened garage deck bays across the north wing and north half of the east podium return, and the SE roll-up garage door. Rebuilt the Grand Ave podium rhythm with 5 tall recessed glass bays (`y0: 5.5..19.5 m`), lowered the solid piers flush to 21.5 m, and moved the 24.3 m LiDAR hits onto 3 open rooftop pergola frames along the pool deck. Added the 1.1 m perimeter guardrail around all 4 terrace edges, warm stone deck pavers (`adeliciaDeck`), expanded west/east raised planters, 14 poolside sun loungers, central glazed clubhouse overhang, SW rotunda curved awning, iron fence arc, and perimeter hedge. Articulated the main tower to 18 floors with brighter seafoam glass, vertical stone pilasters every ~15 m, top horizontal stone band, smooth curved west bow parapet ring, darker penthouse cap, and darker multi-unit HVAC banks. Lowered and anchored Grand Ave entrance awnings with diagonal tie rods to stop the floating appearance.

## Still open
- Dedicated warmer tan-ochre facade texture split between the rotunda/connector and cream limestone podium bays.
- Street lamps (~20 m spacing), road curbs, corner sign post, and clean `ge-nw.png` / `ge-ne.png` / `sv-n.png` / `sv-e.png` captures.
- Score remains 56/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
