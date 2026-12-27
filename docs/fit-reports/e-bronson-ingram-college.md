# E. Bronson Ingram College fit report

## December 5, 2026 plan-based reconstruction

The four supplied Hastings sheets from December 2017 were aligned to OSM relation `10625821` in the existing 58.9° campus grid. The first-floor main court anchors the registration at 15.63 × 30.39 m between the inner edges of the cloisters. At an 86 dpi sheet raster, this is approximately 0.104 m per pixel on each axis. The 23rd Avenue cross-arcade and the two West End corners cross-check the alignment to about 0.8 m. There are three landscaped courts and four clear areas in the roof plan because the low cross-arcade divides the western court.

Sheets 1 and 2 establish the five bays on each short side and ten bays on each long side of the main court. Sheets 3 and 4 establish the clear overhead court and wing setbacks. The existing 2022 USGS roof and full-return tower measurements remain the vertical anchors. The supplied sheets give no sections or surveyed exterior thresholds. Passage width and rise are estimated from the plan, the architect's circulation diagram, and the visible arch profiles. The floor elevations use the baked terrain datum, including clearance over terrain high points. The in-game doors lead to the project's generic interior.

The new Google Maps overhead and two obliques were captured on December 5. Google Maps gives no capture date for that aerial imagery. The January 2021 Kirkland Circle and February 2025 23rd Avenue panoramas were recaptured at matched headings and compared with the current aerial. The mapped campus pedestrian panorama from 2013 predates the college. The supplied plans and captures are indexed in the ignored `data/reference/e-bronson-ingram-college/` archive.

