# Building fit validation: Kimpton Aertson Hotel (`way/558056309`)

**Score: 28 / 100 (FAIL, pass bar is 90)**

This score is **rubric-only**, judged once from the contact sheets (`sheet-kimpton-aertson-1.png`, `sheet-kimpton-aertson-2.png`, `sheet-kimpton-aertson-3.png`) against `.claude/skills/building-fit/rubric.md`. Two full-size clean renders (`fit-kimpton-aertson-sw-clean.png` and `fit-kimpton-aertson-photo1-clean.png`) were opened only to verify the SW balcony slab defects, storefront canopy attachment, and exact floor counts. No `plans.md` file was provided for this run.

All 7 rubric categories were judgeable (denominator: 100). Street-level bollards/receptacles and ownership of the adjacent SW brick podium and rooftop pool deck were too ambiguous to score reliably and were excluded from the site-parts split (see notes below).

## Rubric table

| Item | Max | Score | Status | Summary |
|---|---|---|---|---|
| Plan and silhouette from above | 20 | 8 | OFF | Rough L footprint in the right place, but the 6-story NE podium, slender NW corner tower silhouette, pergola overhang, and stepped setbacks are missing or merged into blunt slabs. |
| Heights within 10 percent | 15 | 4 | OFF | Main wings render at 13 floors (~42-43 m) vs ~17 floors (~56 m) in photos (~24% short); NE/Broadway podium box renders at 1 story (~5 m) vs 6 stories (~20-22 m). |
| Roof shapes and colors | 10 | 2 | OFF | Flat roofs match, and the lower SW step-down is white, but all upper roofs are dark charcoal instead of bright white, HVAC units are absent, and the NW slatted pergola is missing. |
| Facade | 15 | 3 | OFF | Generic single-pane square punched window grids replace paired tall windows, dark stacked Juliet balcony bays, the blank SE lower podium wall, and ground-floor doors/signage/awnings across every zone. |
| Site parts | 25 | 6 | OFF | Split across 6 clearly visible site parts (1.5 / 6 = 25%): grass meets the storefront instead of a wide sidewalk apron, zero street trees, no NE podium terrace, no SE service alley. |
| Colors and materials | 10 | 3 | OFF | Main tower walls are warm tan/beige instead of bright cool off-white, NW tower core is brownish instead of cool slate-gray, and upper roofs are black instead of white. |
| No visible defects | 5 | 2 | OFF | Four bare floating white slabs jut from the SW dark glass bay, center white pilaster clips straight into the unsupported entry canopy, two brown props sit stranded on grass, and the SW white podium clips tightly against the neighbor. |
| **Total** | **100** | **28** | **FAIL** | **Rubric-only score; denominator is 100.** |

## Per-item breakdown

### 1. Plan and silhouette from above: OFF (8 / 20)
- **What matches:** The core L-shaped corner massing is oriented along Broadway/21st Ave S with the lower white-roofed step-down positioned on the SW/south side.
- **What is off:** The 6-story NE/Broadway podium wing visible in `ge-ne.png`, `ge-nw.png`, `sv-nw.png`, and `ge-top.png` is replaced by a tiny 1-story dark storefront box in the notch, while the rear wing merges into an overly thick equal-height L-block. The slender NW corner tower silhouette and its cantilevered pergola overhang are lost. The lower SW white-roofed wing lacks the stepped notches seen in `ge-top.png`.
- **Numeric fix:** Separate the merged L-block into a slender NW corner tower (~14 m x 18 m with a 3-4 m NW cantilevered pergola overhang), a recessed 6-story NE podium wing (~16 m x 20 m) filling the NE corner notch, a distinct SE main wing (~20 m x 30 m), and carve a ~4 m x 8 m setback notch into the SW step-down roof.

### 2. Heights within 10 percent: OFF (4 / 15)
- **Real heights (counted from photos):** Main NW corner tower and SE wing are ~17 floors (~56 m to parapet, ~59 m to the NW pergola crown), verified by counting ~12 upper window floors above the ~5-floor blank podium wall in `ge-se.png` and ~11 floors above the ~6-story Broadway datum in `ge-nw.png`. The NE/Broadway corner podium wing is 6 stories (~20-22 m, ground storefront plus 5 upper window rows in `sv-nw.png`). The SW step-down matches roughly ~4-5 stories (~15-17 m).
- **Render heights:** Both main wings render at 13 floors (1 tall ground storefront plus 12 upper window rows, ~42-43 m, verified in `fit-kimpton-aertson-photo1-clean.png` and `fit-kimpton-aertson-sw-clean.png`), which is ~23-25% too short. The NE front corner box is only 1 story (~4-5 m) instead of 6 stories (~20-22 m), ~75-80% too short.
- **Numeric fix:** Raise the NW corner tower and SE main wing from 13 floors (~42-43 m) to 17 floors (~56 m parapet, ~59 m pergola crown), and raise the NE/Broadway podium wing from 1 story (~5 m) to 6 stories (~20-22 m).

