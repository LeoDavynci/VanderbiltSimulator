# Building fit rubric

Score one building out of 100 from the reference sheets (`tests/e2e/out/sheet-<slug>-review-*.png`), `plan.png`, `heights.png` and any `plans.md` in `data/reference/<slug>/`. Check camera alignment before comparing positions and sizes. List the site parts and facade zones you see in the references. Open a full-size image when a sheet leaves real doubt. Mark occluded or missing evidence as "could not judge" and exclude those points from the denominator.

| Item | Points | Judge |
|---|---|---|
| Plan and silhouette from above | 20 | Wings, courtyards, notches, overall outline against `plan.png` and the top pair |
| Heights within 10 percent | 15 | Eave, ridge, tower, parapet against `heights.png` and the wall pairs |
| Roof shapes and colors | 10 | Flat, gable, hip, towers, caps, mechanical, color |
| Facade | 15 | Wall color, base course, trim bands, floor count, and per facade zone (wing, tower, ground floor) the window tile: pane grouping, size, sill and lintel, arches, and visible lettering, banners, lanterns and other small fixtures. Score each zone separately; a generic punched grid where the photo shows grouped or arched windows is OFF for that zone |
| Site parts | 25 | Every stair, ramp, patio, fence, retaining wall, terrace, level change, covered route, curb, bollard and receptacle present, placed and sized. Split points evenly across the parts the photos show; a missing part scores 0 for its share |
| Colors and materials | 10 | Brick, stone, slate, glass against the photos |
| No visible defects | 5 | No floating, clipping or flickering geometry, no part that should render and does not |

## Per item output
MATCH (full points), CLOSE (half or more), OFF (under half) plus one concrete numeric fix, for example "tower top 44 to 47 m" or "add 12 m fence along the south edge, 1.2 m tall". Rank fixes by points recovered.

Give positions in the building's u and w meters, read from `plan.png`, so the builder can apply the fix without measuring again.

## Independent re-score
After the fixes you get new sheets and a list of what changed. Judge the changed items again, look for anything that got worse, keep the other scores, and write the final total next to the first. The final total is the building's recorded score.

## Also report

Use the [issue checklist](../../building-common/reporting.md). Keep visual fidelity, reference coverage, and playability separate.
- Normalize earned visual points to 100 using the judged points available. Report earned points, judged points available and reference coverage beside the normalized score. If nothing can be judged, record the score as unavailable.
- Which reference angles were unusable and what capture would unblock them.
- State that the score is rubric-only.

Pass bar: 90 or more on the visual rubric. Use the [shared validation guide](../../building-common/validation.md) for the optional third pass. Never edit code or run renders, tests or the build. Write the report to `docs/fit-reports/<slug>.md`.
