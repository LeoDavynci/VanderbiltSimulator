# The club inside the Lucky Bastard Saloon

The saloon at 408 Broadway and its annex, joined into one over-the-top club. The outside follows the real building
(`shared/broadway/north.ts`). **The inside is invented**: no plan or indoor photo of the real place was found, and it does not claim to look
like it. Plan in `shared/luckyClubPlan.ts`, still parts in `src/world/luckyClubInterior.ts`, moving shapes and the show in
`src/world/luckyClub/`, the systems in `src/systems/luckyShow.ts`, `clubRoom.ts` and `clubMusic.ts`, tunables in `CONFIG.luckyClub`.

## Where the ideas come from

Read 25 December 2026. No video could be watched here, and no picture is in the repo.

| Source | How | What was taken from it |
| --- | --- | --- |
| OMNIA, Las Vegas | One Google Maps photo (August 2025), private reference | Rings of light at different heights over the floor, beams through haze, a line of moving words round the balcony, everything in one color at a time |
| Zouk, Las Vegas | One Google Maps photo (November 2020), private reference | The entrance: a ceiling of slats and walls of folding light, which became the tunnel |
| TAIT, Live Design and Las Vegas Weekly on OMNIA; PLSN on Drai's | Search summaries only, their sites cannot be opened here | The rings rise, fall and tilt on winches; a huge ball in the middle of the room |
| Visit Music City on Lucky Bastard | Search summary only | A big stage, a dance floor, a second floor used for a Halloween party |

## The rooms

| Place | What is there |
| --- | --- |
| Lobby | Both street doors, the boot check, house rules, velvet ropes. The annex door leads straight to the floor |
| Tunnel | 16 m of light from the saloon door to the bar room |
| Bar room | Last Chance Trough, Sir Loin the bull (E to ride, A and D to balance, eight seconds wins), two restrooms, stairs to the lounge |
| Hall | Round floor sunk 54 cm, four rings, a mirror ball in a cowboy hat, a DJ in a giant boot, the big screen, The Watering Hole |
| Upstairs (3.9 m) | Balcony on two sides of the hall with booths, and the pony lounge with its own bar |

## The show

One song of 128 beats at 124 a minute: groove, break, build, drop. Every light, the rings, the crowd and the screens follow that one clock, and
the clock follows the music. The music is made in code, plays only inside, and uses the "Crowds, bell, dogs and music" slider.

- **Photosensitive players:** nothing flashes the whole view. The room's brightness swells by at most a fifth, colors fade into each other, and
  the quickest change is once a beat, about twice a second.
- **Less motion:** "Reduce camera motion" in the settings, or the same switch of the computer, slows the rings, beams, screens and crowd,
  stops the swells and changes the floor once every four beats.
- At the drop fog comes up round the floor and paper comes down over it.
- The dancers are generic, local to each player, and nobody bumps into them.