### 3. Roof shapes and colors: OFF (2 / 10)
- **What matches:** Flat roof typology matches all wings, and the lower SW step-down roof is light/white.
- **What is off:** Every main upper roof and the 1-story NE box roof is pitch-dark charcoal/black instead of bright white/light gray membrane (`ge-top.png`, `ge-se.png`, `ge-sw.png`). Zero HVAC equipment units appear anywhere, whereas `ge-top.png` shows dense grouped white/light-gray rooftop mechanical banks. Only one plain hollow parapet box sits on the NE arm. The open white slatted pergola cantilever atop the NW corner tower and the NE podium terrace railing are completely missing.
- **Numeric fix:** Change upper tower and podium roof membranes from dark charcoal to bright off-white/light gray (`#d8dadd`), remove the single hollow NE parapet box, add ~12-18 grouped light-gray HVAC units (0.8-2.0 m tall) matching `ge-top.png`, add the open white slatted NW pergola (~10 m x 12 m extending ~3 m past the NW face at ~59 m height), and add a ~1.1 m railing/parapet around the NE podium terrace.

### 4. Facade: OFF (3 / 15)
Scored separately per facade zone:
- **SE main white tower wing (`ge-se.png`, `ge-sw.png`): OFF (0.5 / 3).** Real facade is bright off-white with tall narrow paired windows, dark mullions, stacked dark Juliet balcony bays, and a mostly blank ~5-floor lower podium wall. Render uses warm beige walls with a uniform single-pane square punched grid down to the base.
- **NW slender corner tower (`ge-nw.png`, `sv-nw.png`, `ge-ne.png`): OFF (1 / 3).** Pale vertical corner pilasters are present, but the core is filled with a uniform square punched grid instead of paired tall windows and dark metal spandrels, lacks the ~6th-floor horizontal cornice band, misses the small wall-mounted emblem/logo above the lower band, and has 12 upper window rows instead of ~16.
- **NE/Broadway mid-rise podium wing (`sv-nw.png`, `ge-nw.png`, `ge-ne.png`): OFF (0 / 3).** Real 6-story cream/light-gray wing with paired rectangular windows and projecting cornice is replaced by a 1-story glass box below a 13-story beige punched wall.
- **SW rear/alley facade (`ge-sw.png` upper half vs `fit-kimpton-aertson-sw-clean.png`): OFF (0.5 / 3).** Real upper facade is bright white with tall grouped dark window bays and black vertical balcony stacks. Render uses a beige square grid next to a dark glass strip with 4 bare projecting white horizontal slabs.
- **Ground floor storefront and fixtures (`sv-nw.png`, `ge-nw.png` vs `photo1`): OFF (0.5 / 3).** Dark mullioned glass bays exist, but the render lacks framed entrance doors, storefront awnings, signage/lettering bands, and wall sconces/lanterns.
- **Numeric fix:** Replace generic square punched grids with zone-specific window tiles: tall paired windows (~1.8 m x 2.6 m) with dark bronze mullions and recessed spandrels on the NW tower and NE podium; grouped narrow windows plus ~2.4 m wide stacked dark Juliet balcony bays (with 1.1 m railings) on SE/SW white wings; blank lower ~5-floor SE podium wall; ~6th-floor cornice band (at ~20 m) on the NW tower; and framed entry doors, signage band, sconces, and small lower-tower emblem fixture on the ~4.5 m ground floor.

### 5. Site parts: OFF (6 / 25)
Split evenly across the 6 site parts clearly visible in the photos (1.5 / 6 = 25%, 6.25 rounded to 6):
1. **Paved Broadway/NE sidewalk apron and curb (`sv-nw.png`, `ge-nw.png`): Partial (0.5 / 1).** Grass runs directly up against the storefront base in `photo1` instead of a wide continuous concrete apron meeting the building wall.
2. **Covered entry canopy/overhang route (`sv-nw.png`, `ge-nw.png`): Partial (0.5 / 1).** One bare thin gray horizontal slab projects on the right storefront edge with no fascia, supports, or framed entry door underneath.
3. **Street trees and NE/Broadway planter beds (`sv-nw.png`, `ge-ne.png`, `ge-top.png`): Missing (0 / 1).** Mature street trees wrap the NE/east side and line Broadway in photos; render has zero street trees near the building and only 3 tiny shrub blobs.
4. **Corner crosswalk, curb ramps, and lighting poles (`sv-nw.png`): Partial (0.5 / 1).** Crosswalk paint and 2 thin bare sign poles are present, but pedestrian signals, street lamps, and crisp corner curb aprons are absent.
5. **6th-floor NE podium terrace deck and railing (`ge-ne.png`, `ge-nw.png`): Missing (0 / 1).** Entire 6-story podium and rooftop terrace are absent.
6. **SE rear paved service alley and curb (`ge-se.png`): Missing (0 / 1).** No paved alley or curbed separation wraps the SE podium base behind the neighboring buildings.

