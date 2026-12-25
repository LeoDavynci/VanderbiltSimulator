# Plan: fix the ground between the buildings

Hand this file to the implementing agent. Read CLAUDE.md first and follow it. Do one phase at a time, and do not start the
next until the acceptance check passes.

Measured on `origin/main` at a7ea8520 (2026-12-24). Every count covers the whole play zone (3.94 km2), off campus blocks included.

## What is wrong

### Cause 1: two paving systems that do not know about each other

| | Public ground | Building paving |
| --- | --- | --- |
| Data | `public/world/paths.json`, `ground.json` | `pavements` and `walks` in each building's fit |
| Drawn by | `src/world/surfaceLayout.ts`, `pathGeometry.ts` | `src/world/buildingMassing.ts`, `buildingPaving.ts` |
| Height above the terrain | 0.02 m | mostly 0.17 to 0.18 m |
| Color | tan `[0.86, 0.77, 0.60]` | `paving [0.74, 0.62, 0.45]`, `patio [0.72, 0.71, 0.67]`, bricks |
| Drawn from afar | always | dropped past `buildingLod.shellM` (220 m, half that on phones) |

- **Phasing in and out:** a plaza hides the mapped sidewalk under it up close. Past 220 m the plaza disappears with the
  building's detail and the sidewalk shows instead. Seen at the Stevenson plaza
  (`data/reference/ground/stevenson-plaza-by-distance.png`, near at top left, farthest at bottom right).
- **Not lining up:** the two are at different heights and in different colors wherever they meet.
- `tools/zfight/ground.mjs` never reports this. It skips any overlap between a path and a building on purpose.

### Cause 2: the mapped walks are rough lines

1405 of 1466 mapped sidewalks are drawn at the default 2 m, because none of the 1546 footways in OpenStreetMap has a width.
In the one square compared so far, round Kirkland, several real walks are two or three times wider, curve more, and flare
where they meet (`data/reference/ground/kirkland-overlay.png`: blue is our walk, the photo under it is the real one).

### Cause 3: most small things are automatic or missing

- Lamps, bins, bike racks and hedges are spaced by rule along the paths, not placed where they really are.
- There are 41 benches in the whole play zone.
- Big mulch beds are missing, such as the ones round the oval north of Kirkland Hall.
- Fences exist only as parts of a building.

### Size of the problem

| Check | Count |
| --- | --- |
| Buildings with a sidewalk drawn over or under their own paving | 154 (about 6,900 m2) |
| Of those, with a height step over 5 cm | 101 |
| Of those, with a step over 15 cm | 18 |
| Building walks that stop 0.1 to 4 m short of a public path | 107 of 406 ends |
| Sidewalks that stop just short of building paving | 31 ends |
| Sidewalks that stop just short of another walk | 67 ends |
| Sidewalks that end in the open | 72 ends |
| Sidewalks running under a building | 74 |
| Planting beds under a sidewalk | about 1,970 m2 |

Some of these are correct in real life (a deck over a walk, a covered passage). Those go on an allow list with a reason.

## Sources, in the order to use them

1. **Metro Nashville 2026 aerial.** Main source. Taken with the leaves off, so walks, brick strips and mulch beds show. It
   exports any box by coordinates, so one script can line it up with the game exactly:
   `https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer/export`. Older years are on the same
   server, for spots under construction.
2. **Campus GIS file** (`data/gis/vanderbilt_campus_geodata.json`, added 2026-12-25, not in the repo). Its 1,943 lawn and 1,652
   planting outlines follow the real walk edges in the 2026 aerial (`data/reference/ground/kirkland-gis.png`), so the space
   between them is the true shape of the paving. `build:ground` skips the 1,622 "Ivy / Groundcover" outlines, which hold most of
   the beds that look missing.
3. **Google Earth 3D** (`tests/e2e/capture.ts`). For walls, steps and level changes the flat aerial cannot show.
4. **Street View.** For what a thing looks like at eye level: lamp type, fence type, bench type, signs. Look up single spots
   only. Bulk capture breaks Google's terms (`docs/campus-style-guide.md`).
