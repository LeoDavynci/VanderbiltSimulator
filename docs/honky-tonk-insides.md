# Tootsies and Robert's, inside

Two bars on the 400 block you can walk into. Outside: `shared/broadway/north.ts`. Plans: `shared/tootsiesPlan.ts`, `shared/robertsPlan.ts`.
What stands where: `src/world/tootsiesInterior.ts`, `src/world/robertsInterior.ts`. Shared parts: `src/world/bars/` (shell, fittings, printed
sheet, art), drawing kit from `src/world/casaRosa/kit.ts`. Tunables: `CONFIG.barInteriors`.

## What the sources show

Read 25 December 2026. No floor plan and no photo of either inside could be opened: Google Maps gave one outside photo of each without a login
(Tootsies February 2021, Robert's sign August 2026), and the articles and review sites are outside this machine's allowed list. What follows
rests on search summaries of them.

| Bar | From text | Where |
| --- | --- | --- |
| Tootsies | Three floors, a stage and a bar on each. The band plays right by the front door and window. The bar runs most of the length of a long, narrow room. Framed photos and autographs cover the walls on every floor. A second stage at the back. The back door, a few steps from the Ryman's, opens on the alley. The top is partly indoors, partly an open roof deck. | Wikipedia, Foursquare tips, Tripadvisor reviews, crawlwith.us |
| Robert's | Once a western wear shop, with the boots still lined up along one wall. One stage. Fried bologna sandwiches on a flat top, sold with chips, a round marshmallow pie and a cold can. Neon and framed pictures. Room to dance. One guide says it has no upstairs, a reviewer says it has one. | Atlas Obscura, Rolling Stone, KBTX, Tripadvisor reviews |

## Real, read, invented

- **Matches the outside model:** both footprints, doors, window positions, floor heights, Tootsies' step from two floors to three behind the deck.
- **From text:** the lists above.
- **Invented:** every room's exact place and size, the stairs, Robert's balcony, the hall of the almost famous, the dressing room, the photo
  booth, the pool table, the boot hospital, shuffleboard, restrooms, all lettering, prices, beers and pictures. The pictures on the walls are of
  boots, hats, guitars, buses and chairs: no person is shown and none is named.

## Rooms

| Bar | Level | Rooms |
| --- | --- | --- |
| Tootsies | Street, 0 m | First stage, long bar, booths, stair hall behind the second front door, back room with its own stage and bar, photo booth, two restrooms, alley door (shut) |
| Tootsies | Second, 4.4 m | Stage at the front windows, bar, booths, hall of the almost famous, pool table, restroom, dressing room |
| Tootsies | Third, 9.2 m | Orchid Room: bar, stage under a neon orchid, door to the roof deck |
| Robert's | Street, 0 m | Stage in the window, 12 m bar with the griddle, wall of boots over a drink rail, dance floor, two restrooms |
| Robert's | Balcony, 4.9 m | Window tables, bar, shuffleboard, rail round the opening over the dance floor, boot hospital |

The door to Tootsies' roof deck stays shut until the outside has a door called "Tootsies roof deck" (an `extra` door on the lot at x 4.15,
12.5 m back, on the deck). `TOOTSIES_DECK_DOOR` finds it and opens the inside one.

## How it is built

- Each floor is one collided mesh, one drawn mesh and its own lights (nine at most). One unlit mesh holds the neon and bulbs.
- One printed sheet per bar, painted when you walk in and freed when you leave.
- They stand right above the real buildings, 960 and 980 m up, so the map and the neighborhood name stay right.
- `tests/unit/bar-interiors.test.ts` checks doors and windows against the outside, a way to every room, closed walls, every stair both ways with
  the player's physics, and the budgets.
