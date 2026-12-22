# Divinity School (Vanderbilt Divinity School and Benton Chapel) fit report, round 3

Scale: building-fit rubric (.claude/skills/building-fit/rubric.md), 100 points, same as rounds 1 and 2: Plan 20, Heights 15, Roofs 10, Facade 15, Site parts 25, Colors 10, No regressions 5.
Method: clean renders judged first against the Google Earth frames in data/reference/divinity. Render PNG mtimes 19:48 to 19:58, newer than commit bc4b2d8 (19:46:47) and shared/fitDivinity.ts (19:46:03), so no re-render was needed. Score is rubric-only (tools/fit/score.ts does not exist).
Lidar-held values (nave south -201.6, court roof -169.8, tower 33.9, narthex eave 13.8) are not penalised.

## Total: 90 / 100 (round 1: 78, round 2: 85). Nothing excluded from the denominator.

Tests: npm test 594 passed, 0 failed (96 files; Kissam flake did not trigger). npm run build passes (chunk size warning only).

| Item | R1 | R2 | R3 | Verdict |
|---|---|---|---|---|
| Plan and silhouette | 17 | 18 | 19 / 20 | MATCH |
| Heights | 13 | 14 | 14 / 15 | MATCH (near) |
| Roofs | 8 | 9 | 9 / 10 | MATCH (near) |
| Facade | 10 | 12 | 13 / 15 | CLOSE |
| Site parts | 17 | 20 | 22 / 25 | CLOSE |
| Colors and materials | 8 | 7 | 8 / 10 | CLOSE |
| No regressions | 5 | 5 | 5 / 5 | MATCH |

## Round 2 fixes, judged
1. Brick toward 0x84443b: CLOSE. Sunlit brick on the chapel south gable now reads as a warm medium red-brown, clearly better than round 2, but still a little darker and more purple than the salmon-red in south-face.png and oblique-h045. Fix: divinityBrick 0x84443b to about 0x93493d (one more half step), keep shaded faces as is.
2. North range windows smaller, 2.2 m bay (brick_divinity_small): CLOSE, near MATCH. north-clean now has tighter, smaller windows and reads closer to north-face.png. The reference face is still darker and the lower two floors are denser near the entrance. Fix: optional, window width 1.2 m to 1.05 m within 12 m of the entrance frame; darken the north range brick about 10 percent (shade tone only).
3. Dark ground strip west of the walk: MATCH as far as judgeable. walk-clean now shows dark ground under the railing against the wing wall, matching the dark gap in walk-top.png; Garland's walk and railing untouched. Cause of the gap in the reference is still unproven (no eye-level photo).
4. Chapel south stair as one flight, width 4, bare ends: MATCH. door-chapel and south-clean show one flight under the door with no flanking stubs.
5. North apron w 182..199.5, dark landing: MATCH. north-clean shows a dark stone landing wider than the frame, like north-face.png.
6. Cloister strip replaced by two flat one-storey end blocks, open middle: MATCH for what can be seen. bird-overhead-clean and earth-h045-clean show two small brown flat blocks at the court's south ends with an open lawn between, consistent with the tree-filled court in top.png. Nave south end held at -201.6 per lidar: not penalised.

## Plan and silhouette (19/20) MATCH
U of west wing, north range, nave with west-side tower, east range, brown court roof, open court with two small end blocks: all agree with top.png and oblique-h045. Remaining: nave runs about 1 m shorter than the reference at -201.6 (lidar held, not penalised); the east range stub at 21st Avenue reads a few percent short in bird-overhead. Fix if wanted: east stub east end +1.0 m.

## Heights (14/15) MATCH (near)
Tower, nave ridge, wing ridge, north range eave all read right at lidar values. Wing ridge still looks a touch flatter than the reference's copper pitch in oblique-h045 (ridge +0.8 m would match; lidar says leave). Narthex ridge about 0.5 m low vs north-face.png, held to lidar.

## Roofs (9/10) MATCH (near)
Verdigris standing seam, hip on the north range, brown court membrane, vents, stacks all present. Ridge caps and aisle roof seams slightly coarser than the frames. Fix: ridge cap thickness 0.25 m to 0.15 m, seam spacing 0.9 m to 0.7 m on the wing roof (about 0.5 pt).

## Facade by zone (13/15) CLOSE
- West wing walk face: could not judge (no eye-level photo); plausible.
- West wing south gable (five strips): MATCH.
- North range north face: CLOSE (see fix 2), now near MATCH.
- Nave pierced screen, tower, aisles, east gable, chapel south gable window: MATCH.
- Deduction: north range density near the entrance and overall face darkness.

## Site parts (22/25) CLOSE
- North entrance frame, doors, 9.5 m stair, dark apron: MATCH.
- Chapel south door, window, single-flight stair: MATCH.
- East gable door and glazed block: MATCH.
- Walk side dark strip and railing: CLOSE (cause unproven; render now plausible).
- Cloister end blocks: MATCH within what trees allow.
- Downpipes, stacks: present, CLOSE.
- Tower courtyard door, courtyard lawn, forecourt grade: could not judge (trees). Points held at full share on those; the 3 lost points are the unverifiable walk side, minor trim and downpipes.

## Colors and materials (8/10) CLOSE
Copper green and limestone MATCH. Brick still about 8 percent too dark and purple in sun (see fix 1).

## No regressions (5/5)
South gable, tower, east gable, roofs, walk view and bird view all still match. No view got worse than round 2.

## Could not judge
- Eye-level west wing facade, walk-side steps and wall base, cause of the dark strip in walk-top.
- Tower-foot court door, courtyard lawn, forecourt grade (trees). westwing-0 and westwing-2 are failed captures.
Capture that unblocks: phone photos along the white brick walk facing east at two spots, the north entrance from 15 m, the chapel south door from 10 m.

## Ranked fixes (all small; pass bar of 90 is met)
1. Brick tone: divinityBrick 0x84443b to about 0x93493d (about 1 pt).
2. North range: window width 1.2 m to 1.05 m near the entrance, shade tone 10 percent darker (about 1 pt).
3. Wing roof detail: ridge cap 0.25 to 0.15 m, seam spacing 0.9 to 0.7 m (about 0.5 pt).
4. Wing ridge +0.8 m only if a second lidar read allows (about 0.5 pt).

## Refinement 2026-12-22 (fixes applied, not re-scored)
Source: three private phone photos taken on the walk between Benton Chapel and Central Library (not committed), checked against lidar and the overhead view.
- South front rebuilt (`shared/gabledWall.ts`, `shared/chapelFront.ts`): brick gable with stone coping, a splayed stone portal, leaded window, amber screen, paired doors with grilles.
- Two brick and stone flights, a flagged terrace and forecourt, planter walls, gold banded posts, iron fence along the walk.
- Open south cloister with pointed arches under a copper gable, in place of the two flat end blocks.
- Slimmer tower and spire with a cross, warmer brick, three dawn redwoods on the lawn in autumn color.

## Still open
- Cloister arch pitch and height are by eye: the trees hide it from the lidar and only its far side shows in the photos.
- Lamps use the campus globe. The photo shows an acorn lamp on a fluted post.
- Leafy trees stand where the December photos show bare ones: the game has one season.
- Ranked fixes 2 to 4 above.
