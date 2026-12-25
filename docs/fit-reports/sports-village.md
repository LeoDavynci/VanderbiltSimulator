# Sports village fit report (December 2026)

Covers Hawkins Field (`way/649567381`, `way/649567378`), the tennis hall and outdoor courts (`way/544413697`), the soccer and lacrosse stand
(`way/544597212`), the practice field markings, the Jess Neely greenway, and a refit of FirstBank Stadium's South End Zone (`way/187083441`).

One pass by one builder. No independent validator scored it, so there is no score.

## Sources (private reference, not committed)
- Google Earth 3D, imagery dated 10/12/2025: 30 views, straight down, four corners and close obliques per facility.
- Vanderbilt News, June 18, 2026 (Hawkins Field topping out): photos of the steel and of the two architect renderings on display.
- Vanderbilt FutureVU: rendering of the Jess Neely greenway. Vanderbilt News 2024: aerial of the stadium.
- Vanderbilt Athletics, October 17, 2025: two renderings of the right field building (the gate stair, and the field side).
- Vanderbilt Athletics tennis pages: twelve outdoor courts, blue surface, courtyard, fan seating, videoboard, due before spring 2026.
- 2022 USGS lidar for terrain and heights, OSM for outlines.

## Walkthrough
Checked with `tools/validate/walkability.ts`, which floods every spot the avatar fits over the real collision geometry, and by eye from
street level. Fixed from it: Hawkins Field had no way in (now two field gates, a stair from the Jess Neely walk and one at the left field
end), the right field upper deck and the football stands had no stairs, the soccer stand's front rail had no openings, the left center
bleachers stood over a pit, the tennis door was half buried, and a light pole stood in the middle of the greenway.
Every door, seating bank and sidewalk in the area is now reached, with no crossing fences.

## Construction is shown finished
- Hawkins Field: the right field building on 25th Avenue, the grand stair and Gate 1 stand as in the renderings. The real one opens in the 2027 season.
- Tennis: twelve outdoor courts with seating and a videoboard, where the aerials show a cleared site.
- South End Zone plaza and Jess Neely Drive: paved, with planted beds.

## Floodlights (December 24, 2026)
Towers, lamps and lit fields are one list, `shared/floodlights.ts`, drawn and lit by `src/world/floodlights.ts`. They come on after dark.
- Hawkins Field: eight towers from the Esri aerial, 98 LED lamps (Vanderbilt News, April 28, 2016). How the 98 split over the towers is an
  estimate. The two right field towers stand behind the 2027 building, since the aerial still shows the old bleachers there.
- FirstBank Stadium: six towers east and four west, from the aerial and a Wikimedia Commons drone photo.
- Football practice and soccer fields: nine towers from the aerial. South recreation fields: eight at their earlier spots.
- Tennis: fourteen poles, one row of lamps each. The spots are estimates; no photo or aerial of the rebuilt courts' lights was found.
- Basketball: one pole at the Recreation and Wellness Center half court, from the aerial. No poles show at the Fannie Mae Dees Park court,
  so it stays dark.

## Still open
- McGugin Center: the north-west door has a 1.3 m gap to the ramp fence. Passable, but tight (it was so before).
- Outdoor tennis: the count (twelve) is from Vanderbilt's announcement. Court layout, shade roofs and board position are estimates; no finished photo was found.
- Right field building: storey heights and depth are fitted to the lot, not read from drawings.
- Jess Neely beds and trees: count and positions are estimates. The rendering's water feature is not modelled.
- Hawkins clubhouse: the front is one plane; the real one folds back a little at both ends.
- No street level photos: Google Street View would not load outdoors here, so ground details come from low aerials.
- Frame rate has not been checked on the laptop.
