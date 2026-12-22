# Aertson Midtown (`way/558056308`) Fit Validation Report

- Building: Aertson Midtown (`way/558056308`)
- Date: 2026-12-22
- Contact sheets reviewed: `tests/e2e/out/sheet-aertson-midtown-1.png`, `sheet-aertson-midtown-2.png`, `sheet-aertson-midtown-3.png`
- Score type: **Rubric-only** (scored once from the contact sheets against `.claude/skills/building-fit/rubric.md`; no code edited, no renders/tests/build run)
- **Total: 36 / 100** (all rubric items judgeable; denominator = 100; pass bar = 90)

## Rubric Table

| Item | Max | Score | Status | Summary |
|---|---:|---:|---|---|
| Plan and silhouette from above | 20 | 11 | CLOSE | Tall tower L-shape and curving mid-rise orientation match `ge-se`/`ge-sw`/`ge-nw`, but missing 5-story west pool-deck podium, rear east connector wing, corner gable peaks, and courtyard notches; mid-rise wing renders as a simplified flat gray block in `fit-aertson-midtown-top`. |
| Heights within 10 percent | 15 | 9 | CLOSE | Mid-rise 5-floor brick base matches `sv-w.png` (ground + 4 brick rows). Tall tower is ~2 stories short (~15 floors vs ~17 floors in `ge-nw`/`ge-se`, ratio ~1.5x vs ~1.9x). Missing 5-story west podium (~17 m). Center mid-rise notch runs ~0.5-1 story tall with dark attic band and boxy penthouse. |
| Roof shapes and colors | 10 | 2 | OFF | All real roofs are bright white/light gray TPO packed with HVAC units, penthouses, and a tower corner pergola trellis. Render roofs are flat pure black/charcoal with only one small plain tower box, zero HVAC, zero trellis, zero gabled pediments, and zero pool. |
| Facade | 15 | 5 | OFF | Per-zone scoring below: generic uniform small square punched window grid across every zone (tower, cream upper wing, red-brick base, SW blank wall). Missing sills/lintels, pane grouping, balconies on upper cream floors, white crown cornices, louvered garage openings, and retail awnings/signage. |
| Site parts | 25 | 3 | OFF | Split evenly across 8 visible site parts (3.125 pts each; exact sum 2.75 / 25, rounded to 3): wide storefront sidewalk partial (1.25), curb minimal (0.5), covered storefront route partial (1.0), pool deck terrace/fence missing (0), north garage entry ramp/retaining wall missing (0), east courtyard patio/terrace missing (0), bollards/signs missing (0), street lamps/receptacles missing (0). |
| Colors and materials | 10 | 4 | OFF | Red-brick base and cream stucco hues are in the right ballpark, but tall tower is warm beige instead of crisp cool white/light gray precast, roofs are black instead of white TPO, mid-rise top wraps in continuous dark charcoal instead of cream stucco with vertical dark accent bays, and glass/pool water materials are missing or flat. |
| No visible defects | 5 | 2 | OFF | Grounding along 21st Ave S looks clean with no floating geometry, but in `fit-aertson-midtown-top` the entire mid-rise wing renders as a flat featureless medium-gray slab without roof, parapet, or bays (part that should render and does not), and the missing 5-story podium leaves bare white horizontal strips exposed inside the tower/wing gap in `fit-aertson-midtown-nw`. |

## Facade Breakdown by Zone (15 pts total)

| Zone | Max | Score | Status | Notes |
|---|---:|---:|---|---|
| Tall north/east tower | 3.75 | 1.0 | OFF | Warm cream beige with generic small square punched grid instead of cool white/light gray precast with tall grouped dark glass curtain-wall bays, recessed vertical balconies, and upper east mechanical louver bay (`ge-ne`, `ge-se`, `ge-nw`). |
| Mid-rise upper cream/stucco wing | 3.75 | 1.0 | OFF | Generic square punched grid with no sills/lintels/pane grouping, no recessed/projecting balconies on cream floors, continuous dark charcoal top band replacing white crown molding and triangular gabled pediments, and missing alternating charcoal vertical accent bays (`sv-w`, `ge-nw`, `ge-sw`). |
| Mid-rise lower red-brick base and SW wall | 3.75 | 1.5 | OFF | Correct 4 brick floors above retail and red-brick hue, with thin dark balcony ledges on the SW-facing bay in `photo1`, but generic square punched windows without stone lintels/sills, no pale cornice band capping floor 5, no dark horizontal louvered garage openings, and a full window grid placed over the mostly blank SW terracotta party wall (`ge-sw`). |
| Ground-floor retail storefront | 3.75 | 1.5 | OFF | Height and continuous dark storefront ribbon are roughly right, but flat uniform gray glazing lacks stone/concrete pilasters, recessed corner doors, tenant signage (e.g., round pink logo sign), individual flat dark retail awnings, and exterior wall fixtures (`sv-w`, `ge-nw`). |

