# Furniture

Place real pieces where the evidence puts them. Pieces are simplified shapes: aim for the right kind, size, color, place and direction, not an exact copy.

## 1. List what each photo shows
For every photo in use, write a private list in `data/reference/<slug>/interior/furniture.md` before building anything:

| Photo | Room | Piece | Count | Color | Size and how you know it | Where and facing |
|---|---|---|---|---|---|---|

- Include tables, seats, desks, shelves, counters, bins, screens, rugs, lamps and signs on stands. Count them, and write "partly hidden" where something is.
- Read colors from an evenly lit part, not from a highlight or shadow. Values are 0 to 1.
- Date the photo. When photos disagree, use the newest one.

## 2. Take positions from the drawing
When the drawing has a furniture layer, let it place the pieces:

```bash
python3 tools/ready/furniture.py data/ready/<file>-geom.json data/ready/<file>-plan.json   # needs numpy and scipy
npx tsx tools/ready/toPlanFloor.ts ... --furniture
```

It finds desks, tables, chairs, lounge chairs, sofas, round tables and stools, with the way they face. On Rand floor 2 it placed 156 pieces. Look at them in the plan preview over the drawing.
- They are proposals. The drawing can be years older than the room: a photo wins on what is there, the drawing on where it stands.
- It cannot tell a refrigerator, a copier or a sink from a table or chair, and draws a long table as two halves when the drawing has a line down the middle. Fix those by hand.
- Equipment layers are skipped, because kitchen racks look like desks. "none" means the drawing has neither a furniture layer nor restroom symbols.
- In restrooms it reads toilets, urinals, wall sinks, counters with their basins, and stalls. On Rand floors 2 and 3 it found all 24 toilets, 7 urinals and 24 basins, and 19 of 23 stalls: add wheelchair stalls with the door on the side by hand. Sarratt's drawings leave the fixtures out.

With no furniture layer, work out positions from the photo: stand the camera with `photos.json` (step 5), then use walls, doors, columns, windows and floor tiles that appear in both the photo and the plan. Floor and ceiling tiles are usually 0.61 m or 0.3 m.

## 3. Work out sizes
Use the first that applies: a measured source (a tour's ruler), a product's published size, something of known size at the same distance in the photo, or the usual size below. Record estimates.

| Known size | Meters |
|---|---|
| Door leaf | 0.91 wide, 2.1 high |
| Seat height | 0.45, bar stool 0.75, counter stool 0.65 |
| Table or desk top | 0.74, counter 0.92, bar 1.05 |
| Coffee table | 0.4 to 0.45 |
| Chair | 0.5 wide, back 0.85 to 1.0 high, lounge chair 0.7 to 0.85 wide |
| Outlet plate | 0.11 high |
| Stall | 0.92 wide, 1.5 deep, wheelchair stall 1.5 wide |
| Restroom sink rim | 0.85, mirror from 1.0 up |

## 4. Build
`furniture` on a floor takes the shared pieces (`shared/interiorFurniture.ts`):

```ts
furniture: [
  { kind: "roundTable", at: [420, 310], size: [1.2], count: 4 },
  { kind: "sofa", at: [380, 250], turn: 135, size: [2.1, 0.9], color: [0.2, 0.3, 0.45, 1] },
]
```
- `at` is the middle, in plan pixels. `turn` is the way it faces, in degrees clockwise from the top of the plan: 0 up, 90 right, 180 down. `rise` is how many meters above the floor it stands, for a tier or a stage.
- `size` is `[width, depth, height]` in meters, width across the front. `color` is the cushion or top, `trim` the legs, frame or shell. `count` is places on a sofa, chairs round a table, drawers, shelves, basins, stalls or showers. Everything but `kind` and `at` can be left out.
- Kinds: `sofa`, `armchair`, `loungeChair`, `chair`, `diningChair`, `officeChair`, `stool`, `theaterSeat`, `table`, `pedestalTable`, `coffeeTable`, `roundTable`, `studyDesk`, `booth`, `drawers`, `bookcase`, `bed`, `bin`, `fridge`, and for restrooms `toilet`, `urinal`, `sink`, `sinkCounter`, `stalls`, `showers`, `mirror`, `handDryer`, `towels`. A booth's benches stand left and right of its table. A study desk is faced by whoever sits at it.
- Seats work by themselves: players and students sit on them, and seats at a table can get a laptop. Sofas, tables, beds and cases block the way. Chairs, stools and toilets do not.
- Restroom pieces stand with their back to a wall, so `at` is half their depth in front of it. `count` is basins in a counter, or stalls or showers in a row, `size` the whole row. A shower brings its pan, side panels, tap and head, and a curtain in `color`. People sit on toilets, and stall doors open with E. Stalls come without toilets: put one in the middle of each, 0.92 m apart. A height makes a toilet one with a tank, 0.75 high.
- To see every piece: `npx tsx tests/e2e/interiorShots.ts tests/fixtures/furnitureRoom.ts`.

Something used in one building only (a service counter, a menu board) goes in that plan as `fixtures`, `prisms`, `tubes` or `beams` (format.md). Something other buildings will have gets a new kind: add it to `KIT` in `shared/interiorFurniture.ts`, built round its own middle and facing +y, and look at it in the furniture room. The shared test covers it.

Leave about 0.9 m for walking between pieces, and keep doors, stairs and elevator fronts clear. The checks report a room that furniture shuts off.

## 5. Compare with the photo
Add each photo to `photos.json` (format.md) and run:

```bash
npx tsx tests/e2e/interiorShots.ts <slug> --shots=photo --empty
```
`--empty` leaves out the people. Line the camera up on walls and door frames first, not on the furniture. If everything sits too low in the game view, lower `tilt`; too high, raise it. Then go down the list from step 1 for each photo:
- is every piece there, and nothing extra?
- right kind, count, color and direction?
- does it reach the same height against the door frames, and the same place against the walls?

Fix and shoot again until only differences you can name are left, and report those.

## 6. Fill what no photo shows
Leave no surface black and no real room empty for lack of a photo. Infer finishes and furniture from the nearest photographed room of the same kind in the same building, then from the same kind of room elsewhere on campus. Use the drawing's positions where it has them. Keep "under construction" signs on areas that are blocked on purpose.

In the report, list what was inferred and from which photo or room, separate from what was seen.
