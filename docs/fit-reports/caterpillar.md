# Fit validation report: Caterpillar Financial Center and parking deck (`way/592153817`, `way/770802842`)

**First score: 88 / 100. Final score (second look, 2026-12-25): 94 / 100 (rubric-only). Pass bar 90: PASS.**
Denominator 100. The Loews side of the shared plaza (above about u 137) is not scored. Trees, cars and people are hidden in the renders on purpose.

## History

- Round 1 (2026-12-22): 42 / 100.
- Round 2 (2026-12-22): fixes applied, not re-scored.
- This round (2026-12-25): the model was rebuilt from measured photos and scored from scratch.
- Second look (2026-12-25): fixes applied and re-scored, 94 / 100.

## Inputs

`tests/e2e/out/sheet-caterpillar-1.png` to `-6.png`, `plan.png`, `heights.png`, the full-size references, and the clean renders `fit-caterpillar-{front,back,left,right,entry,grade,oblique-a,oblique-b}-clean.png`.

## First score (88)

| Item | Max | Score | Rating |
|---|---:|---:|---|
| Plan and silhouette from above | 20 | 19 | CLOSE |
| Heights within 10 percent | 15 | 15 | MATCH |
| Roof shapes and colors | 10 | 9 | CLOSE |
| Facade | 15 | 13 | CLOSE |
| Site parts | 25 | 21.5 | CLOSE |
| Colors and materials | 10 | 8 | CLOSE |
| No visible defects | 5 | 2.5 | CLOSE |
| **Total** | **100** | **88** | |

## What matches

- Tower, two-story podium, SW wing, penthouse with its curved SE side, and deck outlines follow the plan and the top pair.
- Tower parapet, podium and SW wing heights line up in the matched cameras. The penthouse screen reads about 1 m high at most.
- SE and NW faces have three glass bays between precast wings, nine window rows, the CATERPILLAR sign in the right place and size, the entry canopy with 2120, and the notched corners.

## Facade by zone

| Zone | Rating | Note |
|---|---|---|
| Tower SE and NW faces | MATCH | Bay widths and window columns line up |
| Tower glass curtain walls | CLOSE | Vertical mullions are broken and uneven, with dotted noise in the aerial views. The photos show a regular grid |
| Notched corners | CLOSE | Window slabs stand proud of the wall and read as little shelves on the silhouette |
| Brick podium and SW wing | MATCH | Two levels, light square blocks, arcade and railings |
| Entry | MATCH | Canopy, doors, number |

## Site parts

| Part | Share | Score |
|---|---:|---:|
| Drive circle, apron, sidewalks | 2.5 | 2.5 |
| Fountain | 2.5 | 2.5 |
| Monument sign, planting beds, hedges | 2.5 | 2 |
| Striped plaza | 2.5 | 2.5 |
| NE plaza islands, bollards, signs (u 114 to 137) | 2.5 | 1 |
| Arcade railings and entry canopy | 2.5 | 2.5 |
| NE terrace with pergola | 2.5 | 2.5 |
| Deck top: stalls, lanes, stair, ramp wall, huts | 2.5 | 2.5 |
| Deck street walls and garage entrance | 2.5 | 1.5 |
| SW service yard | 2.5 | 2 |

## Second look (final score)

New sheets and clean renders from 08:31 UTC. The tables above describe the first look.

| Item | Max | First | Final | What changed |
|---|---:|---:|---:|---|
| Plan and silhouette | 20 | 19 | 19 | Kept |
| Heights | 15 | 15 | 15 | Kept |
| Roof | 10 | 9 | 10 | Seams added |
| Facade | 15 | 13 | 13 | Better from the street, worse from the air. Corner finding withdrawn |
| Site parts | 25 | 21.5 | 24.5 | Islands and signs 1 to 2.5, deck walls 1.5 to 2.5, service yard 2 to 2.5 |
| Colors and materials | 10 | 8 | 8.5 | Redder granite, bluer glass matches the street photos |
| No visible defects | 5 | 2.5 | 4 | Entry strip, wall wedges and block trucks fixed |
| **Total** | **100** | **88** | **94** | |

Disputed findings, judged from the pictures:

- Corner windows: withdrawn. The stepped outline agrees with `ge-w1` and `sv-e-2`. The 4.9 m depth was not measured here.
- 0.9 m bollards: withdrawn. `sv-e-2` shows low blocks.
- 1.5 m mullion spacing: withdrawn. About 1.05 m (7 panes per bay) is consistent with the photos.
- Red parking sign and second yellow sign: withdrawn. They stand on the Loews side of the drive.

Got worse: the curtain walls in the aerial views (`ne`, `nw`, `se`, `oblique-a`). Brighter glass against thicker dark bars makes a blue speckled pattern where the photos show calm dark glass.

## Unusable or weak reference angles

- `sv-s-2`: a tree hides the SW half of the podium. A leaf-off frame from West End Ave would show the SW wing windows.
- `sv-e-2`: sun glare on the tower's notched corner.
- `ge-top`: tower shadow hides the NW face base and part of the deck.
- `sv-ne` has no matched render, so the deck wall was judged from `ge-w0` and the clean renders.

This score is rubric-only. Flicker cannot be judged from still frames.

## Still open

- Curtain walls, all tower faces: fade the bars with distance (or thin them to about 0.05 m beyond about 100 m) and darken the glass seen from above, so it does not speckle. Some verticals still look uneven at mid range.
- Frontage flower beds, about w -172 to -158, u 62 to 86: they read as loose red cubes in `photo1`. Make them a low continuous bed, about 0.3 m tall.
- A matched render for the `sv-ne` deck wall camera.
- The Loews side of the shared plaza is a separate task.
