# Stevenson exterior review · 19 December 2026

Selected references 01–08, 10–15 from the [Facilities tour](https://storymaps.arcgis.com/stories/0b7251732d8b4d5ba8bbc6b852c0a0f0), [sculpture map](https://www.vanderbilt.edu/incunabula/sculptures/), [library diagram](https://cdn.library.vanderbilt.edu/wp-content/uploads/2023/08/science_tn_2018.pdf) and [SC5 exit descriptions](https://cdn.vanderbilt.edu/vu-sub/wp-content/uploads/sites/282/2023/05/20235839/SC5_general_evacplan.pdf). Keep the pre-demolition SC6 tower per reference 15. NMR and the proposed tower were excluded.

The location of Ascension on the spiral drum follows the user's observation. Its mounting, the adjacent bust, the art panel in the library passage and the exact positions of the rear exits are estimates. The score below predates this work.

# Stevenson Center fit validation, round 3 (final) (complex way/544597163, Mathematics way/544413713)

Method: rubric-only (tools/fit/score.ts does not exist, so no silhouette or edge score). Same scale and weights as rounds 1 and 2.
References: data/reference/stevenson/ only. No grey structure shots.
Renders: all 12 clean images viewed, written 16:59:49 to 17:00:08, all newer than the last source change (16:52:13).

## Score: 89 / 100. Round 2: 83. Round 1: 63. Pass bar 90 not met.
npm test: PASS (379 tests, 65 files). npm run build: PASS (chunk size warning only).
The margin is 1 point, which is within the judgment noise of an eyeball rubric.

| Item | Pts | Result | R3 | R2 | R1 | Basis |
|---|---|---|---|---|---|---|
| Plan and silhouette | 20 | CLOSE | 19 | 18 | 17 | Outline matches ge-top; west plant is now four units. Curved and bevelled walls remain rectangles. |
| Heights | 15 | CLOSE | 13 | 13 | 13 | Unchanged. Lidar meters not checkable from photos; NE stair tower 36 m is an estimate. |
| Roofs | 10 | CLOSE | 8 | 8 | 6 | Hoods are taller and ribbed, but the crown still reads as a plain box with small ribbed caps. Photos show tall tapering housings and canted units under the crown edge that dominate the north and east views. |
| Facade | 15 | CLOSE | 13 | 12 | 7 | Five zones MATCH at 1.5, five CLOSE at 1.1. |
| Site parts | 25 | CLOSE | 22 | 19 | 8 | 8.0 of 9 parts. |
| Colors and materials | 10 | CLOSE | 9 | 8 | 7 | Link glass is lighter blue and gravel is grey. Glass and gravel are still flat, untextured fills. |
| No regressions | 5 | MATCH | 5 | 5 | 5 | Earlier matching features still match. |

## Facade zones
| Zone | Result | Remaining difference |
|---|---|---|
| South tower west face | MATCH | Taller windows in narrow bays with the top row. |
| South tower south face | MATCH | Blank brick with offset horizontal slits and two top panels. |
| Slab and south tower east face | MATCH | |
| Glass stair link | MATCH | |
| Tan stair tower | MATCH | |
| Recessed ground storey | CLOSE | Openings now fill the bays. A dark red strip shows along the foot of the cream wall (door-link, se); pier heads are not chamfered. |
| Chemistry brick | CLOSE | Pale band at every floor and slightly denser windows than the photo. |
| Chemistry pale north face | CLOSE | Window groups now horizontal; little of the face is visible, low confidence. |
| Mathematics upper floors | CLOSE | Loggia reads as flat glazing from the front and lacks the rounded opening heads. |
| Mathematics arcade | CLOSE | Deeper, with band and clear door. More ground windows than the photo and no shaped column heads. |

## Site parts
| Part | Credit | Remaining difference |
|---|---|---|
| Gas tank pad and iron fence | 1 | |
| West entry walk | 1 | |
| West bike rail and racks | 0.75 | Hoop racks overlap the rail line and do not read separately (w). |
| West gravel beds and boulders | 0.75 | Flat grey beds; boulders are stacked pale blocks. |
| Mathematics entry paving | 1 | Now reaches the red door. |
| Mathematics planter wall | 0.75 | Shrubs are green boxes. |
| Mathematics brick forecourt and racks | 1 | |
| South tower paved apron | 1 | |
| South service yard and parking | 0.75 | Now about 31 x 25 m; cars are plain boxes. |

## Remaining mismatches, ranked (points recoverable)
1. Site, up to 3: shaped cars and shrubs, textured gravel, rounded boulders, move the west racks about 1 m clear of the rail.
2. Roofs, up to 2: larger tapering hoods starting nearer the 38 m crown roof and reaching further west; canted units under the crown edge.
3. Facade, up to 2: remove the red strip at the ground storey foot, drop most chemistry floor bands, shaped Mathematics column heads and loggia depth.
4. Heights, up to 2: confirm the NE stair tower height.
5. Plan, up to 1: bevelled and curved wall corners.
6. Colors, up to 1: glass and gravel variation.

## Could not judge
- Absolute heights in meters.
- No grey structure shots or floor plans, so notches and setbacks rest on textured imagery.
- Ground level of the west and north faces and the west half of Mathematics: hidden by trees.
- West and north Street View is from 2013, older than the 10/2025 Google Earth imagery.
- Frame rate, draw calls and walkability: not measured.
- To unblock: leaf-off ground photos of the west and north faces, a close oblique of the chemistry crown from the west, and grey structure shots.