## Ranked Numeric Fixes (by Points Recovered)

1. **Site parts (+22 pts max; 3 to 25)**
   - Add the **5-story west podium rooftop pool deck terrace** (~22 m x 16 m at y = 17 m) between the tall tower and mid-rise wing, with a recessed **~10 m x 5 m blue swimming pool**, paved deck, and **~1.2 m perimeter glass/metal fence** (`ge-nw`, `ge-top`).
   - Expand the **21st Ave S concrete storefront sidewalk/plaza** from thin strips/grass (seen directly in front of retail in `photo1`) to a continuous **~4.5-6.0 m wide concrete plaza** along the **~95 m curving west frontage**, edged by a **~0.15 m raised concrete curb** (`sv-w`, `ge-nw`).
   - Replace the oversized white-columned colonnade (`nw`) / flat gray ledge (`photo1`) with **individual flat dark-metal retail awnings** projecting **~2.0 m** at y = **4.2-4.8 m** over storefront bays (`sv-w`, `ge-nw`).
   - Add **4 dark-gray traffic signal mast arms** (~6.5 m poles, ~8-10 m arms) at the 21st Ave S intersection, **8-10 pedestrian street lamps** (~4.0 m tall), **12-16 sidewalk bollards** (~0.9 m tall), **4 trash receptacles** (~1.0 m tall), and curb sign posts (`sv-w`).
   - Add the **north-side covered parking garage entry ramp and ~1.2 m retaining wall/railing** along the north podium edge (`ge-nw`, `ge-ne`) and the **rear east courtyard patio/terrace** between the tower and mid-rise wing (`ge-se`).

2. **Facade (+10 pts max; 5 to 15)**
   - **Tall tower**: Replace the small square punched grid with **tall vertical grouped dark glass curtain-wall bays** (~2.6-2.8 m tall panes grouped 2-3 wide), recessed corner balconies with **~1.1 m dark railings**, and an upper-east **~12 m x 6 m dark mechanical louver bay** (`ge-ne`, `ge-se`, `ge-nw`).
   - **Mid-rise upper cream wing**: Replace generic squares with **paired rectangular windows** (~1.6 m x 2.0 m) framed by **~0.15 m pale stone sills and lintels**, add **vertical stacks of recessed/projecting balconies** (~1.5 m deep, **~1.1 m dark railings**) across all 4 upper cream floors, remove the continuous dark charcoal top floor band, add **~0.5 m projecting white crown cornices**, and add **alternating dark charcoal vertical accent bays** (`sv-w`, `ge-nw`).
   - **Mid-rise red-brick base and SW wall**: Keep 4 brick floors above retail, add pale stone sills/lintels and a **~0.4 m pale stone cornice band capping Floor 5** (~17.5 m), upgrade thin flat dark ledges to **~1.1 m balcony railings**, change the **SW red-brick party wall** (`ge-sw`) from a full window grid to a **mostly blank terracotta-brick wall** with a small corner "A" mark, and add **horizontal dark louvered garage openings** on the SW lower side.
   - **Ground-floor storefront**: Add pale stone/concrete pilasters every **~6-8 m**, recessed corner entrance doors at the inner bend, tenant signage (including round pink accent sign), and wall lanterns/sconces (`sv-w`).

3. **Plan and silhouette from above (+9 pts max; 11 to 20)**
   - Add the **~22 m x 16 m, 5-story (~17 m) west podium** bridging the tower's west side to the mid-rise wing (`ge-nw`, `ge-top`).
   - Add the **~18 m x 10 m, 4-5 story (~15-17 m) white rear connector wing** wrapping south-west from the tower's east/south base to enclose the inner U-notch courtyard (`ge-se`).
   - Carve **~2-4 m deep east/west courtyard notches and projecting bays** into the mid-rise wing to match `ge-top.png`, pull the **SW red-brick bay** flush beneath its upper cream wing instead of stepping forward as a separate flat-roofed box (`ge-sw`), and add **3-4 gabled corner pediment projections** (**~2.0-2.5 m tall** above eave) along 21st Ave S (`sv-w`, `ge-nw`, `ge-sw`).

4. **Roof shapes and colors (+8 pts max; 2 to 10)**
   - Recolor **all roof membranes** (tower, mid-rise wing, podiums) from dark charcoal/black (`~#2a2a2e`) to **bright white / very light gray TPO** (`~#e6e8ea`).
   - Populate the tower and mid-rise roofs with **clustered white HVAC units, vents, ~3.5-4.5 m tall elevator penthouses**, and perimeter safety railings (`ge-ne`, `ge-nw`, `ge-se`, `ge-top`).
   - Add the **open white steel/concrete corner pergola trellis frame** (~10 m x 8 m, **~3.5 m tall**) atop the tall tower's NW corner (`ge-ne`, `ge-nw`, `ge-top`).
   - Add **3-4 pitched/gabled triangular cornice caps** (**~2.0-2.5 m rise**) crowning mid-rise wing corner bays along 21st Ave S (`sv-w`, `ge-nw`, `ge-sw`).