5. **Phone video walks.** For courtyards, deep shade and under evergreens, where nothing else can see.

All of it is private reference in `data/reference/`. Nothing is copied into the game.

## Phase 0: clear the way

- #229, #245, #247 and #268 (all by RuoHan-Chen) stay open for now. All four edit files this plan changes, so expect conflicts.
- `build:paths` needs `npm run data:roads` first, and `build:trees` needs `data/lidar/out/trees.json`, which is not on the ThinkPad.

## Phase 1: one ground system (built on `fix/one-ground-system`, 2026-12-25)

Code: `src/world/fittedPaving.ts`, `tools/build/restOnPaving.ts`. Still open: the hand check in step 5, cutting walks under raised
decks (step 3), and the perf check on the laptop.

Ground with its own surface keeps it. From the top: brick and painted ground a building lays, streets and the asphalt drives listed in
`CONFIG.paths.asphaltDrives` (the Vanderbilt Clinic loop and five more, read off the 2026 aerial), a building's plain paving, then the
public walks. So the brick walk at Medical Center North is no longer cut by the mapped sidewalk.

Fixes most of the visible problems on the whole campus at once, before any hand work.

1. Send every building pavement and walk that lies on the ground into `indexSurfaces` as a surface. `rowApproaches` in
   `src/world/paths.ts` already does this for Greek Row, so extend that. Building paving wins over the public walk, so the
   walk is cut at its edge: one height, no overlap, and it stays when the building's detail drops.
2. Stop drawing those pieces in the building mesh. Keep them for walking on (`buildingWalkSurfaces.ts`), and
   update the other reader of `rowApproaches`, the footstep sounds in `src/systems/playerAudio.ts`.
3. Raised decks and terraces stay with the building. Cut their outline out of the public walk.
4. Put plain concrete in one color. Keep brick, pavers and aggregate where a fit asks for them.
5. Check by hand the 18 places with a step over 15 cm. Worst: Sarratt, the Student Life Center, Studio Art, Rand, the
   Community Event Space and McGugin. Each is a deck (allow list) or needs a ramp, step or terrain fix.

Accept when: the overlap check reads 0 outside the allow list, the Stevenson plaza looks the same at 90, 230, 400 and 600 m,
the player can still walk every changed plaza, and draw calls stay under 500 on the user's laptop.

## Phase 1b: real walk shapes and beds from the GIS file

1. Done 2026-12-25: `npm run build:walks` writes `public/world/walks.json`, the paving between the lawns, beds and walls round each mapped
   walk, and follows footpaths the map leaves out. 1,010 of 1,366 walks are drawn from it. Along streets, across wide plazas, off
   campus and where the file shows none, the mapped strip stays. Walks fitted by hand (Greek Row, Commons, Warren) are untouched.
   Run it again after a change to `paths.json` or to a building's paving, then `npx tsx tools/build/settle.ts` for the trees.
2. Done 2026-12-25: `build:ground` exports the ivy and ground cover outlines as 1,418 planted beds. `npm run data:aerial` fetches the 2026
   aerial, taken with the leaves off, and its color tells evergreen ground cover (91 beds) from mulch with shrubs. Reading the pictures
   needs ffmpeg on the path or in `FFMPEG`. Bushes stand in the mapped beds, never on paving, and no longer in a guessed row along walls near them.
3. The file is mostly from 2019 to 2024, so check each area against the 2026 aerial in phase 3.
4. Open: people still walk the mapped lines. 0.7% of their length is more than 1.5 m off the paving.

Accept when: walk edges in five squares are within 0.5 m of the aerial, and the frame rate holds with the extra planting.

## Phase 2: a checker that finds every spot

