# Photo-fit workflow

How a building goes from reference photos to a fitted model. Done so far: Kirkland Hall, Alumni Hall, Featheringill / Jacobs Hall (93 of 100).

1. Collect. Save 6 to 10 shots in `data/reference/<building>/` (gitignored): one oblique aerial, and Street View from each side. Google Maps URL trick for Street View: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=<lat>,<lon>&heading=<deg>&pitch=10&fov=90`, then wait about 15 s for the image to sharpen. Private reference only, never textures or shipped (PRD data licensing).
2. Fit. Write a `Massing` in `shared/buildingSpecs.ts` and attach it to the landmark: a rotated grid (`grid` bearing, `u`, `w`), boxes with eave height, flat or gable roof, parapet flag, optional tower. Axes come from the OSM footprint: list its edge bearings, then the vertices in (u, w). Heights come from lidar and from photo angles.
3. Render. Add camera views to `tests/e2e/views.ts` at each photo position and heading (`toLocal` in `shared/coords.ts` converts lat/lon). Run `npx tsx tests/e2e/screenshots.ts fit-<building>`, then `npm run build:specs` first so the spec JSON is fresh. Images land in `tests/e2e/out/`.
4. Compare. Put the render beside the photo, list differences (roof shape, tower position and height, trim, colors), edit the numbers, re-render. The building-fit skill runs two rounds: build, validate once, fix.
5. Lock. Keep the unit test for the grid math, set `needsPhoto` false, note anything still approximate here.

## Kirkland Hall status

December 2026 refit: stone ground storey, curved side stairs with porches, walled front paths, and a walkable interior (floors 1 to 4). The last independent score was 86 of 100, before the owner's marked-up fixes. See the [fit report](fit-reports/kirkland-hall.md).
- Done: cross plan from the footprint, flat parapeted ends and wings, pitched slate roof over the crossing, tower at the east front end, stone plinth and floor bands.
- Estimated, not measured: tower top 40 m (from one Street View angle), roof pitch 5 m rise, eave 15.5 m.
- Entrance stair: done, faces +u via `massing.stair` and `GablePlan.front`. Rise is the plinth height, 1.5 m, not measured.
- Round 2 (validator report in docs/photo-fit-validation.md): hipped central roof, crenellated tower top, tower 44 m, 3 m gray stone base, light gray wing roofs.
- Missing: limestone quoins, tower belfry louvers, white window surrounds.
- Unsure: window rows under the eave (4 rendered, photos hint at 3 taller floors).
- Not fixed here: campus brick texture is darker and less orange than the real brick.

## Alumni Hall status

The December 2026 refit uses fresh 3D obliques, an overhead view, and two March 2026 Street View framings of the Kirkland side. The lawn terrace has a straight planted recess, a central flight, and two side approaches. The north flight runs along the terrace edge. The Kirkland terrace sits between the towers and has a main stair, an arched door, a railed ramp, and a separate short stair to the south tower doors. The red plaza and concrete apron follow the baked terrain.

USGS roof returns put the wing ridges near 13.2 m, the spine ridge near 15.9 m, and the two tower parapets near 17.6 m above the building base. New oriels and a lighter patinated metal roof distinguish the two elevations. The current review and the historical round 9 score are in the [Alumni Hall fit report](fit-reports/alumni-hall.md).

Use `fit-alumni-site` in the screenshot harness for seven clean comparison angles, including the overhead view. A headless player check reached all six stair landings and the ramp from grade. Trees obscure part of the lawn-side south approach, so its exact placement and the grade of the surrounding landscaping remain approximate.

The entrance pass adds the glazed lawn door and two recessed tower doors, continuous stone-capped patio walls with three stair openings, and window sills raised above the walkable deck. The fresh Google Street View comparison uses the September 2013 lawn panorama and March 2026 Kirkland imagery. The outer lawn openings are partly obscured, so their positions are approximate. Render the `fit-alumni-entrances` views to inspect the thresholds and wall returns.

Every baked building has a playable door. Hand-fitted sites use their configured entrances. Other doors are placed on exterior walls using local terrain and neighboring shells, so their positions are estimates. Press **B** at a door to enter or leave a small generated lobby. Facade windows use the rendered terrain and fitted deck heights, with solid wall where a complete window cannot fit. The campus mesh check verifies entrance coverage and checks for approaches blocked by neighboring shells.

The footprint was then refit to the building floor plans (basement to level 4): 88 of 100 after three rounds, accepted by the owner below the 90 bar. Still open: plain level 1 end bays, flat dark gable ends, lawn terraces about 0.4 m off.

## Featheringill / Jacobs Hall status

The December 12 exterior refit scored 86 and then 93 out of 100 in independent reviews. The public first-floor plan and LiDAR resolve the tower, recessed café, transverse roof and both patios. The game walker reached all nine exterior thresholds. Featheringill has no playable interior. The west laboratory openings and some landscape details remain estimates. See the [fit report](fit-reports/featheringill-hall.md).

## Off-campus blocks (21st Ave and West End)

Per-block specs live in `shared/offcampus/`, keyed by OSM id. Three rounds each, rubric-only, pass mark 90. Reports are in `docs/fit-reports/`.

| Block | Score | Biggest open mismatch |
|---|---|---|
| Hillsboro Village shop row | 93 | streaked shadows on the Greenery white front |
| Belcourt Theatre | 91 | flat roof where the real one steps |
| Pancake Pantry | 89 | window panes and parapet panels |
| 21st Ave strip by campus | 86 | Taco Co front detail, Subway brick front |
| West End strip | 77 | Baked Bear stair, Losers stair direction |

Rear sides and plans from above are mostly unjudged: Google Earth often would not render.

## Lidar massing pipeline (free, all buildings)

Fresh clones include the [campus data](campus-data.md) for regenerating specs, rerunning the roof fitter, and rendering comparison views. Start at step 2 to reuse the supplied roof grids.

1. `npm run data:roofs` (needs `data:lidar` first): PDAL rasters the USGS lidar building returns (class 6) at 0.5 m and cuts a roof height grid per OSM building into `data/lidar/out/building-chm.json`, heights relative to the building base (lowest terrain at the footprint vertices, same as `src/world/buildingBase.ts`). About 35 s.
2. `npm run build:lidar-massing`: `shared/lidarMassing.ts` fits boxes with flat, gable or hip roofs per building (rotated grid from the footprint, roof regions, greedy rectangles, roof shape from height profiles). Writes `public/world/lidar-massing.json` and `docs/lidar-massing-report.md` with fit quality. Under 2 s for the whole campus.
3. `npm run build:specs`: copies a lidar massing into the spec of any building that has no hand-fitted one, when the fit is trusted (coverage 0.8+, height RMSE 1.5 m or less, footprint cover 0.75+). Hand fits always win. `-- --no-lidar` skips it.
- Not captured: doors, stairs, patios, windows, anything under 2.5 m or under about 1 m wide. Those still need photos and the building-fit loop.
- Lidar heights were higher than the original hand fits. Kirkland wings measured about 20 m and its tower about 52 m above the lowest footprint vertex, compared with the earlier 15.5 m and 44 m estimates. The Alumni Hall refit now uses lidar heights for the wings, spine and towers.

## Zeppos College

The exterior reconstruction registers the six Vanderbilt plan sheets to the OSM footprint and both court rings. LiDAR sets the wing and tower envelopes. The model includes the 25th Avenue pavilion and separate west-court stair passage, the campus entrance, and the covered route into the east court. Use the `fit-zeppos-` captures and the [Zeppos fit report](fit-reports/zeppos-college.md) to review the reconstruction and validation.

## E. Bronson Ingram College

The December 5 reconstruction registers the supplied Hastings floor plans to the OpenStreetMap footprint and four courtyard rings. USGS roof elevations establish the main wings and octagonal belfry, whose rim and pinnacles are about 33.7 m and 34.6 m above the footprint datum. Google Maps 3D, dated Street View panoramas, and architectural photographs establish the exterior profiles and site approaches.

Run the screenshot harness with `fit-ebi` for the matched roof, street, vaulted passage, and courtyard views. The third independent review scored 90.55/100. Tree cover obscures the lower West End openings and parts of the Kirkland retaining edge. The entry checks and remaining estimates are in the [EBI fit report](fit-reports/e-bronson-ingram-college.md).

## Warren, Moore and Kissam

The supplied floor plans, three OpenStreetMap footprints and USGS roof heights define the connected complex. The fit includes the two courts, roof and window profiles for each wing, Kissam's glazed halls and patio, and the Delbruck covered walk. The third independent visual review scored 90.3/100. See the [Warren and Moore fit report](fit-reports/warren-moore.md) for the reference coverage and gameplay checks.

## Ingram Commons

The ten residence fits use the supplied floor plans, registered to the campus grid and the USGS roof envelope. The Commons Center uses the available exterior references and terrain data. The [Ingram Commons fit report](fit-reports/ingram-commons.md) records source coverage, measured and estimated details, and the visual and collision checks. Capture the district with the `fit-commons-` camera prefix.

## Campus-wide building pass

Regenerate with `npm run build:lidar-massing`, followed by `npm run build:specs` and `npm run validate:buildings`. The mesh check calls the same geometry generator as chunk streaming for every record, using a level test surface. It checks spec IDs, finite vertices, mesh attributes and triangle indices. The `campus-fit-` camera views sample the merged result on the game terrain.

The district overrides cover both Rothschild records, E. Bronson Ingram, Rand, Sarratt, Heard Library, Kissam, Moore, Warren, Commons Center, Peabody Library and Wyatt. The generator prefers existing landmark massing, then these reviewed OpenStreetMap and USGS LiDAR drafts, then automatic fits that pass the quality gates. The report lists the largest named footprint fallbacks. At the end of this pass, Carmichael still used a courtyard placeholder because the LiDAR predates its opening. The later browser reference pass supersedes that placeholder. Geometry checks and sample renders leave exact façades, entrances and site details to a later reference review.

The independent review checked all 1,117 mesh records and eight scene views. It found that the Commons Center portico disappeared when LiDAR replaced the shell. The renderer now retains configured colonnades for LiDAR-derived massing. A regression test and a fresh Commons render confirmed the portico restoration.

## Browser reference pass

For a targeted capture, open the building in Maps, collapse the place panel, and select Layers, More, Globe view, and Satellite. The map's 3D control tilts the camera. Capture an oblique for wing heights and roof shape, an overhead view for courtyards, and Street View for entrances and façade details where available. Keep the attribution visible and save reference captures under the ignored `data/reference/` directory.

Carmichael's 3D, overhead and January 2025 Street View captures show a two-court complex, a cross wing and projecting window bays. Rothschild's 3D and overhead views show the roof breaks and enclosed courts between its attached wings. Footprints and available LiDAR anchor the dimensions. Roof and façade details estimated from visual inspection remain approximate.

Carmichael now uses an individual massing spec with two courts, a connecting wing, projecting West End bays, paved approaches and distinct roof sections. Rothschild retains its OSM and LiDAR fit and gains a continuous west-wing gable, a cross-gabled courtyard return, and three raised roof caps. Generate the clean views with the `fit-carmichael` and `fit-rothschild` screenshot prefixes.

## Main-campus expansion

This pass adds or refines 30 building records across the academic, athletics, medical and West End housing areas. Fresh Google Maps 3D views informed the visible roof and courtyard features at Memorial Gymnasium, Vanderbilt Law School, Owen, Furman, Stevenson, Bryan, Schulman and Old Gym. OSM and USGS LiDAR supplied plan and height measurements. Several buildings, including McGugin and Blair, still have LiDAR-based drafts because the obliques did not show them.

Memorial's arena roof uses joined slopes at its upturned ends and blank brick on the tall arena walls. Owen retains its mapped curved walls and open courtyard below the higher street-facing wings. Furman has two front turrets and a low return in its U-shaped roof. The medical fits keep the mapped courtyards and service lanes between staggered roof plates. Three new hospital obliques show the red rooftop pads. The model approximates their placement and shape. The hospital entrances, glazing, terraces and exact heights still need closer views. Garland's newer wing lacks adequate height evidence for a detailed fit.

The independent visual review found an overlap in Memorial's lower roof, uniform roof and wall materials where the references show differences, and a hospital camera that centered the clinic. The follow-up separates the overlapping roofs, adds panel seams, varies Stevenson and Owen's materials, and centers the hospital. A mesh regression test covers the zero-area faces the review found in the small pointed roof caps.

Render the in-game sample with `node --import tsx tests/e2e/screenshots.ts main-fit --clean`. These views cover roof massing and courtyard openings. The photo set lacks enough matched street-level views to score complete buildings. The [coverage report](building-plan-coverage.md) lists the remaining large footprint fallbacks for the full map.

## Highland Quad

The Highland Quad fit covers Morgan and Lewis, Chaffin A-F, and Mayfield A-E. The supplied plans and OpenStreetMap anchor the outlines. LiDAR, Google Earth, and dated Street View establish the roof envelope, exterior details and visible approaches. Run the `fit-highland` screenshot views for the quad, façades and main entrance landings. The [fit report](fit-reports/highland-quad.md) records sources, validation and remaining estimates.

## Wyatt Center and the Commons perimeter

See the [Wyatt and Commons perimeter report](fit-reports/peabody-commons-followup.md) for the dome and portico refit, western Commons Center terrace, surrounding exterior changes, and matched in-game checks.

## Greek row houses (2026-12-08, issue #27)

One validation round per block, at the user's request. All blocks are below the 90 pass mark; fixes are listed per house in docs/fit-reports/greek-*.md and have not been applied.

| Block | Score | Houses | Biggest mismatch |
|---|---|---|---|
| greek-west | 66 | SAE 60, ATO 58, KKG 74, PiKA 66, ZBT 71 | missing porch, walls and steps; ATO door |
| greek-mid | 65 | Pi Beta Phi 66, Sigma Nu 63, ZTA 67, NPHC 63 | missing patios; Pi Beta Phi roof too white |
| greek-vandy | 60 | Tri Delta 66, Theta 57, Kappa Alpha 62, Kappa Delta 56 | window grouping; missing steps and walks |
| greek-north | 50 | Sigma Chi 49, Chi Omega 42, Alpha Chi Omega 56, Alpha Delta Pi 51 | Chi Omega entry bay and Sigma Chi porch walls too tall |
| greek-east | 56 | Beta 56, Lambda Chi 51, AEPi 51, Kappa Sigma 64 | missing patios and walls; Kappa Sigma wall reaches the road |

Divinity School (shared/fitDivinity.ts) passed the fit loop at 90/100 in round 3, from Google Earth 3D frames and lidar. It still lacks eye-level photos of the west wing face along the white brick walk, the north entrance and the chapel south door.

## FirstBank Stadium complex (way/187083441, way/544597255, way/840679510)

Three validation rounds on `grid 9.2` (`shared/fitStadium.ts` and `src/world/stadiumBowl.ts`) and `grid 50.7` (`shared/campusFitsAthletics.ts`), rubric-only score **88.0 / 100** (70.1 -> 83.9 -> 88.0), stopped after Round 3 with `needsPhoto: true` pending an optional pass to clear 90. See the [FirstBank Stadium fit report](fit-reports/firstbank-stadium.md).

- Done: curved East/West concrete bowls with steel X-bracing, twin white press-box towers, angled Huber Center (`-30.4 deg`) with wood soffit and un-mirrored north stair/benches/planters, open Gate 1 iron picket fence and bridge, demolished-Parmer `cobble2` NE court with 1-story NE gatehouse pavilion (`way/544597255`), L-shaped brick east annex (`way/840679510`), 2025 South End Zone colonnade with 3 curtain-wall tiers and tapered white fascia canopy, walkable Dudley Field markings in `roofs`/`roofs.detail` (including sideline yard numbers, midfield Block V, and green VANDERBILT endzones added at owner request) with runtime `groundCover` clearing, and bidirectional Gate G <-> West Sideline `KeyE` travel.
- Still open: ~10 deg South End Zone alignment to Jess Neely Dr, `SW_PAVILION` roof tone (`stadiumWhite` vs slate/tan), South Bowl `t=0.62` corner seam, Huber east `mulch`/`patio` order on Kensington lane plus 4 lane bollards, stepped Jess Neely street curb terrace, Gate 1 bridge top railing angle (`turn: -24.5` vs `50.8 deg`), and unverified eye-level post-2025 South End Zone / East Annex ground doors.
- Checks: use `fit-stadium` in `tests/e2e/views.ts` for all 13 clean/normal angles; collision walkthrough verified all 6 approaches and Gate G <-> Dudley Field `KeyE` portals (`0.00 m` return offset).

## Benson Science Hall and Old Central status

Fitted as one connected pair in shared/fitBenson.ts (BENSON, OLD_CENTRAL), with the new mansard roof and dormer part in src/world/buildingMansard.ts. It passed the fit loop at 92/100 in round 4 (rounds scored 67, 80, 89, 92, rubric only), from Google Earth 3D frames and lidar. Heights come from lidar. The spire tip (38.1 m) is a photo estimate above the 32.2 m lidar plateau. Trees hide Old Central's south and west faces, its porch, and the real step and terrace between the two buildings. Leaf-off or ground-level photos would confirm those and the Old Central window grouping. Report: docs/fit-reports/benson.md.

## Central Library (Jean & Alexander Heard Library, way/544413710)

Fitted in shared/fitCentralLibrary.ts (CENTRAL_LIBRARY) as the 1941 Collegiate Gothic limestone-and-brick west block joined to the 1969 Brutalist precast-concrete Flowers Wing east addition, with opt-in palette and massing tones (`brick_library_plain`, `concrete_library_plain`, `libraryBrick`, `libraryConcrete`, `libraryAggregate`, `libraryDarkGlass`) in src/core/config.ts and src/world/facade.ts. Heights and floor elevations are registered to the 0.5 m USGS LiDAR CHM, OSM `way/544413710` footprint (`grid: 5.6`, `baseH: 0`), and Vanderbilt Ready Floors SL0 through 9. It passed independent rubric validation at 93/100 in Round 4 (rounds scored 87, 86, 89, 93, rubric only, since `tools/fit/score.ts` does not exist) across 17 views, followed by targeted visual fixes to the West front (green forecourt lawns, manicured hedges, water-table sill, library banners, dark corner doors), elevated SW Patio (brick platform, piers, 5-step stair, iron railings, café tables/chairs/umbrellas, doorway), and enclosed North Entry Vestibule / underpass back wall across 19 views. All 9 scripted walkthrough routes pass cleanly. Report: docs/fit-reports/central-library.md.

## E. Bronson Ingram Studio Art Center (relation/10033309)

Fitted in shared/fitStudioArt.ts with opt-in `brick_sac*` wall kinds in src/world/facade.ts and src/core/config.ts, and a sloped-roof option for turned volumes in src/world/buildingMassing.ts. Shipped after round 2 at 83/100 (rounds scored 75 and 83, rubric only), stopped by choice under the 90 bar. References were Google Earth 3D frames (10/2025, construction around the site), Street View, lidar and the Vanderbilt Ready floor plans (building 268). Heights come from lidar; the long wing split, studio eave and clerestory lows are estimates marked in code. Open items: the studio block's north-east end should be a hip, the long wing eyebrow dormers read too small, shaded brick is dark, and the plaza, paths and south stair bay could not be judged because of construction. Report: docs/fit-reports/e-bronson-ingram-studio-art-center.md.

## Neely Auditorium (way/261715435)

Fitted in `shared/fitNeely.ts` (`NEELY`, `grid: 59`, `brick_blair_plain` + `blairBrick`) with chunk-batched signage in `src/world/buildingSigns.ts` from 2026 overhead imagery, 9 leaf-off Mar 2026 Street View shots, 0.5 m USGS LiDAR CHM heights, and Vanderbilt Ready floors SL0 to 3. Passed independent validation at 100/100 in the Final Run (rubric-only, judgeable 100/100; prior rounds 85.1, 90, 90), including the `"NEELY AUDITORIUM"` bronze portal nameplate, hanging two-sided `"THEATRE"` banners on outer tower buttresses, arched show posters, portal lanterns, utility/bulletin boxes, NW plaza receptacle, east stagehouse step-out/gable proportions, and clear north walk. See `docs/fit-reports/neely-auditorium.md`.

## Recreation and Wellness Center and fields (way/544597213)

Fitted in one pass with no validator, so there is no score and likeness is unchecked. Building in `shared/fitRecCenter.ts` and `src/world/recCenterParts.ts`; the track, soccer, practice and recreation fields and the east lawn in `shared/fitRecFields.ts`. Sources: Google Earth 3D (imagery 2025-10-12) and January 2025 Street View, private reference only.

Open items: the north face is hidden by trees, so the main entrance there is inferred; no floor plans were read; patio, lamp, step, light tower, fence and bleacher positions are estimates; the south-east Outdoor Recreation Center pavilion is a separate map building and was not modelled.

Ground note: the building base is the lowest ground under the footprint (the track side), so doors, storefronts and the pool glazing on the higher sides are lifted by `LIFT` and `LIFT_SE` in `shared/fitRecCenter.ts`. The separate Outdoor Recreation Center (the teal storefront at 2600 Children's Way) still renders from its automatic model and hides the south-east gable base.

## Branscomb Quad (Lupton, Vaughn, Scales, Stapleton and the Quad Market)

Modelled as the quad stood before its 2025 demolition, in shared/branscombKit.ts and shared/fitBranscomb*.ts on `grid: 59`, with opt-in `brick_branscomb*`, `breeze_branscomb` and `louver_branscomb` wall kinds and a picket fence part. Heights come from pre-demolition lidar. Layout was read from the Vanderbilt READY floor plans; appearance from January 2025 Street View, Google Earth historical top-downs and dated web photos. Google Earth 3D shows a cleared site, so there are no untextured structure shots. The demolition gravel is filtered out of the campus GIS ground areas so the lawns stay green.

All five passed round 2 of the fit loop, rubric only: Lupton 96.1, Vaughn 98, Scales 94, Stapleton 97, Market 91.4. Still approximate: no ground photo shows Vaughn, the Scales or Stapleton quad faces, or the Market's SE face, so those follow the neighbouring houses and the floor plans. Each report in docs/fit-reports/branscomb-*.md lists optional fixes that were not applied.

## McGugin Center (way/544597210)

Fitted in `shared/fitMcGuginCenter.ts` with opt-in `brick_mcgugin*` and `glass_mcgugin` wall kinds. Sources: Google Earth 3D (imagery 2025-10-12), Street View (2022 to 2025) and one dated web photo, private reference only. No floor plans were read.

Round 1 scored 67 (rubric only). Round 2 applied the fixes and was not re-scored. Open items are in `docs/fit-reports/mcgugin-center.md`: no ground photo of the south or east faces, the entrance glass reads slate grey, and several site positions are estimates.

## Student Life Center (way/544597207)

Fitted in `shared/fitStudentLifeCenter.ts`. Sources: Google Earth 3D (imagery 2025-10-12), Street View (2023 to 2025) and three 2005 web photos, private reference only. No floor plans were read.

Round 1 scored 75 (rubric only). Round 2 applied the fixes and was not re-scored. The south approach follows the 2005 photos because the site was under construction in 2025. Open items are in `docs/fit-reports/student-life-center.md`.

## Ben Schulman Center for Jewish Life (way/544597208)

Fitted in `shared/fitBenSchulmanCenterForJewishLife.ts` with opt-in `brick_schulman_plain` and `metal_schulman` wall kinds. Sources: Google Earth 3D (imagery 2025-10-12), Street View (2023 and 2025) and one 2021 web photo, private reference only. No floor plans were read.

Round 1 scored 64 (rubric only). Round 2 applied the fixes and was not re-scored. Open items are in `docs/fit-reports/ben-schulman-center.md`.

## West Side Row cottages (Vanderbilt Place)

Cuninggim Center, K.C. Potter Center, 2304G, Cumberland House and 2304I share one design in `shared/westSideRowKit.ts`; each `shared/fit*.ts` holds only that house's differences. Sources: Google Earth 3D (imagery 2025-10-12, mostly hidden by trees), Street View (mostly March 2026) and one web photo, private reference only. No floor plans were read.

Round 1 scored 59, 71, 65, 58 and 64 (rubric only, in the order above). Round 2 applied the fixes and was not re-scored. Open items are in each house's report in `docs/fit-reports/`.

## Zerfoss Health Center (way/544597157)

Fitted in `shared/fitZerfossHealthCenter.ts` with an opt-in `brick_zerfoss` wall kind, shade sails (`src/world/buildingSails.ts`) and uneven window mullions. Sources: Google Earth 3D (imagery 2025-10-12) and Street View (2013 and 2021), private reference only. No floor plans were read.

Round 1 scored 78 (rubric only). Round 2 applied the fixes and was not re-scored. The courtyard side, south-east wing and south face are estimates that no photo shows. Open items are in `docs/fit-reports/zerfoss-health-center.md`.

## Medical Center North (relation/10973063)

Fitted in `shared/fitMedicalCenterNorth.ts` and the `shared/medicalCenterNorth*.ts` files, with opt-in `brick_mcn*` and `glass_mcn` wall kinds. Sources: Google Earth 3D (imagery 2025-10-12), Street View (2013 to 2025) and three web photos (1979 and 2018), private reference only. No floor plans were read.

Round 1 scored 76 (rubric only). Round 2 applied the fixes and was not re-scored. The Werthan Building on 21st Ave S is a separate map building and was not modelled. Open items are in `docs/fit-reports/medical-center-north.md`.

## Medical Center Drive, Garland and Stevenson Center Lane

See [Medical Center Drive and the Garland walk](fit-reports/medical-drive.md) for the hospital corridor, plaza sculptures, Eskind, Langford, McTyeire and the Center for Student Wellbeing. The report lists the comparison views, source dates and remaining estimates.

## Sports village and bookstore (December 2026)

Hawkins Field, the tennis hall and courts, the soccer stand, the practice field markings, the Jess Neely greenway and the stadium's South End Zone: see [the sports village report](fit-reports/sports-village.md). The bookstore wing and 2525 West End: see [the bookstore report](fit-reports/vanderbilt-bookstore.md). Shared parts (frames, seating, floodlights, painted letters) are in `shared/sportsKit.ts`. Sources: Google Earth 3D (imagery 2025-10-12) and Vanderbilt's own news photos and renderings, private reference only.

## Power House, 24th Avenue Plant and Bryan Building (2026-12-22)

The three exteriors share a 60 degree grid in `shared/plantKit.ts`. LiDAR sets the roof heights. October 2025 Google Earth views locate the cooling tower, pipe bridge and open switchyard. Street View supplied the alley and 24th Avenue facades. The Bryan garden view dates to 2013, so the model omits the old smokestack.

Round one scored [Power House](fit-reports/power-house.md) 82/100, [24th Avenue Plant](fit-reports/plant-west.md) 81/100 and [Bryan Building](fit-reports/bryan-building.md) 80/100. The second round was not re-scored.

## Bishop Joseph Johnson Center and utility approaches (2026-12-22)

[The Johnson Center](fit-reports/bishop-johnson.md) retains the original wing heights. [Vanderbilt's porch photograph](https://cdn.vanderbilt.edu/vu-URL/wp-content/uploads/sites/108/2019/03/19202151/BCC-134.jpg) informed the porch, front gable and windows. The new model replaces a spurious tower with the flat roof visible in the overhead view. The original scored 42/100.

At the utility buildings, the plant gates now start closed, the cooling tower supports clear the diagonal drive and a brick walk leads to the Bryan garden door. Press E on foot at the drive, pedestrian gate or east lane to enter or leave. Each gate closes after the player moves away. The four refinements were not re-scored.

## McTyeire neighbors (2026-12-24)

Round one scored the [Keck Free Electron Laser Center](fit-reports/keck-fel-center.md) 72/100, the [University Club](fit-reports/university-club.md) 76/100, the [24th Annex](fit-reports/24th-annex.md) 73/100 and the [Veterans Administration block](fit-reports/veterans-administration.md) 77/100. The second round was not re-scored.

The University Club and the 24th Annex were demolished in 2025. Google Earth's October 2025 view shows a construction site. They are modeled as they stood, by user request, from Street View (2021 and 2025) and Metro Nashville aerials (2022 and 2023). OpenStreetMap lists the club twice, so the second record (relation/7782343) is retired in `tools/build/demolished.ts`.