*Excluded from split (ambiguous/unjudgeable from sheets):*
- Street-level bollards and trash receptacles (`sv-nw.png` is too backlit/blurry at curb level to confirm counts).
- SW brick podium and blue rooftop swimming pool deck (`ge-top.png`, `ge-nw.png`): physically attached to the hotel tower, but rendered inside the neighboring parcel; confirm OSM boundary for `way/558056309` before modeling or scoring.
- **Numeric fix:** Extend a continuous ~4.5 m wide concrete sidewalk apron flush to the NW/NE storefront base (removing the grass gap), add ~8-12 mature street trees (8-12 m tall) along the NE/east edge and Broadway tree wells, add the ~6th-floor NE podium terrace deck with ~1.1 m perimeter railing, give the entry canopy ~2.5 m depth with ~0.4 m fascia and supports, and pave a ~6 m wide curbed service alley along the SE podium base.

### 6. Colors and materials: OFF (3 / 10)
- **What matches:** Pale concrete corner pilasters and dark-tinted storefront glazing are reasonably close in tone.
- **What is off:** Main SE/SW tower walls are warm tan/beige instead of bright cool off-white stucco/concrete (`ge-se.png`, `ge-sw.png`). The NW corner tower recessed core is flat brownish-gray instead of cool medium-dark slate-gray with dark bronze mullions. All upper roofs are black/charcoal instead of bright white membrane.
- **Numeric fix:** Shift SE/SW tower walls to bright cool off-white (`#e8e8e6`), NW tower recessed core/spandrels to cool medium-dark gray (`#5a6066`) with pale concrete pilasters (`#d8d7d3`), upper roof membranes to bright light gray/white (`#d8dadd`), and window frames to dark charcoal (`#232629`).

### 7. No visible defects: OFF (2 / 5)
- **Defects found:**
  1. `fit-kimpton-aertson-sw-clean.png`: Four bare flat white horizontal slabs protrude across the dark SW glass strip without railings, doors, or side depth, stopping harshly against adjacent walls.
  2. `fit-kimpton-aertson-sw-clean.png`: The white lower podium roof box presses/clips straight against the adjacent dark-gray building with no clean seam or alley gap; the far-left vertical white corner strip also sticks out asymmetrically past the SW dark edge.
  3. `fit-kimpton-aertson-photo1-clean.png`: The center vertical white pilaster runs straight down into the flat horizontal entry canopy slab, which lacks supports, tie-rods, and fascia depth; two tiny white pixel specks show inside the left ground-floor glass bay.
  4. `fit-kimpton-aertson-photo1-clean.png`: Two small brown box props (receptacle/mailbox meshes) sit stranded on the grass margin off the sidewalk.
- **Numeric fix:** Replace the 4 bare ~1.2 m projecting SW slabs with framed recessed balconies (1.1 m dark railings and door frames), stop the vertical white pilasters cleanly at the ~4.5 m ground-floor cornice line so they do not clip into the canopy, give the canopy ~0.4 m fascia depth with supports/tie-rods, add ~1 m clearance or a clean party-wall trim seam between the SW white podium and adjacent dark building, and move the two stranded brown props onto the paved sidewalk.

## Ranked numeric fixes (by points recovered)

