# Promo video: "One Day on Campus"

About 3:00, 1920x1080, 30 fps. One day from sunrise to night, ending in snow.
Look: Storybook (the normal game look). Camera: a scripted free camera, not the in-game drone,
so every move is smooth and can be re-shot exactly.

## Art direction

- **One idea:** the sun only moves forward. The light tells the viewer where they are in the video.
- **Camera:** four moves only. *Rise* (reveal a building), *glide* (low and forward), *orbit* (slow, a
  hero building), *chase* (behind a rider or ball).
- **Rhythm:** cut on the beat. Landmarks hold 4 s, activities 2 to 3 s, rides 2 s.
- **Text:** one small name, bottom left, per place. No narration, no HUD.
- **Doors:** go inside by gliding at a door and cutting on the doorway to the same forward move indoors.
- **Music:** one licensed track with a quiet open, a build at 0:45 and a drop at 1:40. Add it to CREDITS.md.

## Shot list

Hours are targets. Check one still per shot before recording the whole thing.

### 1. Sunrise: the campus (0:00 to 0:22, 06:45, light fog)
| # | Time | Shot | Move | Text |
|---|------|------|------|------|
| 1 | 0:00 | Black, birdsong, then fog over the trees | rise | |
| 2 | 0:05 | Kirkland Hall comes out of the fog | orbit | Kirkland Hall |
| 3 | 0:11 | Down the walk under the trees, a squirrel crosses | glide | |
| 4 | 0:16 | High pull back over the whole campus | rise | Title card |

### 2. Morning: the buildings, outside and in (0:22 to 1:05, 09:00 to 11:00, clear)
| # | Time | Shot | Move | Text |
|---|------|------|------|------|
| 5 | 0:22 | Warren arch, fly through it into the court | glide | Warren College |
| 6 | 0:27 | Warren lounge, then hallway | glide | |
| 7 | 0:31 | Moore lounge and a student room | glide | Moore College |
| 8 | 0:36 | Alumni Hall door, into level 1 | glide | Alumni Hall |
| 9 | 0:42 | Rothschild exterior, then the great room | orbit, cut | Rothschild College |
| 10 | 0:49 | Featheringill atrium, up past the curved galleries | rise | Featheringill Hall |
| 11 | 0:54 | Quick cuts, 1.5 s each: E. Bronson Ingram dining hall, Kissam, Kirkland, Mayfield, Stevenson | glide | names |
| 12 | 1:02 | Burst out of a window line to Rand and the lawn | glide | Rand Hall |

### 3. Midday: getting around (1:05 to 1:40, 12:30)
One continuous relay: each cut keeps the same speed and screen direction, and only the ride changes.

| # | Time | Shot | Move |
|---|------|------|------|
| 13 | 1:05 | Walk, run, jump | chase |
| 14 | 1:08 | City, road, mountain, cruiser, BMX (the BMX lands a spin) | chase |
| 15 | 1:17 | Electric scooter, kick scooter, off-road scooter, onewheel carving on grass | chase |
| 16 | 1:24 | Squirrel mode up a tree | low chase |
| 17 | 1:27 | Car onto West End, then a shuttle and the FSAE car pass | side track |
| 18 | 1:31 | Helicopter lifts off, camera rises with it | rise |
| 19 | 1:35 | Jump from height into web swing, then glider | chase |

### 4. Afternoon: play (1:40 to 2:20, 16:30, the music drops)
| # | Time | Shot | Where |
|---|------|------|-------|
| 20 | 1:40 | Frisbee catch, follow the disc from hand to hand | Alumni Lawn |
| 21 | 1:46 | Spikeball smash, students 2 on 2 | Centennial Park |
| 22 | 1:50 | Volleyball rally | Centennial Park |
| 23 | 1:54 | Frisbee golf, ride behind the disc into the target | Alumni Lawn |
| 24 | 1:58 | Field goal, ball through the posts | FirstBank Stadium |
| 25 | 2:02 | Basketball shot, then cut inside to the same shot in Memorial, full crowd | Rec Center, Memorial Gym |
| 26 | 2:09 | Call a ride at EBI Circle, then the K1 Speed grid, green light, two karts side by side | K1 Speed |

### 5. Golden hour: life on campus (2:20 to 2:40, 18:50)
| # | Time | Shot |
|---|------|------|
| 27 | 2:20 | Talking to a student, a dog runs by |
| 28 | 2:24 | Feeding a squirrel; a golden squirrel flashes past |
| 29 | 2:28 | A laptop on a cafe table |
| 30 | 2:32 | Friends together, each doing a different emote |
| 31 | 2:36 | Meteor in the distance, everyone looks up (comedy beat, music stops for it) |

### 6. Night and snow (2:40 to 3:00, 21:00)
| # | Time | Shot | Move |
|---|------|------|------|
| 32 | 2:40 | Lamps and windows come on across campus | glide |
| 33 | 2:45 | Snow starts, fairy lights and the Christmas tree | orbit |
| 34 | 2:50 | Snowball fight | chase |
| 35 | 2:55 | High pull away over the lit campus, title and "come play" | rise |

## How to film it

Extend `tools/title-video/record.mjs`, which already renders offline at full detail, freezes time,
sets weather and downsamples from 4K. Frame rate does not matter because each frame can take as long
as it needs. It needs:

1. A shot list with camera paths, an hour and a weather per shot (now it only orbits at one hour).
2. Entering interiors (`window.buildingAccess` already does this for screenshots).
3. Staging: a scripted player and students for each ride and sport. This is most of the work.
4. Motion blur by averaging a few sub-frames, and name captions added in ffmpeg.

Build order: camera shots (acts 1 and 6), then interiors (act 2), then rides and sports (3 to 5).
Each act renders alone, so it can be watched and fixed before the next.
