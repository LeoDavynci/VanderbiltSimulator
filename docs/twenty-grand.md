# 21st and Grand: what is there, where it goes, and the reference for it

Collected 2026-12-22 and 2026-12-23. Reference images were looked at, not copied: none are in the repo. Positions are local meters
(`shared/coords.ts`). Layout data: `shared/midtownCorner.ts`. Buildings: `shared/offcampus/twenty-grand.ts` and
`shared/offcampus/midtown-strip.ts`. One-off shapes: `src/world/midtownBuildings.ts`. Parked cars: `src/world/parkedCars.ts`.

How positions were set: OpenStreetMap footprints, the Google satellite view (2026 imagery, 0.12 m per pixel) and the Google Maps pin of each
shop. Heights: lidar.

## Shops and restaurants

| Place | Building | x, z | State in December 2026 | Reference |
|---|---|---|---|---|
| Chipotle | way/558056296, ground floor on Grand | 353, -99 | open | Maps photo Jul 2022, panorama Dec 2025 |
| Sarabha's Creamery | same, upstairs 201 | 352, -104 | Google Maps says temporarily closed | panorama Dec 2025, Maps page |
| PayMore Electronics | same, upstairs 202 | 351, -110 | open | Maps photo Jul 2023, panorama Dec 2025 |
| Subway | way/558056295, north half | 335, -113 | open | Maps photo Jul 2022, panorama Dec 2025 |
| Dunkin' | way/558056295, south half | 334, -121 | open | Maps photo Jul 2022, panorama Dec 2025 |
| Starbucks | way/558056294 | 331, -144 | open | panorama Dec 2025 |
| Panera Bread | way/558056293 | 329, -174 | open, drive thru | Maps photo Feb 2025 |
| San Antonio Taco Co. | way/558056297 | 326, -222 | open | Maps photo Jul 2026 |
| Ben & Jerry's | way/558056298 | 312, -226 | open | Maps page, Earth Oct 2025 |
| Helen's Hot Chicken | way/558056299 | 348, -224 | Google Maps says temporarily closed | Maps photo Mar 2026 |
| CAVA, CVS | way/544597194 (Wesley Place) | 332, -252 and 328, -274 | open, already in the game | satellite pins |
| Milano Nails Spa | way/558056308 (Aertson), 21st side | 328, -52 | open | Maps pin |
| Five Iron Golf | same | 328, -18 | open | Maps pin, photo Dec 2025 |
| Henley | way/558056308 (Aertson), on the court beside the Kimpton | 346, 42 | open | Maps pin, photo May 2019 |
| Woodhouse Spa | same, inside the hotel | 408, 70 | open | Maps pin, photo Aug 2026 |
| Giovanni Ristorante | way/837306822, 909 20th Ave S | 426, 20 | open | Maps page only |
| 308 21st Avenue South | way/558056307 | 344, -70 | empty, "Available" banners | panorama Dec 2025, Earth Oct 2025 |

A listing for 400 21st Ave S offers one more ground floor unit there. It has a plain door named Vanderbilt Square.

## Homes and offices

| Place | Building | x, z | Reference |
|---|---|---|---|
| Twenty & Grand Apartments | way/592153803 | 387, -57 | Maps photo Apr 2026 (gate and door), panorama Dec 2025 (sign, west side), Earth Oct 2025 (south side) |
| The Upper Room and Discipleship Ministries | way/766475989 | 495, -70 | Earth (all of the Grand front), satellite 2026 |
| 19th & Grand (Vanderbilt, before that the General Board of Higher Education) | way/558056300 | 469, -156 | satellite 2026 only |
| Disciples Divinity House | way/837306581 | 450, -23 | Maps pin, name only |

## Doors added to buildings fitted earlier

Cortland Aertson (the flats) and the shops beside it had no door on 21st, and the Kimpton had none on Broadway. Both now do, with their
names on the awnings. The Aertson awnings were raised to hang 2.6 m over the sidewalk, which climbs toward Grand.

## Streets and lots

| Piece | Where | Reference |
|---|---|---|
| Seven parking lots, stall rows, planted islands | `LOTS` | satellite 2026 |
| Driveways | `CORNER_PATHS` | satellite 2026, panorama Dec 2025 |
| Bus shelter, billboard, coffee pole sign, utility poles and lines | `CONFIG.midtown` | panorama Dec 2025 |

## Estimates and choices

- 19th & Grand has no usable street photo. Its window rows and both doors are a guess, and it is marked as needing a photo.
- The stair to the upstairs shops sits under the skylight seen from above. The photos do not show the stair itself.
- The shop interiors, the back of the corner store and the fence along Grand are read from the air.
- Giovanni Ristorante is placed from its pin and address. Its walls, awning and windows are a guess, and it is marked as needing a photo.
- The billboard and the banners carry jokes, not the real advertisements. Signs are plain lettering in the shops' colors, no logos.
- Lidar read the utility poles on 21st as trees. They are cleared and drawn as poles.
