# Casa Rosa, inside

The pink Tex-Mex cantina at 308 Broadway, opened 2021. Outside: `shared/broadway/north.ts`. Inside: plan in
`shared/casaRosaPlan.ts`, placement in `src/world/casaRosaInterior.ts`, pieces in `src/world/casaRosa/`, tunables in
`CONFIG.casaRosa`. The sign over the street floor stage says "Miranda's
Casa Rosa Live!" after the real one; no surname, no likeness, no brands.

## What the sources show

Read 24 December 2026. No floor plan was found, no photo is in the repo.

| Source | Shows |
| --- | --- |
| One Google Maps photo of the place, March 2023, private reference | Street floor stage in a corner: old brick with worn whitewash, a stage about knee high with lattice panels lit purple, a neon sign on a black curtain above it, a blue "honky tonk" painting on the left wall, black hung speakers, stage lamps on a pipe, a dark open ceiling with ducts, dark plank floor, a strip of pink patterned tile, barrel tables with stools, and a brick arch to the right leading back. Taken from above, so the stage can be seen from a higher floor or a stair. |
| Search summaries of the opening press release (The Country Note, Sony Music Nashville) | Four levels. Mexican tile throughout. Pink fringed lamps over three of five bars. A custom mirrored saddle hung overhead. Main dining room on the second level with a 12 foot sculpted saguaro and tufted pink booths. Stage clothes, tour pieces and vintage items on show. |
| Search summaries of listings and reviews (Fox News, Islands, Rowdy Bus, nashville.com, The Infatuation and others) | Five bars (some say four), two stages, 17,400 to 19,000 square feet. A big curved stair with Mexican tile joins the first two floors. A long bar. A blue room with velvet paper and a birdcage. A yellow rose wall. Painted murals. Pink neon. A roof bar with pink umbrellas and string lights. A dance floor. |

The articles themselves could not be opened here (their sites are outside this machine's allowed list), so those rows rest on search
summaries. Google Maps showed one photo without a login, and Google was left alone after its "unusual traffic" page came up.

## The footprint

308 is 8.5 by 33 m. Three floors of that are about 9,000 square feet, half of what the listings say. The candy shop next door has a second
Casa Rosa door on its front and the Casa Rosa sign over its roof deck, so the bar's upper floors run across both lots here. With the deck
that comes to about 16,000 square feet. The join between the lots is a guess that fits those three facts.

| Level | Height | Rooms |
| --- | --- | --- |
| 1 | 0 m | Host stand, Barra Rosa, dance floor, stage, curved stair, side stair from the candy shop's door, rear hall, two restrooms, La Tienda |
| 2 | 4.6 m | Dining room with the saguaro, Comedor bar, balcony round the well over the stage, yellow rose wall, kitchen, restroom |
| 3 | 9.6 m | Salón Disco with the second stage, lounge and pool table, wardrobe museum, the Nest (blue room, birdcage) |
| Roof deck | 9.7 m | Outside, on the real deck over the candy shop: door from the museum, rail counter, navy booths and three pink umbrellas |

## Real, read, invented

- **From the photo (street floor, rebuilt to match it 25 December 2026):** the corner stage with its weathered frame and black lattice over violet
  light on two sides, plank top, drums, black guitar cases, white slatted crate with a box on it, red and white oil drum, pink bulb letters and a
  tube "Live!" on a black curtain, two big hung speaker stacks, the blue "honky tonk" painting, plank rail along the whitewashed brick, steel dome
  lamps, black drum tables and black stools with backs, open dark ceiling, and the whitewashed arch with its ring of brick.
- **From text:** the curved tiled stair, the dining floor with cactus and booths, fringe lamps on three bars, mirrored saddle, birdcage in a blue room, rose wall, outfits on show, five bars, two stages, roof bar.
- **Matches the outside model:** footprint, party wall, doors, window positions, floor heights (set from the window rows), the deck.
- **Invented:** every room's exact place and size, all of the top floor's layout, the disco floor and mirror ball, pool table, shop, kitchen,
  restrooms, balcony, side stair, the swing, all lettering, prices, posters, murals and wallpaper.

## How it is built

- Three floors, each one collided mesh (walls and floors), one drawn mesh (furniture) and its own lights; one unlit mesh for neon and
  paper; three moving pictures (ticker, mirror ball, dance floor). About 20 draw calls and under 250,000 triangles.
- One 4096 px sheet is painted when you walk in (`print.ts`) and freed when you leave.
- It stands right above the real building, 900 m up, so the map and the neighborhood name stay right.
- `tests/unit/casa-rosa.test.ts` checks doors and windows against the outside, closed walls, a way to every room, all three stairs both
  ways with the player's physics, and the budgets.