- The architect's exterior portfolio and circulation diagram corroborate the paired campus lancets, projecting gablets, open campus portal, and side links. [Hastings Architecture](https://www.hastingsarchitecture.com/portfolio), [Hastings drawings and Hall + Merrick photographs](https://www.archpaper.com/2021/04/facades-vanderbilt-university-e-bronson-ingram-college/)
- University and photographer views establish the stone vaults and lanterns in the main court and the five open bays of the western cross-arcade. The Vanderbilt Admissions Instagram repost shows the lantern tower and the stone-framed openings above Alumni Lawn. [Vanderbilt Admissions courtyard photographs](https://admissions.vanderbilt.edu/vandybloggers/2018/08/our-first-look-at-e-bronson-ingram-college/), [Hall + Merrick cross-arcade photograph](https://www.enr.com/articles/47931-project-of-the-year-vandy-builders-earn-a-for-collaboration), [Vanderbilt News social archive](https://news.vanderbilt.edu/2019/03/15/our-favorite-vandygram/)

### Independent visual review

All three rounds used the same 100-point visual rubric and nine equally weighted site items. The scores come from the matched renders and reference images. The repository has no automated silhouette or edge scorer.

| Rubric item | Maximum | Round 1 | Round 2 | Round 3 |
|---|---:|---:|---:|---:|
| Plan and silhouette | 20 | 18.5 | 19 | 19 |
| Heights | 15 | 14 | 14 | 14 |
| Roof shapes and colors | 10 | 8.25 | 9 | 9.35 |
| Facade | 15 | 11.5 | 12.5 | 13.15 |
| Site parts | 25 | 19.8 | 21.05 | 21.70 |
| Colors and materials | 10 | 7.5 | 7.75 | 8.35 |
| No regressions | 5 | 4.75 | 5 | 5 |
| Total | 100 | 84.3 | 88.3 | **90.55** |

| Site item | Round 3 out of 25/9 |
|---|---:|
| Kirkland timber stair | 2.45 |
| Kirkland iron stair | 2.45 |
| Kirkland raised approach and bank | 1.90 |
| Campus portal and diagonal approach | 2.67 |
| Dining terrace and door | 2.40 |
| 23rd Avenue loop, island and door | 2.25 |
| Main court cloister and paving | 2.60 |
| East and west side vault links | 2.35 |
| West court cross-arcade and joins | 2.63 |

The first review identified three missing campus gablets, flat cloister ceilings and terrain showing through the fitted floors. The second verified the gablets, ribbed soffits, lanterns and dry circulation surfaces. It identified remaining differences in the campus portal and oriel surrounds, the belfry-side dormer group, and the approach pavement. The final review credited the three visible dormers, projecting stonework, brick courses and wider path joins.

The largest remaining estimates are the Kirkland retaining edge and bank, the 23rd Avenue turnout geometry and lower window grouping, and the stone depth on the campus facade. Trees obscure the West End ground floor and part of the Kirkland bank, and glare washes out part of the 23rd Avenue stonework. The architect's circulation drawing and supplied floor plans support the side vault locations. Their real interior vault profiles and threshold elevations remain partly obscured.

### In-game validation

The collision-enabled Chromium player walked from the campus sidewalk through the open portal, around the cloister, through both side vaults and underneath the western cross-arcade. The player also crossed the dining terrace ramp and the Kirkland raised walk. The timber door, iron gate, dining-side door, and 23rd Avenue door each showed the E. Bronson Ingram College prompt and returned the player to the exterior landing after entry and exit. Downward rays found clear sky over the center of each of the four roof openings.

`npm run validate:buildings` passed for all 1,117 campus meshes and entrances. All 331 unit tests and the production build passed. Vite reported a large bundle warning. Frame rate still needs a check on the real laptop.

### Dining terrace and belfry follow-up

The new five-riser terrace stair sits at the tower end on the circle side. It gains 0.77 m from the paved apron and joins the existing level patio and dining ramp. The patio extends to the base of the octagon, with brick paving, a stone-capped retaining edge, and tables set away from the walking line. The 23rd Avenue wall is recessed to grid u = −93.15 m, about 1.57 m behind the outer tower face. It meets the octagon on the diagonal and leaves room for the visible chamfer and its glazing. The shorter return from the dining wing meets the tower above the terrace. The user’s aerials establish the joins, and the baked terrain sets the stair and apron heights.

The shaft now has separate glazed lower panels, open pointed lights, and a brick-and-limestone belt. The upper chamber has two collision-open pointed arches per face, an interior floor at 28.04 m, and a roof at 32.34 m above the footprint datum. A separate pierced ring continues up to the 33.50 m rim, with the pinnacles reaching 34.60 m. The roof and tier heights within the original LiDAR envelope are photo estimates. [Kelly Construction tower photograph](https://www.kellyconstco.com/projects/vanderbilt-e-bronson-ingram-hall), [Library of Congress circle-side view](https://www.loc.gov/pictures/item/2021756876/), [Hall + Merrick terrace photograph](https://facadesplus.com/gothic-revival-facade-at-vanderbilt-university-sprinkles-the-past-with-modern-efficiency/)

The brick-and-stone collar tapers from the full shaft outline at 24.15 m to the crown footprint at 27.40 m, with its stone ribs following the slope. The crown is approximately 84% of the shaft width, estimated from the map obliques.

The targeted `fit-ebi-belfry` views cover the circle wall, dining return, stair, roof, and chamber. Collision-enabled checks walked the stair both ways from the existing sidewalk and reconfirmed the dining door and ramp. The crown check ray-tested both openings and the dividing pier on each face. The flight probe crossed into the chamber, landed on its floor, and left through the opposite face.

### Courtyard passages and lawn grades

The first-floor plan and Hastings circulation diagram place the second westward passage at the West End corner of the main cloister. The new brick-and-stone vault connects to the northern section of the western court. Its floor slopes from the cloister to the level western walks. The doorway profile and elevation are game-fit estimates. [Hastings circulation diagram](https://www.archpaper.com/2021/04/facades-vanderbilt-university-e-bronson-ingram-college/?amp=1)

EBI's four open lawn sections have level turf panels, with paved floors and solid fill under the covered walks. Both sections of the western court meet the same cross-arcade floor. The adopted grades clear the baked terrain and follow the existing passage thresholds. The renderer and the NPC footing sampler use the same finished elevation.

The collision-enabled Chromium walkthrough passed through the new vault in both directions, crossed the western arcade, and returned to the main court through the existing southern vault. The eastern vault also passed its walking check. Downward rays confirmed all four lawns were level and open to the sky. All 333 unit tests, the production build, and validation of all 1,117 campus building meshes passed.

### Eastern courtyard stair passage

Page 1 shows a second eastern passage south of the first, with the flight just inside the east courtyard opening. The three modeled stone risers connect the main cloister floor to a low paved approach. The approach rises gently to meet the level lawn. The stair location is plan-based, while its 0.38 m total rise is fitted to the game terrain and existing cloister floor.

The collision-enabled walkthrough crossed both eastern passages and climbed and descended the new stair. Downward rays reconfirmed the four level lawns. All 334 unit tests, the production build, and the 1,117 building mesh checks passed.

## Previous fit references and scale

The December 2026 comparison uses fresh Google Maps aerial and Street View captures. The 2021 Kirkland Circle panorama shows the two stair flights and adjacent raised walk. The 2025 23rd Avenue panorama shows the tower lantern, stone window surrounds and dormers. The 2026 West End panorama shows cross-gables and projecting oriels above a partly tree-obscured ground floor. Old pedestrian imagery predates the college and was excluded.

OpenStreetMap relation `10625821` supplies the perimeter and four courtyard voids. With a baked base near 162.28 m, the main roof measurements include the 19.5 m dining ridge, the 20.5 m and 26.2 m cross-wings, and the 27 m Kirkland ridge. The full-return USGS surface puts the octagonal lantern rim and pinnacles at about 33.7 m and 34.6 m above the LiDAR datum. The rendered rim and pinnacles are approximately 33.55 m and 34.69 m when converted to that datum.

## Independent comparison

The 100-point rubric keeps seven equally weighted site checks across rounds: the timber-door stair, the iron-gate stair, the raised approach and retaining edge, the entry paving, the bank and grade transition, the campus diagonal walk, and the 23rd Avenue loop and island.

| Item | Points | Round 1 | Round 2 | Round 3 |
|---|---:|---:|---:|---:|
| Plan and silhouette | 20 | 18 | 18 | 18 |
| Heights | 15 | 13 | 13 | 13 |
| Roof | 10 | 7 | 8 | 8.5 |
| Facade | 15 | 7 | 9 | 11.5 |
| Site parts | 25 | 12.5 | 16.1 | 20 |
| Materials | 10 | 6 | 6.5 | 7.5 |
| No regressions | 5 | 4 | 4 | 5 |
| Total | 100 | 67.5 | 74.6 | **83.5** |

Round 1 confirmed the roof hierarchy, four courts and restored tower. It identified the missing gated Kirkland stair, overlapping stock and fitted window panes, undersized dormers, and a flat gray 23rd Avenue plinth. Round 2 adds the separate gate and six-riser stair, replaces overlapping stock panes, and revises the dormers and stone base.

Round 2 confirmed the two stair assemblies and the Gothic window rhythm on Kirkland Circle. Its remaining gaps included the continuous West End oriels, the tall grouped dormers near the tower, the plain plinth, and incomplete paths. Round 3 models floor-by-floor oriels, staggered limestone courses, corner quoins, a tighter dormer group, denser rail pickets and patterned terrain-fitted pavers. It also extends the diagonal campus lead-in and adds the pale walk outside the 23rd Avenue turnaround.

The third independent review scored 83.5/100 against the 90-point target. The validator confirmed the tiered West End bays, both Kirkland stair flights, the patterned approaches and the sealed eaves. The largest remaining differences are the Kirkland path grades, retaining edges and pavement scale, the depth of the West End window surrounds, and the 23rd Avenue turnaround curb and island. Only one of the three configured dormer fronts reads clearly in the matched tower view. Straight-on street-level views of the West End ground floor and Kirkland retaining edge would help establish the obscured openings and local grade transitions.

## In-game checks

In headless Chromium, the player walked up both Kirkland Circle stairs and followed the ramp onto the raised walkway. All four fitted doors completed an enter-and-exit cycle with the player returning to the outside landing. A downward ray to the local terrain at each courtyard center confirmed that all four centers were open to the sky. The campus mesh check validated all 1,117 buildings and found at least one entrance for every record.

## Alumni-facing entrance and terrace follow-up

The user's oblique reference shows a doorway below the dining-side gable, a direct approach from the cross-campus sidewalk, and a walled terrace along the dining windows. The updated approach links the sidewalk, door and terrace ramp. The ramp grade follows the baked terrain and the terrace height is approximate. In headless Chromium, the player walked both routes from the sidewalk with prop collisions enabled and entered and exited at the new doorway. This follow-up was checked separately from the three scored rounds.

## December 27, 2026 public wing and courtyard

The first-floor plan places a glazed lobby door under the south arcade and the end of the library hall beside the stepped east passage. The lobby now opens onto the main court. The library exit uses a recess in the passage before the steps. The recess depth and arch profile are estimates. As at Warren and Moore, the exit used determines the outdoor landing. Unmatched exterior entrances retain their original inbound destinations.

Matched in-game views showed the two new courtyard doors where a stock window and a blank wall previously appeared. A cutaway and three interior arrival views were checked. Unit tests match all three public exits to exterior doors, check opposing normals and sample wall clearance from spawn to threshold. Manual playthrough and laptop performance remain unchecked. The prior exterior score predates this change.

## December 27, 2026: dining hall, lobby and great room

The interior is not scored yet. The [interior rubric](../../.claude/skills/interior-fit/rubric.md) needs a checker who did not build the rooms, and none was used for this pass.

The three rooms are drawn by `src/world/ebiHalls.ts` in place of the traced wall fragments. The other public rooms keep their extracted walls. Plan positions come from the first floor plan published with the project, fitted to the extracted dining piers, lobby walls and great room corners. The two agree to about 0.3 m. The bay at the west end follows the published plan's eight sided outline where the extracted windows bent differently.

Sources, used for study only: [Architect Magazine gallery and plans](https://www.architectmagazine.com/project-gallery/vanderbilt-university-e-bronson-ingram-college_o/), [David M. Schwarz Architects](https://www.dmsas.com/project/e-bronson-ingram-college/), [Vanderbilt News, October 2018](https://news.vanderbilt.edu/2018/10/10/life-at-bronson/).

| Room | Seen in photos or on the plan | Inferred |
| --- | --- | --- |
| Dining hall | Canted piers, four bays, trusses with arched braces, boarded roof, printed frieze, green walls, panelling, arch to the bay, blind arch at the doors, wheel chandeliers and bracket lamps, window benches, long tables, zigzag floor | Exact table count and spacing, tray return fittings, round tables' places |
| Lobby | Room shape, piers, two desk sections, windows, closets, eight armchairs round two tables (plan) | All finishes, from the south gallery photo next door. Chair colors from the great room. Desk height and equipment |
| Great room | Panelling, red walls, green printed frieze, ceiling grid, lanterns, bay with bench, leather and red seating, library piers, shelves and lower ceiling, reading tables, hearth position | Hearth design, books, lantern count, rug pattern, side of each wing chair |

Heights are read off the photos against door, seat and window widths: dining panelling 3.1 m, window heads 5 m, roof 6.6 to 10.7 m, great room 6.2 m, library ceiling 3.5 m. Expect errors of a few tenths of a meter.

### Checks

- Matched before and after views at saved cameras, and two views beside the photos they copy. Rendered on the AMD GPU. Views from six neighboring rooms show closed joins, including doorways that used to show sky above them.
- `tests/unit/ebi-interior.test.ts` samples the public routes against the built collision mesh, with the player's radius, including the staff side of the desk.
- With collision on, the player walked from the vestibule to the dining bay, into the servery, to the multi-purpose room, from the courtyard door to the cross hall, and from the gallery through the great room to the north hall.
- The interior has about 65,000 triangles, up from about 42,000. The test limit went from 50,000 to 75,000. A Warren or Moore floor has up to about 104,000, and the shared limit is 300,000.

## Still open

1. **Residential access from the courtyard.** The available public-wing plan ends before the residential entrances. Confirm their locations and the connected stairs, elevators, hallways and community spaces against the missing full plans. Keep the residential route separate from the public rooms.
2. **Lobby finishes.** No photo of the lobby was found. A photo from the vestibule and one of the desk would settle them. Deferred.
3. **Hearth.** The plan gives its place, no photo shows it. Deferred.
4. **Terrace, courtyard and cloister doors.** The plan shows doors from the dining hall to the terrace and the west court, and from the great room to the cloister and the lawn. They are drawn shut, since they have no matching way in or out yet. Decision needed.
5. **Wood color at the joins.** The cross hall, gallery, servery and multi-purpose room keep their darker panelling, which stops at the doorways. They were outside this pass.
6. **Manual checks.** Frame rate on the laptop, and sitting on the new benches and chairs.
