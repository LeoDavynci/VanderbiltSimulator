# Promo video: "One Day in Nashville"

About 3:00, 1920x1080, 30 fps. One day from sunrise on campus to downtown Lower Broadway nightlife,
ending in night and snow back on campus. Look: Storybook (the normal game look). Camera: a scripted
free camera (`tools/promo/director.js` driven by `tools/promo/record.mjs`), so every move is smooth
and can be re-shot exactly.

## Art direction

- **One arc:** the sun moves forward from morning fog on campus to golden hour, downtown neon at
  night, and snow back under campus lamps.
- **Camera language:**
  - *Rise / crane* (reveal a building or skyline, eased push-pull curve with subtle FOV breathe).
  - *Glide / dolly* (low and forward through arches, walks, interiors, and down Broadway).
  - *Orbit* (slow, sweeping low-to-high hero arc round a landmark or group).
  - *Chase* (behind and slightly off-axis from a rider, kart, helicopter, snowball, or ball).
  - *Match cut* (same direction and speed across relay cuts and doorway cuts).
- **Transitions** (rendered in `tools/promo/record.mjs` between reusable clips):
  - *Cross-dissolve* (`dissolve`) for mood and time shifts (sunrise, golden hour, night, snow).
  - *Dip to black* (`black`) between major acts (Campus to Broadway, Broadway to Finale).
  - *Exposure flash* (`flash`) on big drops and hits (Broadway reveal, bull, demolition, meteor).
  - *Directional slide wipe* (`wipe`) inside the midday ride relay and quick interior jumps.
  - *Hard cut* (`cut`) where momentum carries straight across.
- **Typography (game fonts only, loaded from `public/fonts/`):**
  - Main titles and campus captions: **Barlow** (900 uppercase display, 600 subtitle), matching the
    game's menus (`--display` / `--font`), paired with a Vanderbilt gold (`#f0c45c`) hairline rule and
    soft dark scrim so text stays readable over sky or snow.
  - Lower Broadway, honky tonks, and Cook Out accents: the game's own sign fonts loaded via
    `loadSignFonts()`: **Rye** (`Sign west`), **Lobster** (`Sign script`), **Alfa Slab One**
    (`Sign slab`), and **Oswald** (`Sign tall`).
  - Lower-thirds slide in smoothly and fade out; no narration, no HUD.
- **Music:** one licensed track with a quiet open, a build around 0:45, and a drop heading into
  play and Broadway. Add it to CREDITS.md before shipping audio.

## Shot list

Exact shot definitions, camera curves, fonts, and transitions live in `tools/promo/director.js` and
`tools/promo/record.mjs`.

### 1. Sunrise: the campus (06:45 to 08:15, fog to clear)
| Shot | Move | Text / Font | Transition in |
|------|------|-------------|---------------|
| `fog` | rise, FOV pull | | fade in |
| `kirkland` | orbit | Kirkland Hall (Barlow) | dissolve |
| `walk-trees` | low glide | | dissolve |
| `title` | wide crane pullback | One Day in Nashville / Vanderbilt Simulator (Barlow) | dissolve |

### 2. Morning: buildings, outside and in (09:30 to 11:00, clear)
| Shot | Move | Text / Font | Transition in |
|------|------|-------------|---------------|
| `warren-arch` | glide through arch | Warren College (Barlow) | black |
| `warren-in` | interior dolly | | cut |
| `moore-in` | interior dolly | Moore College (Barlow) | wipe |
| `alumni-in` | interior dolly | Alumni Hall / Cafe Menu (Barlow) | wipe |
| `rothschild` | orbit | Rothschild College (Barlow) | dissolve |
| `rothschild-in` | interior dolly | Rothschild College (Barlow) | cut |
| `fgh-in` | interior dolly | Featheringill Hall (Barlow) | wipe |
| `live-class` | push-in dolly | ENGR 1340 Live Class (Barlow) | cut |
| `ebi-in` | interior dolly | E. Bronson Ingram College (Barlow) | wipe |
| `kissam-in` | interior dolly | Kissam Center (Barlow) | wipe |
| `rand` | orbit | Rand Hall (Barlow) | dissolve |