Started: `npm run audit:ground` (`tools/validate/groundAudit.ts`, no browser) lists every place where a building draws just above a public
walk or road, with coordinates. On 2026-12-25 it finds 110 places, 1,397 m2, mostly raised landings and ramps. Still to add: the map
picture, and these rules:

- the checks in the table above;
- a building door with no walk leading to it;
- a tree, lamp, bench, bin, rack or hedge standing in a walk, road, wall or another prop;
- a fence with an unexplained gap, or crossing a walk;
- a 50 m square of campus with no bed, bench or tree, as a hint to look there.

A unit test holds the counts, so they can go down but never up. That stops new building fits from bringing the problem back.

Accept when: it finds the known problems, and 20 random hits checked in the game are real.

## Phase 3: walk the campus square by square

The checker finds what is broken. It cannot know what is missing. For that, compare with the aerial.

One script makes a sheet per 100 m square: the aerial, the aerial with our ground drawn on it, and the game from above.
There are about 390 squares in the play zone. Take them by area:

1. Kirkland, Alumni Lawn, Library Lawn, Buttrick to Benson (pilot)
2. Rand, Sarratt, Featheringill, Stevenson
3. E. Bronson Ingram, Zeppos, Carmichael, Rothschild, Highland
4. Greek Row
5. The Commons and Peabody
6. Athletics and the Recreation Center
7. The medical center
8. Off campus edges, only where they look bad from campus

For each area, on its own branch with its own board card:

1. Run the checker and list its hits.
2. Read each sheet and list what is wrong or missing: walk shape and width, brick strips, beds, walls, steps, fences, lamps,
   benches, chairs and tables, bins, racks, signs, trees, small buildings.
3. Look up in Earth or Street View only what the aerial leaves unclear. List what is still unknown for the user to film.
4. Write it as data in `shared/ground/<area>.ts`: real outlines for walks, and a placed list for props. `commonsWalks.ts` is
   the pattern. Do not add more cases to `fittedTerracePaths`, which already holds about 60 path ids.
5. Where an area has a placed list, turn off the automatic lamps, bins, racks and hedges there.
6. Small buildings (sheds, kiosks, guard booths, shelters) go through `building-fit`.
7. Run the checker again, take before and after pictures from the same spots at eye level and above, then the user walks it.
8. Record the area as done in `docs/ground-status/`.

Accept an area when: the checker reads 0 for it, every sheet has been looked at, walk edges are within 0.5 m of the aerial, and
the user has walked it.

## Phase 4: missing prop models

Build once, reuse everywhere, as thin instances. Reuse the bench, lamp, fence, bin, rack, table and rock garden furniture that
exist. The pilot shows which are really missing. Likely ones: blue light emergency phone, lawn chairs, picnic table, low chain
or post fence, wayfinding sign, hydrant, utility box, bus shelter.

Done 2026-12-25: `npm run build:props` writes `public/world/props.json` from OpenStreetMap (`npm run data:props`), Vanderbilt's public bike
rack map and the aerial: 127 rack rows, 5 repair stands, 17 bin pairs, 8 picnic tables, 8 lawn chairs, 8 hydrants, 41 bus stops, 637 utility
poles, 2 flagpoles, 1 emergency phone, and the mapped stone walls, chain link fences and hedges. Benches and bins follow the campus design
standards: black slatted steel. Guessed bins and racks stay only where no real one is near. A fence opens where a walk or road crosses it.

Build order after a data change: paths, walks, settle, ground, props.

Open, because no source shows them: the black steel fences, the other emergency phones, most lawn chairs and outdoor seating.
They need photos or a walk with a phone. Poles carry no wires yet. Also open: wayfinding signs, utility boxes, bus shelters.

## Limits

- Under 500 draw calls and 2M triangles. The user runs the perf check on the laptop after phase 1 and after each area.
- Trees come from a real inventory plus lidar. Move or remove one only when the aerial clearly disagrees.
- Paths also drive lamps, crowds, routes and crosswalks. Keep the center lines for those and change only what is drawn, or
  retest them when a line moves.
