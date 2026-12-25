# The road from campus to Lower Broadway

Broadway from the West End split to the first block of Lower Broadway, 1.6 km, with the buildings on both sides.

| What | Where |
|---|---|
| The line of the road | `shared/broadwayRoad.ts` |
| Map data | `data/osm/road.json` (`tools/fetch/road.ts`) |
| Ground, and the two bridge decks filled in as banks | `tools/python/road_terrain.py` |
| Roof heights from the lidar | `tools/python/road_heights.py` to `data/lidar/out/road-heights.json` |
| Shapes, walls and signs of the larger buildings | `shared/roadBuildings.ts` |
| Everything into `public/world` | `npm run build:road`, after the other world builds |

All ids that `build:road` adds start with `road/`, so other builds keep them and a rerun replaces them.

## Heights

All from the 2022 lidar, not the map tags, which run up to 7 m off for the towers. Five small structures in the park beside
the Grand Hyatt are newer than the flight: their heights (3 to 3.8 m) are guesses.

## What is guessed

- Wall materials. Footprints, heights, setbacks and roof shapes are measured. Colors and window patterns are from memory of the
  street, or picked from the building's id when it has no row in `shared/roadBuildings.ts`. None were checked against photos.
- The U.S. Bank branch at 17th is in the map and the 2022 lidar, but the 2026 aerial shows a new building on its lot. It has no
  map outline yet, so the bank is still the one built.
- Signs are plain text, only where the map names the place.

## Known limits

- North of 8th Avenue two mapped low buildings (`way/168993897`, `way/1115859593`) are left out: the demolition lot has that ground.
- The bridges over the interstate and the railroad are solid banks. Nothing passes under them, and 11th Avenue North stops at the bank.
- Surface parking lots are grass: the map file holds only buildings and streets.
