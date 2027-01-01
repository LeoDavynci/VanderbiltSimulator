# Finishes

Floors, ceilings, wall finishes, baseboards and columns by name. Use these before drawing tiles, light fixtures or trim by hand: they add no meshes, and a finished room costs about 600 triangles where a box for every tile costs 5,000.

## 1. Note what each photo shows
Add to the private list from the furniture guide, one line per room:

| Photo | Room | Floor | Ceiling and lights | Walls | Baseboard, bands | Columns |
|---|---|---|---|---|---|---|

- Floor: kind, tile size, color, borders or strips of another color.
- Ceiling: tiles or plain, square or long tiles, height, round cans or flat panels, and how many tiles from one light to the next.
- Walls: paint, brick, block or tile. Every stripe with its height and color. Which side is which color.
- Read colors from an evenly lit part. Values are 0 to 1.

## 2. Choose
```ts
finish: {
  floor: { kind: "tile", size: 0.46, color: [0.47, 0.35, 0.21, 1] },
  ceiling: { kind: "tile", height: 2.77, lights: { kind: "can", every: [1.83, 1.83] } },
  wall: { kind: "paint", color: CREAM },
  base: { color: OAK, height: 0.15 },
  bands: [{ color: SAGE, to: 0.85 }, { color: OAK, from: 0.85, to: 1 }],
},
areas: [
  { rect: [100, 200, 0, 80], floor: { kind: "carpetTile" }, ceiling: { kind: "plain", height: 3 } },
  { rect: [0, 40, 0, 80], ceiling: false },
],
columns: [{ at: [120, 60], size: 0.45, round: true, color: CREAM, base: OAK }],
```

| Seen | Use |
|---|---|
| Carpet in squares with a woven pattern, or one plain carpet | floor `carpetTile`, `carpet` |
| Charcoal carpet with gold threads (Student Life Center ballroom) | floor `carpetFleck` |
| Tiles with joints, vinyl squares | floor `tile` with `size` |
| Boards, polished concrete, speckled stone | floor `wood`, `concrete`, `terrazzo` |
| Fish scale tiles of fired clay | floor `scallop` |
| Suspended ceiling in a metal grid | ceiling `tile`, with `long: true` for 0.61 by 1.22 m |
| Plaster ceiling below the structure | ceiling `plain` with a `height` |
| Bare structure | leave `ceiling` out |
| Paint, brick, painted concrete block, restroom tile | wall `paint`, `brick`, `block`, `tile` |
| Glazed white bricks | wall `subway` |
| Two-color wall, wainscot, chair rail | `bands`: taller than 0.3 m is flat, slimmer stands out as a rail |

- `finish` is for the whole floor. An area changes only what it names, `false` takes something away, and the last area that names a part wins. Two colors on one wall line: give each side its own area.
- An area's `rect` may run to the middle of the walls. Its walls are the wall faces that look into it.
- Lights of a ceiling glow but do not light the room. Keep the floor's `lights` as the real lamps: they hang from the finished ceiling by themselves, unseen where that ceiling draws its own.
- Leave `color` out for a usual one. The usual ceiling is brighter than white on purpose, because lamps only skim it.
- Give restrooms tile on the floor and walls. Their fixtures are in [furniture.md](furniture.md).

## 3. Usual sizes

| | Meters |
|---|---|
| Ceiling tile | 0.61 square, or 0.61 by 1.22 |
| Ceiling height | corridor 2.6 to 2.8, classroom 2.7 to 3, lobby 3 and up, restroom 2.4 to 2.6 |
| Floor tile | 0.3, 0.46 or 0.61, restroom 0.05 to 0.3 (0.1 is the smallest worth drawing) |
| Baseboard | 0.1, wood 0.15 to 0.25 |
| Chair rail | top at 0.85 to 1 |
| Distance between ceiling lights | 1.8 to 2.4 |
| Concrete block, brick course | 0.41 by 0.2, 0.068 |

Count tiles to measure a room: ceiling tiles across times 0.61 is its width, and tiles between two lights give `every`. Door leaves are 2.1 high.

## 4. No photo
Take the finishes of the nearest photographed room of the same kind in the same building, then of the same kind elsewhere on campus. Say in the report which room each was taken from. Never present a guess as seen.

## 5. Compare with the photo
Add the photo to `photos.json` (format.md) and shoot with `--shots=photo --empty`. Line up the camera on wall corners and door frames, then check in this order:
- ceiling height against the door heads, and the same number of tiles across
- lights in the same tiles
- bands and baseboard at the same height on the door frame
- floor tiles the same size, borders in the same place
- colors, last: lamps in the game are warm, so compare walls with walls and not with a white in the photo

To see every finish: `npx tsx tests/e2e/interiorShots.ts tests/fixtures/finishRoom.ts`. Something only one building has stays in its plan as `fixtures` or `prisms`. A new pattern goes in `src/world/finishSheet.ts`, with its average color, and gets a bay in that showroom.