1. **Site parts (+19 pts: 6 to 25):** Add a continuous ~4.5 m concrete sidewalk apron flush to the NW/NE storefront base, place ~8-12 mature street trees (8-12 m tall) along the NE/east edge and Broadway tree wells, add the ~6th-floor NE podium terrace deck with ~1.1 m railing, give the entry canopy ~2.5 m depth with ~0.4 m fascia and supports, and pave a ~6 m wide curbed SE service alley.
2. **Plan and silhouette from above (+12 pts: 8 to 20):** Split the merged L-block into a slender NW corner tower (~14 m x 18 m with 3-4 m NW cantilevered pergola overhang), a recessed 6-story NE podium wing (~16 m x 20 m) in the NE corner notch, a distinct SE main wing (~20 m x 30 m), and a ~4 m x 8 m setback notch in the SW white step-down.
3. **Facade (+12 pts: 3 to 15):** Replace all generic square punched grids with zone-specific tiles: paired tall windows (~1.8 m x 2.6 m) with dark mullions and spandrels on the NW tower and NE podium, grouped narrow windows and ~2.4 m wide stacked dark Juliet balcony bays (1.1 m railings) on SE/SW white wings, a blank ~5-floor lower SE podium wall, a ~6th-floor cornice band (20 m) on the NW tower, and framed entry doors, signage band, sconces, and small lower-tower emblem fixture on the ~4.5 m ground floor.
4. **Heights within 10 percent (+11 pts: 4 to 15):** Raise the NW corner tower and SE main wing from 13 floors (~42-43 m) to 17 floors (~56 m parapet, ~59 m pergola crown), and raise the NE/Broadway podium wing from 1 story (~5 m) to 6 stories (~20-22 m).
5. **Roof shapes and colors (+8 pts: 2 to 10):** Recolor upper tower and podium roofs to bright off-white/light gray (`#d8dadd`), remove the single hollow NE parapet box, add ~12-18 light-gray HVAC units (0.8-2.0 m tall) grouped per `ge-top.png`, add the open white slatted NW pergola (~10 m x 12 m at ~59 m), and add a ~1.1 m perimeter railing on the NE podium terrace.
6. **Colors and materials (+7 pts: 3 to 10):** Recolor SE/SW main walls to bright cool off-white (`#e8e8e6`), NW tower recessed core/spandrels to cool medium-dark gray (`#5a6066`) with crisp pilasters (`#d8d7d3`), upper roofs to bright light gray/white (`#d8dadd`), and window frames to dark charcoal (`#232629`).
7. **No visible defects (+3 pts: 2 to 5):** Replace the 4 bare ~1.2 m SW white slabs with framed recessed balconies (1.1 m railings), terminate white vertical pilasters at the ~4.5 m ground cornice line above the canopy, add ~0.4 m fascia and supports to the canopy, add ~1 m clearance or clean party-wall trim against the adjacent SW dark building, and move the two stranded brown props from grass onto the sidewalk.

## Unusable or degraded reference angles

- **`ge-sw.png` (partially unusable):** Neighboring beige/gray apartment building blocks the lower ~60% of the hotel, hiding the ground floor, lower podium walls, and SW alley edge. Unblock with a higher-angle SW aerial/drone capture closer to the gap north of the apartment block, or a ground-level alley shot looking NE.
- **`ge-ne.png` (degraded):** Google Earth UI overlay ("Dismiss") covers the top-left corner, and deep shadow plus mature trees obscure the NE ground floor and lower podium entries. Unblock with a clean midday sunlit NE aerial capture (UI dismissed) and a Street View frame from the NE intersection corner.
- **`sv-nw.png` (degraded):** Strong sun glare washes out the upper right corner of the slender tower, Google Maps UI cards cover the far left edge, and curb-level details (bollards, trash receptacles, door frames, awning depth) are blurry. Unblock with an overcast/diffused-light Street View capture plus a close-up curb-level photo of the main entrance.
- **`ge-nw.png` (minor shading):** Lower Broadway storefront is shaded, making exact signage, doors, and bollards hard to verify. Unblock with a sunlit midday NW ground-level shot.
- **`ge-se.png` (usable, minor lower occlusion):** Low neighboring red-roofed buildings hide the bottom 1-2 floors of the SE alley podium. Unblock with a ground-level SE alley shot if service doors/curbs need exact placement.
- **`ge-top.png` (usable):** Clear overhead view of roof color, HVAC layout, and pergola overhang.
- **Missing context:** No `plans.md` file was supplied, so parcel ownership of the SW brick podium and blue rooftop pool deck should be confirmed against OSM before rebuilding that edge.

## Round 2 update (2026-12-22, not re-scored)
Switched all roofs to bright light-gray TPO (`kimptonRoof`), exposed the full-height vertical dark-mullioned curtain-glass corner bay proud of the greige tower face, added the open white slatted NW rooftop pergola crown at 58.8 m, grouped rooftop HVAC units, NE podium terrace safety railing, clean ground-cornice pilaster stops, porte-cochere fascia and columns, Juliet balcony bands, and flush concrete sidewalk apron wrapping the NW/NE corner.

## Still open
- Street trees along the NE/east edge and Broadway tree wells, plus the curbed SE service alley.
- Framed entry doors, storefront signage, and lower-tower emblem fixture.
- Unobstructed SW/NE views (trees/glare in `ge-sw.png`, `ge-ne.png`, `sv-nw.png`).
- Score remains 28/100 (round 1, rubric-only); round 2 fixes were applied and not re-scored.
