# ROTC block fit report

**Score: first 87.4, final 92.2 / 100** (footprint weighted). Rubric-only, from contact sheets, plan and lidar heights.

| Building | Footprint m2 (approx) | Score |
|---|---|---|
| VU ROTC (way/792242791) | 1770 | 89 |
| Childcare (way/837307990) | 850 | 84 |
| Brick house 1810 (way/837311161) | 170 | 89 |
| Grey house (way/837311163) | 260 | 87 |

## VU ROTC: 89
| Item | Pts | Result |
|---|---|---|
| Plan | 19/20 | MATCH |
| Heights | 14/15 | MATCH |
| Roof | 8/10 | CLOSE, too light and tan |
| Facade | 13/15 | CLOSE, brick dark on the west front |
| Site parts | 22/25 | Steps, planters, garden wall, canopy, flagpole, walks present. Big anchor reads as grey posts |
| Colors | 8/10 | CLOSE |
| Defects | 5/5 | MATCH |

## Childcare: 84
| Item | Pts | Result |
|---|---|---|
| Plan | 18/20 | MATCH |
| Heights | 13/15 | CLOSE, no roof ridges |
| Roof | 6/10 | OFF to CLOSE, one flat brown plane instead of shallow gables |
| Facade | 12/15 | West gable front good, window tiles smaller than photo |
| Site parts | 22/25 | Playground, patio, walk, wall present. Sign about 1.5x too big |
| Colors | 8/10 | CLOSE |
| Defects | 5/5 | MATCH |

## Brick house 1810: 89
| Item | Pts | Result |
|---|---|---|
| Plan | 19/20 | MATCH |
| Heights | 14/15 | MATCH |
| Roof | 7/10 | CLOSE, aerial roof is near black |
| Facade | 13/15 | Awnings good, "1810" missing |
| Site parts | 23/25 | Yard, logs, trough, benches present |
| Colors | 8/10 | CLOSE |
| Defects | 5/5 | MATCH |

## Grey house: 87
| Item | Pts | Result |
|---|---|---|
| Plan | 19/20 | MATCH |
| Heights | 14/15 | MATCH |
| Roof | 8/10 | CLOSE |
| Facade | 12/15 | Window layout matches, photo wall is smooth painted |
| Site parts | 23/25 | Parking, AC units, hedge present |
| Colors | 7/10 | CLOSE, speckled stone texture and darker |
| Defects | 4/5 | Banded shading on the south gable |

## Ranked fixes
1. Childcare roof (u -283..-305, w 548..576): shallow gables with ridges running along w at u -287, -296, -304 (ridge 4.9 m), valleys at u -283, -291.5, -300 (4.4 m).
2. Big anchor (w 535, u -382): rebuild as an anchor, shank about 4 m, stock and two curved arms about 2.5 m across.
3. ROTC roofs: #9a876c to about #7d6a52.
4. Grey house walls: smooth paint about #9c9a93, no stone speckle.
5. Childcare sign board at the west front: scale by 0.65 (about 1.6 m wide).
6. ROTC west front brick: lift toward orange red, about 15 percent lighter.
7. Grey house south gable (u -402 face): remove the banded shading under the eaves.
8. Brick house roof: about #4a4238.
9. Brick house south wall: add "1810", letters 0.35 m, near the east end.
10. Childcare west front windows: panes about 20 percent larger.
11. Move the two black bins off the Edgehill frontage (about w 630, u -408).

## Second look
| Building | First | Final | Changed items |
|---|---|---|---|
| VU ROTC | 89 | 93 | Roof 9, site 24 (anchor), colors 9 |
| Childcare | 84 | 91 | Heights 14, roof 9, facade 13, site 24 |
| Brick house 1810 | 89 | 93 | Roof 9, facade 14, colors 9 |
| Grey house | 87 | 90 | Facade 14, colors 9, defects 3 |

Worse: the banded shading on the grey house south gable shows more clearly on the smooth paint. From straight above, the new childcare roof tones taper into thin dark wedges. The ROTC west front brick still looks the same dark tone.

## Still open
Checked against the pictures and applied: ranked fixes 1 to 6 and 8 to 11. The three childcare gables were already modeled; their slopes and valleys now differ in tone so they show from above.
- Fix 7, banded shading on the grey house south gable: unfinished. The bands remain with smooth paint and with a plain roof, so the wall and roof finish are not the cause. They look like shadow map steps under the short gable overhang, which is shared engine code (not confirmed).
- Fix 2, no stock on the big anchor: the photo shows a stockless anchor, so it has the shank, shackle and two curved palms only.
- Fix 3: the aerial measures #8a7d69 on these roofs, so they are #857866, not #7d6a52.

## Unusable angles
The ge u and w views are too distant and tree covered for facades. No ground photo of the ROTC north and east faces or the Childcare north and east faces.

Change log: 2026-12-25, first full fit from the 2026 aerial, 2022 lidar, Google Earth and Street View, with one fix round.
