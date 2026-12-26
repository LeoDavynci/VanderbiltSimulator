# The walk round the edge of campus

![Before and after](images/campus-walk.jpg)

December 25, 2026. One picture every 90 m along 21st, Edgehill, 18th, Wedgewood, Blakemore, 31st, Natchez Trace and West End, 63 spots, each scored
from 1 to 10 by the one who made the fixes: does it make sense, does it match the real place (Google Earth and the 2026 city aerial), is there a
sidewalk where there should be one, and does anything stop short. Fixed until 9 or more, apart from the two at the end.

| Spot | Before | After | What was wrong |
|---|---|---|---|
| 21st at Broadway | 6 | 9.5 | Bulges of grass between walk and curb at the crossings |
| 21st by the library | 6 | 9 | The sidewalk stopped for 40 m |
| 21st at Edgehill | 8 | 9 | Corners of grass, a cut walk |
| Edgehill | 7 | 9 | Road too narrow, a second sidewalk along the curb |
| 18th, all of it | 5 | 9 | The same: 6.4 m in the game, 10.2 m on the aerial |
| West End at 25th | 6 | 9 | A line of grass right across the road |
| West End at Natchez Trace and at 31st | 8 | 9 | Corners of grass |
| 31st, where the map ends | 4 | 8 | Sky under the edge of the ground, the road broken off. It goes on now, but plainer and a little aside |
| Natchez Trace by the stadium | 8 | 8 | The stadium's end wall is one blank gray face. Left for the stadium's own fit |

The other spots scored 9 or more. The west side of Natchez Trace and parts of 31st have no sidewalk in the game because they have none in Nashville.

The same rules were applied to all of the map: corners at every traffic light, 185 joints between pieces of road, 35 stretches of cut sidewalk.
After `npm run build:paths` or `build:walks`, run `npm run build:curbside`, `build:parking`, `build:corners` and `tools/build/settle.ts`.
