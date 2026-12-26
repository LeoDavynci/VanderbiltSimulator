# Check registered interiors against fitted exterior windows

Run from the repository root. The check uses game-registered plans in `shared/interiors/` and generated exterior specs in `public/world/building-specs.json`. Run without arguments to see which plans have the inputs for a comparison. Use the exterior specs generated from the fit under review so the results describe that revision.

```bash
npx tsx tools/ready/accuracy.ts
npx tsx tools/ready/accuracy.ts featheringill-hall --datum-m=2.05
npx tsx tools/ready/accuracy.ts memorialGym --datum-m=5.2
```

`--datum-m` is the height of interior `y: 0` above the exterior massing base, in meters. Establish it from a known level or threshold. The isolated game interior's `elevation` is a separate coordinate. Exterior sill bands use the actual interior floor heights and assign an exterior window to the level containing its sill. A sill on a floor datum belongs to that floor. A tall window can span several levels while counting once.

The interior window coordinates come from the same plan layout the game renders, including each floor's frame. Candidates use explicit `exteriorWindow` wall openings and thin upright `exteriorWindow` fixtures. An exterior feature is a candidate when the center is within 1 m horizontally, the wall planes are parallel within 10°, and the exterior sill is in the same level. Multiple plausible candidates or claims are reported as ambiguous. A unique pair reports the gap perpendicular to and along the facade, vertical overlap, and signed interior-minus-exterior differences in sill, head and width. A pair can still have large residuals. Exterior feature numbers are 1-based indices into `massing.featureWindows`.

The check covers authored feature windows and explicit interior glazing. Generic interior `window` gaps, angled or custom interior panes, procedural exterior windows, slab glazing, and renderer clipping are outside its coverage. One exterior bay can correspond to several interior panes. Large differences may reflect masonry surrounds or window subdivisions. Treat ambiguous, missing, and unmatched entries as review leads. A reliable registration check still needs independently identified features kept out of the fit.

## Local comparison

- **Featheringill Hall.** Eight exterior thresholds are 2.05 m above the massing base. Jacobs north is at 1.44 m. With 2.05 m as the working datum, 60 interior glazing elements yielded two unique candidates against 263 fitted features, 16 ambiguous matches and 42 with no nearby same-level candidate. Floor 1 feature #11 was 0.58 m along the wall from the interior opening and about 2.11 m wider. Floor 2 feature #77 was 0.95 m away perpendicular to the wall and had zero vertical overlap. These results do not establish window alignment.
- **Memorial Gymnasium.** The south threshold gives a working datum of 5.2 m. The one eligible interior fixture paired with feature #5, with 0.14 m perpendicular and 0.70 m along the facade. Interior sill and head are both 0.20 m higher and the pane is 0.10 m wider. The glazing spans multiple levels, so this pair checks the large opening only.
- **Other registered plans.** Cook Out has fitted features and no eligible explicit interior glazing. Chaffin and Stevenson have no fitted feature windows. The local Rand and Sarratt Ready captures have no registered game plans in this checkout.
