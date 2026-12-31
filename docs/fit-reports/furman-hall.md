# Furman Hall exterior update · 19 December 2026

[Front, 2022](https://commons.wikimedia.org/wiki/File:Furman_Hall.png) guided the arched double doors, stepped parapet, tower lights and landing. [Google Maps](https://www.google.com/maps/@36.14795,-86.80139,108m/data=!3m1!1e3) guided the flat wings. The [historical aerial](https://commons.wikimedia.org/wiki/File:Furman_Hall_at_Vanderbilt_University.jpg) informed the rear arch and paired window groups. The rear wing ends use the front sash dimensions, limestone sills and metal fascia. The side walls of the court and lower addition repeat this rhythm by estimate. The older aerial predates the low roof, so it does not establish the current rear openings. Rear details, mirrored side openings and grading remain estimates. Ten game views reviewed. The score below is historical.

# Furman Hall fit, validation round 1

Scale (100 pts): plan 20, heights 15, roof 10, facade 15, site parts 25, colors 10, no regressions 5. Pass bar 90.
Commit e5d76fe (19:09:21). Rubric-only score (tools/fit/score.ts absent). `npm test` 360 pass, `npm run build` pass.

**Total: 59 / 100** (nothing excluded from the denominator).

## Freshness
shared/fitFurman.ts last changed 19:09:17 (commit 19:09:21). All 10 -clean renders are 19:11:33 to 19:11:48 and all 10 normal renders 19:14 to 19:18, so all 20 are newer than the last code change. None are stale.

## Scope
`git diff c209ea5 -- shared/buildingSpecs.ts`: only the FURMAN import and the Furman entry (needsPhoto false, massing: FURMAN). Clean. Other changed files: shared/fitFurman.ts, tests/e2e/views.ts (furmanViews plus a toLocal import), both in scope.

## Per item
| Item | Pts | Verdict | Notes and numeric fix |
|---|---|---|---|
| Plan | 15/20 | CLOSE | U of three wings plus front link, low rear block, two turrets matches the 2013 aerial layout at bird-top. Rear low block outline is lidar-guess; aerial shows an L-shaped low rear step that is not verified. Re-check rear block u 86.6-107.6, w 73.3-93.4 against OSM ring. |
| Heights | 11/15 | CLOSE | 4 floors and 17.8 m eave read right in sw and se views. Turrets only ~3 m above the parapet, plausible. Floor bands at 1.6/5.8/9.9/13.9 are estimated; photo bands look about 4.0 m apart, fine. Can only verify to about 10 percent from low-res SV. |
| Roof | 4/10 | OFF | Flat slate-grey top with stone crenellated parapet. Photos show a dark metal eave band (sv-sw, wiki-2022) and the 2013 aerial shows Flemish-gable skylight parapets on the long eaves with sloped roof panels. Fix: replace crenellations on the two long wings (u 73.5-86.5 and 107.6-120.6, both long edges) with a plain parapet 0.6 m plus a dark-metal (#2b2f33) eave band 1.2 m tall below the top; add 5 gable stubs per long eave, 1.6 m high, 4.5 m pitch. |
| Facade | 7/15 | OFF | Wall tone, rusticated base and floor bands good. Every window is a pointed arch; references (sv-ne-h225, sv-sw-h45, wiki-2022) show rectangular 2-3 light mullioned windows on floors 2-4 and an arched triple-light row only in the raised basement. Fix: set non-turret windows to rectangular, 1.1 m x 2.0 m, grouped in 2 to 3 lights; keep arches only at y 0.4-1.6 m basement row. Basement row currently absent: add windows at y 0.3, h 1.1, arched, 3 lights, one group per bay. |
| Site parts | 10/25 | OFF | Six parts shown by photos, about 4.2 pts each. Entrance stair 2.5 (CLOSE: width 4.2 m, rise 1.4 m present but tiny and skewed in se-clean, no steps legible). Arched entrance 1.0 (OFF: render shows a thin dark bar, not a 3.3 m deep arch; no visible opening). Landing and walk 3.0 (MATCH-ish, wiki-2022 shows a plain flat landing). Rear screen wall with gate 2.5 (CLOSE: nw-clean shows a continuous featureless 30 m grey slab; photo shows panelled wall with piers and a gate gap near the east end; no gate). North terrace wall 0 (missing, seen at right of sv-north-h180). Raised basement arched windows 1.0 (base course exists, no windows). |
| Colors | 7/10 | CLOSE | Limestone tone close to photos. Slate roof should be dark metal; the base course reads too grey-green next to the buff wall (photo base is same buff, slightly darker). |
| Regressions | 5/5 | MATCH | No other building spec changed; tests and build pass. First round, no prior match to regress. |

## Builder's known mismatches, confirmed
1. All windows arched: confirmed, OFF (facade -8).
2. Flemish-gable skylight parapets: confirmed missing (roof).
3. Flat slate roof vs dark eave band: confirmed (roof).
4. Rear wall and gate guessed: confirmed, wall is a solid uniform slab with no gate gap, 2.4 m tall vs photo ~2 m; the span is u 70-100 but photo shows wall ending at a gate pier. Fix: split into two slabs with a 2.5 m gate gap at u 88-90.5, add 0.5 m piers every 6 m.
5. North terrace wall missing: confirmed.
6. Entrance never viewed: the arch is not legible in se-clean or bird-front-clean. In wiki-2022 the arch is a ~3.5 m wide, ~5 m tall round-headed recess set between the turrets with a dark glazed door, and a landing with two low planter walls either side, not the cheek-block stair. Judged OFF for arch, CLOSE for stair.

## Ranked fixes (points recovered)
1. Facade windows: rectangular mullioned (1.1 x 2.0 m, 2-3 lights) on floors 2-4, arched triple basement row at y 0.3-1.4 m. About +7 facade, +2 site.
2. Roof: dark metal eave band 1.2 m on long wings, plain parapet, 5 gable stubs per long eave. About +4 to +5.
3. Entrance: make the arch an actual 3.3 m x 4.6 m recess visible in the front wall (carve or place dark inset 0.5 m deep with a lighter arch surround), widen landing to 6 m with two planter walls 0.8 m tall. About +3.
4. Add north terrace wall (stone, about 1 m tall, along the north lawn edge, from sv-north-h180, position approximate; needs imagery). About +4.
5. Rear screen wall: add 2.5 m gate gap and piers, 2.0 m height. About +1.5.

## Could not judge
- West face and the north-east view: tree and fence blocked (sv-west-h90-blocked, sv-ne-blocked-2013), so west-wing window rhythm and rear corner are unverified.
- Roof structure beyond the 2013 aerial: no Google 3D, no clear top-down. A current oblique or drone shot of the rooftops would settle the gable stubs and eave band.
- Terrace wall position: sv-north-h180 is tree-blocked; a winter-leaf-off Street View or a close photo from the north-east lawn would unblock it.
- Entrance stair detail: the SE corner Street View is low-res; a straight-on front photo at eye level from about 15 m west would unblock arch and stair sizes.

## December 28, 2026 facade revision

Furman Hall (way/261715434). Extended divided sash, stone sills, limestone courses and piers around the wings. Returned the metal eave trim around the ends and added parapet stops, high gallery lights and tower tracery. The service wall has stone relief where the auditorium has no windows. Eight matched daylight views cover the four faces and corners. All 104 window groups and three doors passed the terrain-aware opening check. Two witch hazels moved 0.25 m and 0.50 m onto open ground to clear the stonework.

Near geometry went from 18,484 triangles in five meshes to 18,136 in three. Far geometry went from 6,475 triangles in four meshes to 11,621 in two. Laptop frame rate is unmeasured. The earlier score is historical. The game comparisons do not establish a new reference score.

## Still open

1. Verify obscured western and rear bays and the parapet stops against current unobstructed photos. The long elevations use spacing from the registered room plans.
2. Verify the entrance stair and arch dimensions, north terrace position and rear screen gate. Those site features were outside this revision.
