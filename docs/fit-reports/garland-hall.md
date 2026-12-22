# Garland Hall (slug garland) fit report, round 3 (final)

Branch fit/garland, commit 2460da9. Rubric-only score (tools/fit/score.ts does not exist). Denominator 100.

## Score: 67 / 100 (round 2: 61, delta +6). Does NOT reach 90.

Freshness: clean set mtimes 19:49:52 to 19:50:07, after the last edit; normal set (19:35 to 19:37) is stale and ignored.
`git diff c209ea5 -- shared/buildingSpecs.ts`: only the Garland entry (wall brick_rect, needsPhoto false, massing GARLAND), the GARLAND import, and the two new tone names added to the Volume.solidWall and SlabTone unions. config.ts adds only the garlandPanel and garlandGlass keys. Both tones are referenced only in shared/fitGarland.ts. Shared tones and other buildings unaffected.
npm test: pass (62 files, 360 tests). npm run build: pass (chunk size warning only).

| Item | R2 | R3 | Delta | Verdict |
|---|---|---|---|---|
| Plan (20) | 13 | 14 | +1 | CLOSE |
| Heights (15) | 10 | 11 | +1 | CLOSE |
| Roofs (10) | 7 | 7 | 0 | CLOSE |
| Facade (15) | 10 | 10 | 0 | CLOSE |
| Site parts (25) | 11 | 14 | +3 | CLOSE (barely) |
| Colors (10) | 5 | 6 | +1 | CLOSE |
| Regressions (5) | 5 | 5 | 0 | MATCH |