5. **Heights within 10 percent (+6 pts max; 9 to 15)**
   - Raise the **tall north/east tower** by **~2 stories (~6-8 m)**, from ~15 stories (~48-50 m) to **~17 stories (~55-58 m)** so its height ratio to the mid-rise wing matches `ge-sw.png` and `ge-nw.png` (~1.9x).
   - Add the missing **5-story west podium (~17 m tall)** supporting the rooftop pool deck (currently 0 m).
   - Lower the **mid-rise wing center notch** by **~0.5-1 floor (~2-3 m)** (remove the extra dark charcoal attic band and tall plain center penthouse) so the main eave sits at **~8-9 stories (~28-31 m)** beneath the ~2.0-2.5 m gabled pediment peaks (`sv-w`, `ge-sw`).

6. **Colors and materials (+6 pts max; 4 to 10)**
   - Recolor the **tall north/east tower** from warm beige/cream to **cool crisp off-white / light gray precast concrete** (`~#dcdedf` to `#e8eaec`) (`ge-se`, `ge-ne`, `ge-nw`).
   - Warm and brighten the **red-brown brick** toward **terracotta red-brick** (matching `sv-w`, `ge-sw`), especially on the SW blank wall.
   - Change **all roof surfaces** from black/charcoal to **light gray/white TPO**.
   - Remove the continuous dark charcoal upper floor wrap on the mid-rise wing; use **cream/tan stucco** with localized **dark charcoal vertical accent bays** and dark metal railings/frames (`sv-w`, `ge-nw`).
   - Add subtle **reflective dark blue-gray glass tint** on windows/storefronts and **bright blue water material** for the rooftop pool.

7. **No visible defects (+3 pts max; 2 to 5)**
   - Fix the **top-down render (`fit-aertson-midtown-top`)** so the entire **mid-rise wing along 21st Ave S** renders its actual custom massing, courtyard notches, parapet, and roof detail instead of falling back to a flat featureless medium-gray block.
   - Close the bare exposed inner white horizontal strips in the tower/mid-rise gap seen in `fit-aertson-midtown-nw` by modeling the connecting 5-story west podium/pool deck.

## Reference Angle Usability

None of the 6 reference captures were unusable:
- `ge-ne.png`: Usable. Minor Google Earth toast popup in top-left corner sits over distant Law School/Bishop's Common and does not block Aertson.
- `ge-se.png`: Usable. Clear view of the east/rear facade, tall white tower, rear connector wing, and curving mid-rise wing.
- `ge-sw.png`: Usable. Clear view of the SW red-brick party wall, louvered base area, and mid-rise curve.
- `ge-nw.png`: Usable. Clear view of the tall tower, NW corner pergola trellis, 5-story west podium, blue rooftop pool deck, and curving 21st Ave S facade.
- `ge-top.png`: Usable. Clear overhead reference of footprint notches, pool deck, and white mechanical roofs. (The issue is on the **render** side, where `fit-aertson-midtown-top` shows the mid-rise wing as a flat gray slab.)
- `sv-w.png`: Usable. Clear Jan 2025 Street View straight into the main 21st Ave S storefront curve.

### Additional captures that would unblock hidden details
- **East/rear street-level view** (from 20th Ave S / alley side behind the tower and near Disciples Divinity House) to judge the ground-level rear courtyard, patio, trash/loading zone, and east tower base.
- **Grand Ave / north-edge street-level view** of the 5-story tower podium and parking garage entry ramp/retaining wall.
- **Close-up street-level view along the SW corner on 21st Ave S** to measure the exact dark louvered garage openings and blank red-brick wall sign.
- **Updated top-down render without the flat gray proxy fallback** on the mid-rise wing so its roof plan and courtyard notches can be verified directly against `ge-top.png`.

## Round 2 update (2026-12-22, not re-scored)
Grounded the overhanging SW cream corner gable tower down to the podium (`y0: 5.8`), switched all roofs to bright off-white/light gray TPO (`aertsonRoof`), replaced the continuous charcoal upper band with warm cream facade and dark vertical accent bays, added the 5-story west podium pool deck (17.5 m) with bright blue pool and perimeter railing, added individual dark-metal retail awnings, white rooftop HVAC units, elevator penthouses, rear east connector wing, and a flush concrete storefront plaza along 21st Ave S.

## Still open
- Traffic signal mast arms, street lamps, bollards, receptacles, and retail tenant signage along 21st Ave S.
- North garage entry ramp retaining wall and rear east courtyard patio details.
- Additional street-level photos of the Grand Ave north face and east rear alley.
- Score remains 36/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
