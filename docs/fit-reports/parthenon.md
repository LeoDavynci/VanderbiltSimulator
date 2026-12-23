# Parthenon (`way/130913355`) fit report

Independent visual validation against Google Earth 3D obliques (`ge-ne`, `ge-se`, `ge-sw`, `ge-nw`, `ge-top`) and Google Street View (`sv-east`) on contact sheets `sheet-parthenon-1.png` through `sheet-parthenon-3.png`.

**Score: 66 / 100** (rubric-only; pass bar is 90). All rubric items were judgeable from the provided sheets (denominator 100).

## Rubric breakdown

| Item | Max | Rating | Score | Notes and concrete fix |
|---|---:|---|---:|---|
| Plan and silhouette from above | 20 | MATCH | 20 | Rectangular 8x17 peripteral footprint, orientation, and proportions match `ge-top` and all four corner aerials. |
| Heights within 10 percent | 15 | MATCH | 15 | Column, entablature, eave, and pediment ridge heights match `ge-se`, `ge-nw`, and `sv-east` within 10%. |
| Roof shapes and colors | 10 | CLOSE | 6 | Low-pitched gable shape matches, but the roof is dark cool charcoal instead of warm weathered grey-tan, lacks ridge-to-eave tile ribs, and misses pediment acroteria. Fix: change roof color to warm grey-tan (`#8a857d`), add 0.4 m spaced tile ribs, and add 1.2 m tall apex and corner acroteria at both pediments. |
| Facade | 15 | CLOSE | 10 | 8x17 column count and inner cella doorway match, but columns are square prisms instead of tapered Doric shafts, the entablature lacks the triglyph/metope frieze and cornice step, and both tympanums are dark maroon. Fix: use tapered cylindrical Doric columns (1.8 m base to 1.4 m top diameter), add a 1.1 m triglyph/metope frieze band and 0.4 m cornice projection, and set tympanums to warm buff stone. |
| Site parts | 25 | OFF | 8 | 3-step stylobate is present (5/5), but the east grand staircase and cheek walls are undersized (1/5), the large paved east plaza/terrace is missing (0/5), the west stair and paved apron are missing (1/5), and the east plaza benches, light poles, and perimeter walkways are missing (1/5). Fix: add a 32 m by 36 m paved east plaza, widen east and west grand stairs to 14 m with 1.5 m stone cheek walls, add a 10 m west paved apron, 3 m north/south perimeter walks, 8 benches, and 4 light poles. |
| Colors and materials | 10 | OFF | 4 | Columns, walls, and stylobate are cool light grey instead of warm buff/tan weathered concrete, and the tympanums are dark maroon instead of warm buff stone. Fix: change stone/concrete surfaces to warm buff/tan (`#c4b08e`) and tympanums to `#b8a27e`. |
| No visible defects | 5 | CLOSE | 3 | No z-fighting on walls or roof, but the east step slab cantilevers above the grass slope in `photo1` and a small dark artifact appears near the southeast stair edge in `fit-parthenon-se`. Fix: extend the east step skirt 0.8 m into the terrain slope and remove the stray southeast artifact. |

## Ranked numeric fixes (by points recovered)

1. **Site parts (up to +17 pts):** Add the 32 m east by 36 m wide paved east plaza (`#b8b0a0`), widen the east grand staircase to 14 m with ~14 risers and flanking 1.5 m wide stepped stone cheek walls, add the 14 m wide west staircase and 10 m deep paved west apron, add 3 m wide north/south perimeter walkways, and place 8 park benches and 4 light poles along the east plaza edges.
2. **Colors and materials (up to +6 pts):** Change columns, entablature, cella walls, and stylobate from cool grey to warm weathered buff/tan concrete (`#c4b08e`), and change both pediment tympanums from dark maroon to warm buff stone (`#b8a27e`).
3. **Facade (up to +5 pts):** Replace the square column prisms with tapered cylindrical Doric columns (1.8 m base diameter, 1.4 m top diameter, 10.4 m tall) with square abacus capitals, and add a 1.1 m tall alternating triglyph/metope frieze band and 0.4 m projecting cornice on all four sides.
4. **Roof shapes and colors (up to +4 pts):** Change the roof from dark cool slate to warm weathered grey-tan (`#8a857d`), add 0.4 m spaced ridge-to-eave tile ribs, and add 1.2 m tall apex and corner acroteria on both pediments.
5. **No visible defects (up to +2 pts):** Extend the east step/stylobate skirt 0.8 m downward into the terrain slope so it does not float in `photo1`, and remove the stray dark artifact southeast of the east stairs in `fit-parthenon-se`.

## Reference coverage

- All five aerial angles (`ge-ne`, `ge-se`, `ge-sw`, `ge-nw`, `ge-top`) and `sv-east` are clear and unobstructed.
- The render camera for `fit-parthenon-photo1` is positioned too close and angled at the southeast corner, so it does not match the straight-on east plaza framing of `sv-east`. Repositioning `photo1` ~30 m east of the facade at eye level would directly show the east pediment, grand stairs, and east plaza together. A west street-level reference would also help verify the west stair and parking-loop transition.

## Still open

- **2026-12-22 (Round 5, not re-scored):** Raised the platform so all three steps show above the knoll, brought the east stairs down to the plaza (their foot hung 1.5 m in the air), grounded the plaza benches, and added the ground-level museum entrance between the stairs with a railed lookout over it. Replaced the square prisms with fluted, tapered Doric columns and capitals, added triglyphs, metopes, guttae, raking cornices, pediment figures, acroteria, antefixes and tile joints (`src/world/centennialBuildings.ts`), brightened the stone, and tied the east plaza to the walk. References: Google Maps photos of September 2024 and August 2025, Google Earth of October 2025.
- **2026-12-18 (Round 3 & 4, not re-scored):** Added the limestone tones, switched the east plaza and west apron to terrain-draped pavements, removed the west stair, removed the dry retention basins and deepened Lake Watauga's color.
- The pediment figures and metopes are generic shapes, not the real compositions.
- Light poles along the east plaza come from the campus lamp spacing, not from photos.
- The interior and the Athena statue are not modelled.