### 3. Midday: getting around (12:30 to 14:00)
One continuous relay: each cut keeps the same forward speed and screen direction.

| Shot | Move | Text / Font | Transition in |
|------|------|-------------|---------------|
| `walk` | chase + jump | Walk. Run. Jump. (Barlow) | black |
| `bike` .. `bmx` | chase (5 bikes, BMX jumps) | Five bikes (Barlow) | wipe / cut |
| `scooter` .. `onewheel` | chase (4 scooters + onewheel) | Four scooters (Barlow) | wipe / cut |
| `squirrel` | low chase | Be a squirrel (Barlow) | cut |
| `car` | chase | Drive (Barlow) | wipe |
| `heli` | rising chase | Take the helicopter (Barlow) | dissolve |
| `swing` | chase | Swing across campus (Barlow) | flash |

### 4. Afternoon: play (16:30 to 17:30)
| Shot | Move | Text / Font | Transition in |
|------|------|-------------|---------------|
| `frisbee` | chase | Frisbee (Barlow) | flash |
| `spikeball` | orbit | Spikeball (Barlow) | cut |
| `volleyball` | chase | Volleyball (Barlow) | cut |
| `discgolf` | chase | Disc golf (Barlow) | cut |
| `fieldgoal` | game chase | Kick a field goal (Barlow) | cut |
| `basketball` | chase | Shoot hoops (Barlow) | cut |
| `memorial` | wide sweep | Memorial Gym (Barlow) | wipe |
| `k1` / `k1-race` | interior dolly, chase | Race at K1 Speed (Barlow) | wipe / cut |
| `beerpong` | sweep across table | Beer pong (Barlow) | flash |
| `cookout` | interior dolly | Cook Out (Sign slab) | black |

### 5. Nightlife: Lower Broadway & chaos (19:00 to 21:30)
| Shot | Move | Text / Font | Transition in |
|------|------|-------------|---------------|
| `broadway-dusk` | low glide down the strip | Lower Broadway (Sign west) | flash |
| `party-bus` | low tracking side/chase | Party Express (Sign tall) | cut |
| `casa-rosa` | interior dolly | Casa Rosa (Sign script) | wipe |
| `lucky-club` | interior dolly (Sir Loin bull) | Lucky Bastard Saloon (Sign slab) | flash |
| `honky-tonk` | interior dolly (Kevin bull) | Honky Tonk Central (Sign tall) | cut |
| `food-hall` | interior dolly | Assembly Food Hall (Barlow) | wipe |
| `demolition` | action dolly (fireball blast) | Demolition Lot (Sign slab) | flash |
| `broadway-night` | low glide, 9 PM crowd & headlights | Broadway After Dark (Sign tall) | dissolve |

### 6. Golden hour, aura & snow finale (17:30 to 21:00)
| Shot | Move | Text / Font | Transition in |
|------|------|-------------|---------------|
| `students` | orbit | Meet people (Barlow) | black |
| `aura-farm` | game aura orbit + moonrise | Aura farm (Barlow) | dissolve |
| `meteor` | locked low angle (comedy beat) | Or call down a meteor (Barlow) | flash |
| `lights` | night glide (lamps + headlights) | | dissolve |
| `snow` | orbit Christmas tree | Then it snows (Barlow) | dissolve |
| `snowfight` | chase | Snowball fight (Barlow) | cut |
| `goodnight` | high crane pullback | Come play / Vanderbilt Simulator (Barlow) | dissolve |

## How to film it

`tools/promo/record.mjs` launches Vite, intercepts `CONFIG` for film-level LOD/shadows/crowd,
blocks the live lobby WebSocket so nobody real is ever filmed, drives `tools/promo/director.js`
frame by frame on a frozen clock at 2x supersampling downsampled to 1920x1080 with motion blur,
saves one clip per shot in `DIR/clips/`, and joins them with transitions into `DIR/promo.mp4`.

```bash
node tools/promo/record.mjs --stills promo-out --only kirkland,broadway-dusk,beerpong
node tools/promo/record.mjs promo-out
```

Env vars: `FFMPEG` (default `ffmpeg`), `CHROME` (optional browser binary).
Clips already rendered in `DIR/clips/` are reused unless named with `--only`.