## Per item
**Plan 14/20.** Overhead shows wings, addition and a blue top-floor block. Chamfer kept. Addition footprint and north end still unverified (no overhead reference).
**Heights 11/15.** Entrance bay now 18.2 m (was 20); in west-clean it sits just above the 17.1 m wall with a parapet, like futurevu. Addition 20 and 22 m still estimates.
**Roofs 7/10.** Parapet and set-back glass top present. Top floor is a small block at the north end only in overhead; no metal cap.
**Facade 10/15.** Unchanged by design: grouped windows and limestone ground-floor windows skipped. Windows are one repeating brick_rect size; base is windowless stone 4 m. Fix: groups of 2 or 3 narrow 0.9 x 2.0 m windows on brick floors, 1.4 x 2.2 m windows in the stone base (+3).
**Site parts 14/25** (about 3.6 per part, 7 parts).
- Entrance bay 3 of 4: piers, 2 x 3 m dark window recess, arched door all visible in west-clean. Arch still reads small (about 3.3 m visually vs 5 m) and the bay is flat grey without tracery. Fix: confirm arch 5 m; add 0.3 m stone string course at y 8 and 14.5 m.
- Stair 0.5 of 3.6: not readable in west-clean at eye 2.5 m. Door foot sits at grass level, no steps or cheek walls visible. Fix: raise the west camera to 6 m for review, and check stair w extent against the bay face (stair at w 123.2 flipped; steps should extend to w about 118).
- Planter walls 0.5: not visible in west-clean at all (hidden by the lawn or not rendered at that angle). Fix: verify the 1.5 m walls at u -190 to -175 and -168 to -153 are in view; extend 4 m past the stair.
- Glass ground floor of addition 1.5: now teal, not grey concrete. In south-east-clean it reads as a flat teal band with no mullions. Fix: add a 1.2 m vertical mullion rhythm or a darker 0.9 opacity glass with frame lines.
- Copper box 1.5: smooth panel, reads brick-red (#b5543d) not copper; acceptable. Parapet present.
- Ramp 0: not visible in any view. Ground rail 0: not visible. Paver walk 1.5: visible but no longer in frame at east.
**Colors 6/10.** Panel and glass tones improved; stone base still grey (#77776a) vs cream; glass top floor too small to read.
**Regressions 5/5.** Wing gables and plan hold.

## East camera at 55 m
Now blocked: east-clean frames a neighbouring 3-storey brick building in the foreground, with only the top of the Garland addition (red panel and crenellated parapet) visible behind it. Not usable for judging the east face. Fix: move the east eye to u -190, w +45 from the addition east face and raise to 10 m, or shoot from the north-east where north-east-clean shows a wing and the addition corner.

## Reaches 90?
No. 67 of 100. The 23 point gap is mostly facade windows (about 5), stair and planter and ramp visibility (about 8), addition and heights unverified (about 6), colors (4).

## Top 5 remaining fixes
1. Make stair, planter walls and ramp visible and correct: stair steps to w 118, cheek walls, ramp seen from the south-west; use a 6 m west review camera (+5).
2. Facade windows: grouped 0.9 x 2.0 m narrow windows, 1.4 x 2.2 m windows in the stone base (+4).
3. Glass ground floor mullions and a larger pale-glass top floor (22 m to the full addition footprint) with 0.4 m metal cap (+3).
4. Stone base color #77776a to #c9bfa8 and entrance bay string courses (+2).
5. Reframe east camera past the neighbour (+2, enables judging).

## Could not judge (denominator kept at 100)
East and north faces of the addition, exact addition height and north end, ramp and stair riser count, wing north and west faces, gable-head details. Capture: eye-level east and north-east photos from the paver plaza (about 20 m from the addition), a Google 3D overhead of the addition footprint, and a close west photo of the stair and planter walls.

## December 2026 exterior revision

The university's opening-day exterior photograph shows three rows of narrow windows across the red panels, a full-height glazed end with a dark frame grid, and a three-window central group flanked by single windows on the neighboring masonry pavilion. The model follows those different treatments. The glazing contractor identifies an extra-dark-bronze anodized finish. The cladding contractor identifies the red panels as fiber cement. The earlier copper description above has been superseded. Frame spacing, individual window sizes, the concealed ends of the panel rows, and the fitted addition height are estimates. [Vanderbilt reopening photographs](https://news.vanderbilt.edu/2025/09/18/a-visionary-building-for-the-future-garland-hall-opens-its-doors-after-transformative-renovation-addition/) · [MP Drafting glazing package](https://mpdrafting.com/insights/vanderbilt-garland-hall-curtain-wall-shop-drawings/) · [MillerClapperton cladding description](https://www.linkedin.com/posts/the-miller-clapperton-partnership-inc-_located-in-nashville-tn-vanderbilt-university-activity-7439657349314678784-O-Hr)

The west entrance photograph shows wooden double doors behind a deep pointed arch, a vaulted ceiling and a three-part window above the entrance. The model moves the interactive door to the rear of the vestibule, gives its pointed mouth and inside walls depth, and joins the landing to the stair and side ramp. The foot of the front stair follows the baked terrain, about 3.1 m above the building's lowest sampled ground. The threshold rises 1.71 m from that approach. Vault depth and rise are estimated from the photograph. [West entrance close-up](https://news.vanderbilt.edu/files/IMG_0872-1-scaled.jpg) · [Skanska completion account](https://www.skanska.com/us/en/media/press-releases/2025/skanska-nashville-announces-completion-of-vanderbilt-universitys-garland-hall)

The Library Lawn photograph in Vanderbilt Special Collections shows repeated groups of three tall sashes with a shared sill. It provides a better guide to the lawn-facing opening proportions than the stock window pattern. The west approach now has those groups and pale sills, with pale stone jambs and three upper lights in each wood door leaf. Spacing on the side returns is inferred. [Vanderbilt Special Collections lawn view](https://commons.wikimedia.org/wiki/File:Garland_Hall_Library_Lawn.jpg)

## 2026-12-22 exterior against the walking video (fixes applied, not re-scored)

Source: the user's own walking video, about 40 stills, compared from the same standing points (views fit-garland-video-013 to -116). Heights come from a camera fit on one still of the south face, checked against the lidar height of the historic wing, about 0.4 m either way.

- East face moved from w 160 to w 157. The white storey, skylights, roof strips and glass end moved with it. The 2025 addition now lives in shared/garlandAddition.ts and the wall parts in shared/garlandKit.ts.
- South pavilion: Flemish bond orange-brown brick with pale mortar, cream ashlar base, stepped parapet, buttress and pier, carved stone blocks, tall slot windows in real holes, piers on the east return.
- Glazed joint: set back 1.2 m, dark glass with green bands, green round column, double door on the terrace.
- Red wing: maroon panels in long courses with fine dark joints, ten window groups in three rows. The black strip beside each window in the video is the side of a reveal about 0.3 m deep, not a vented panel, so it is modelled as a deep black opening.
- Ground floor: near black reflective glass with a shallow room, green columns and light lines behind it. Glass door and transom at the north end of the panels.
- Glass north end: large panes, floor lines, columns behind the glass, no corner post, and a 0.9 m recess with the lobby doors beside the old wing.
- Historic wings: red-brown brick, coursed gables, black frames with pale shades, and windows of one, three and one on the north gable at every floor. The south face now has its oak doors, limestone surround and bay from the video.

### Still open

- The south doors, joint door, north-east door and lobby doors are drawn shut. Only the west door opens, as before.
- The roof and white top storey are not in the video. They follow the October 2025 Earth top-downs and are estimates.
- Carved blocks are stepped boxes, not true curved scrolls.
- The brick inside each large gable arch is a flat colour, not coursed.
- Reflections in the glass show the sky and simple block buildings, not the garden or trees.
- The west half of the south face is only seen at a distance in the video, so its window spacing mirrors the east half.

## 2026-12-22 rock garden, grounds and the "Condition of Man" (not scored)

Source: two walking videos by the user (December 2026) for looks and spacing, Google Earth top-downs of 2025-10-12 for plan positions. Neither is in the repository. Views: fit-garland-garden-028 to -113 and fit-garland-garden-top. This replaces the older rock garden scored in garland.md.

- Ground: a curved herringbone walk with buff edge bands and plain-bond bench bays, two terraces with stairs, a plank-pattern plaza, stone planters and seat walls, a stepped sill wall under the glass, and beds of pine straw, mulch and leaf litter (shared/garlandGarden/hardscape.ts).
- Rocks: 21 stones, each shaped and coloured on its own, including the split pillar, the fossil log and the pedestal stone (shared/garlandGarden/rocks.ts).
- Planting: December state, with bare and turning trees, hydrangeas, asters, grasses, ferns and groundcover (shared/garlandGarden/plants.ts). The rest of campus stays green.
- Leaves, revised at the user's request the same day: every garden leaf has a rounded outline, and the mounds and hydrangeas are instances of the campus shrub, so they wear the same drawn leaf bundles as the trees (src/world/gardenBushes.ts).
- Furniture: curved rails, slatted benches, rock labels, the ROCK GARDEN sign, cafe tables and lanterns (shared/garlandGarden/furniture.ts).
- Statue: the bronze ring and its four figures on a stone disc, between Calhoun, Garland and Benson (src/world/conditionOfManStatue.ts). Revised at the user's request the same day: its bed and the two islands beside it are the campus lawn now, not soil, leaf litter and liriope, so the ground matches the grass around it. The cobbles and plaque stay.
- Cost: about 231,000 triangles for the whole site, of which 83,000 to 160,000 are drawn when standing in the garden, 111,000 from 40 to 100 m and 51,000 past that. The garden is cut into ten tiles (src/world/levelTiles.ts, CONFIG.siteLod). A tile shows its full version within 20 m and a light one with the same colours and bulk past that. Players bump into the light rocks.

### Still open

- Positions are good to about half a metre in the garden and a metre at the statue. Wall heights and stair sizes are read by eye.
- The Divinity School wall beside the walk keeps its older, plainer brick.
- The path north of the triangle bed is plain tan. The video shows pavers.
- Garden plants cast no shadows. Trees near the statue are fuller and greener than in the video, and the red hydrant is missing.
- Posters, banners and temporary boards in the video are left out on purpose.
