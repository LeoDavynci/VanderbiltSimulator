# Every sound in the game

An inventory of every sound the game makes, where it comes from and what controls its volume.
Line numbers are from `main` at d6bdca6f. Tunable numbers live in `src/core/config.ts` under `audio` (lines 2784 to 2824) unless noted.

## How volume works

- **Master volume**: `save.settings.volume`, the first slider in Settings > Sound (`src/ui/menus.ts:584`). Range `CONFIG.ui.volumeRange` (0 to 1).
- **Mixer channels**: 8 sliders, each multiplies the master (`src/core/mixer.ts:2`, labels at `src/core/mixer.ts:6`, drawn at `src/ui/menus.ts:587`).

| Key | Slider label | What actually uses it |
|---|---|---|
| `ambience` | Wind and birds | Day bird loops, night breeze and owls, **and the sport crowd cheers and groans** |
| `steps` | Footsteps and leaves | Footsteps, leaf rustles |
| `web` | Web and air rush | Web thwip, wind rush in the air |
| `impacts` | Punches and crashes | Punches, slaps, ball hits, car crashes and scrapes, tire squeal, meteor, sport impacts |
| `horns` | Car horns | Horns **and the car engine hum** |
| `helicopters` | Helicopters | Player helicopter rotor, sky traffic helicopter |
| `voices` | Voice peeps | Babble voices for every spoken line |
| `crowd` | Crowd, bell and music | Campus murmur, tower bell, event loops (singers, leaf blower, party music), dog barks |

- **Silenced when**: the game is paused, the tab is hidden or the window loses focus (`src/core/audioFocus.ts:13`). Ambience and campus audio also go silent indoors.
- **Start**: every Web Audio system builds its `AudioContext` on the first `pointerdown` or `keydown`, because browsers block sound before a gesture.
- **Engines**: 4 separate `AudioContext`s (PlayerAudio, AmbientAudio night synth, CampusAudio, SportAudio) plus 4 `HTMLAudioElement`s (two bird loops, two helicopter loops). No Babylon `Sound` is used anywhere.

## Audio files

All under `public/assets/audio/` (4.1 MB total). Every file has a CREDITS.md row.

| File | Used for | Loaded by | CREDITS.md |
|---|---|---|---|
| `wind-birds.ogg` | Day ambience, wind and birds layer | `src/systems/ambientAudio.ts:10` | Line 62 row "Birds and wind ambience loop", OpenGameArt, CC0 |
| `birds.ogg` | Day ambience, birds layer | `src/systems/ambientAudio.ts:11` | Line 61 row "Birds ambience loop", isaiah658, CC0 |
| `sfx/step-L1..3.ogg`, `sfx/step-R1..3.ogg` | Footsteps on grass | `src/systems/playerAudio.ts:17-18` | Line 63 "Footstep sounds", Fantozzi, CC0 |
| `sfx/stone-L1..3.ogg`, `sfx/stone-R1..3.ogg` | Footsteps on pavement and indoors | `src/systems/playerAudio.ts:15-16` | Line 63 "Footstep sounds", Fantozzi, CC0 |
| `sfx/thwip-3/4/5.mp3` | Web shot | `src/systems/playerAudio.ts:19` | Line 64 "Web thwip sounds", Swishes Sound Pack, CC0 |
| `sfx/rustle-01..04.mp3` | Leaves near trees | `src/systems/playerAudio.ts:20` | Line 65 "Leaf rustle sounds", qubodup, CC0 |
| `sfx/air.ogg` | Wind rush while airborne | `src/systems/playerAudio.ts:21` | Line 66 "Wind rush loop", Icy Heights, CC0 |
| `sfx/helicopter.mp3` | Rotor loop, player helicopter and sky traffic | `src/systems/helicopter.ts:74`, `src/systems/skyTraffic.ts:43` | Line 67 "Helicopter rotor loop", aquinn, CC0 |
| `public/title/tour.mp4` | Title screen background video | `src/ui/backdrop.ts:10` | Line 15 "Title screen video", project source. Played **muted** (`src/ui/backdrop.ts:17`), so it makes no sound |

## Player

`src/systems/playerAudio.ts`, registered at `src/main.ts:664`.

| Sound | When you hear it | Channel / setting | Source | Kind |
|---|---|---|---|---|
| Footsteps, grass | Walking or running on grass, feet alternate. Running is faster, louder (`runGain`) and pitched up 15% | `steps`, `audio.step` (config 2815) | `src/systems/playerAudio.ts:283-289` | File (step-*.ogg) |
| Footsteps, pavement | Same, on a path from `paths.json` or anywhere indoors | `steps`, `audio.step` | `src/systems/playerAudio.ts:287-288` | File (stone-*.ogg) |
| Leaf rustle | Random rustles within 16 m of a tree trunk, louder closer | `steps`, `audio.rustle` (2816) | `src/systems/playerAudio.ts:297-303` | File (rustle-*.mp3) |
| Web thwip | Each web shot (`motion.shots` changes) | `web`, `audio.thwip` (2818) | `src/systems/playerAudio.ts:291` | File (thwip-*.mp3) |
| Wind rush | Airborne or swinging above 8 m/s, louder and faster up to 34 m/s | `web`, `audio.air` (2817) | `src/systems/playerAudio.ts:148-154`, `:293-296` | File (air.ogg, looped) |
| Punch (thud) | Your punch lands on a player, NPC or professor (`src/main.ts:922`), you ram people (`:927`), ride into someone (`:898`, `:931`), you get hit (`:275`, `:974`), a snowball hits (`src/systems/snowballs.ts:143`) | `impacts`, `audio.thud` (2806) | `src/systems/playerAudio.ts:215-232` | Code: lowpass noise + bandpass crack + falling sine |
| Slap | Slap hits, and a squirrel biting your ankle (`src/main.ts:270`) | `impacts`, `audio.slap` (2805) | `src/systems/playerAudio.ts:215-224` | Code: highpass noise burst |
| Volleyball / spikeball hit | Ball touches within `lawnGames.soundM` (45 m), louder for spikes and smashes (`src/systems/lawnGames.ts:382`, `src/systems/spikeball.ts:208-209`) | `impacts`, `audio.ball` (2807) | `src/systems/playerAudio.ts:113-116` | Code: same thud recipe, ball settings |

## Voices

| Sound | When you hear it | Channel / setting | Source | Kind |
|---|---|---|---|---|
| Babble voice ("peeps") | Any spoken line within 18 m: your chat (`src/main.ts:298`), other players' chat (`:305`), NPC barks (`:894`), overheard laughs (`:956`), avatar face preview (`:406`), Chancellor (`src/systems/chancellor.ts:76`), Mr. C (`src/systems/mrC.ts:77`), talk dialogue (`src/systems/talk.ts:163`, louder `talkGain`) | `voices`, `audio.voice` (2787) | `scheduleVoice` `src/systems/playerAudio.ts:31-76`, `babble` `:180-186` | Code: sawtooth through two vowel bandpass filters and a lowpass body. Per-speaker presets: player, chancellor, mascot, student (config 2792-2795) |

## Vehicles

| Sound | When you hear it | Channel / setting | Source | Kind |
|---|---|---|---|---|
| Car horn, yours | Press N while driving (`src/systems/rides.ts:301`) | `horns`, `audio.honk` (2819) | `src/systems/playerAudio.ts:235-243` | Code: two detuned sawtooth notes, lowpass |
| Car horn, traffic | AI car stuck behind something within range (`src/systems/traffic.ts:182-186`, emitted at `src/main.ts:988`) | `horns`, `audio.honk`, fades out by 70 m | `src/systems/playerAudio.ts:235-243` | Code |
| Engine hum | While driving a car, pitch follows rpm | `horns` (not its own slider), `audio.engine` (2822) | `src/systems/playerAudio.ts:162-165`, `:312-314` | Code: sawtooth through lowpass |
| Tire squeal | Skidding while driving | `impacts`, `audio.tire` (2821) | `src/systems/playerAudio.ts:156-161`, `:309-311` | Code: looped bandpass noise |
| Car crash | Big speed drop in a car, or a hard landing (`src/systems/rides.ts:297`, `:302`) | `impacts`, `audio.crash` (2820) | `src/systems/playerAudio.ts:246-262` | Code: noise + metal clang + falling thump |
| Wall scrape | Glancing contact along a wall or curb (`src/systems/rides.ts:303`) | `impacts`, `audio.scrape` (2823) | `src/systems/playerAudio.ts:265-275` | Code: bandpass noise, rate limited |
| Helicopter rotor, yours | Flying or near your helicopter, louder as the rotor spins up | `helicopters`, `helicopter.soundGain` 0.5 (config 2725) | `src/systems/helicopter.ts:74`, `:89-94` | File (helicopter.mp3, HTML audio) |
| Helicopter rotor, sky traffic | A passing daytime helicopter, audible 150 m to 1100 m | `helicopters`, `skyTraffic.heli.soundGain` 0.3, `audibleM` (config 2778) | `src/systems/skyTraffic.ts:43`, `:96`, `:130-141` | File (helicopter.mp3, HTML audio) |

## Ambience and animals

| Sound | When you hear it | Channel / setting | Source | Kind |
|---|---|---|---|---|
| Wind and birds loop | Daytime, outdoors | `ambience`, `audio.wind` 0.15 (2808) | `src/systems/ambientAudio.ts:10`, `:82-98` | File (HTML audio, looped) |
| Birds loop | Daytime, outdoors | `ambience`, `audio.birds` 0.2 (2808) | `src/systems/ambientAudio.ts:11`, `:82-98` | File (HTML audio, looped) |
| Night breeze | Night, outdoors, crossfades with the day loops | `ambience`, `audio.nightWind` (2813) | `src/systems/ambientAudio.ts:62-69` | Code: looped brown noise, lowpass |
| Owl hoots | Night, outdoors, every 6 to 15 s, panned randomly | `ambience`, `audio.owl` (2814) | `src/systems/ambientAudio.ts:100-127`, notes from `src/systems/ambientAudioMath.ts` | Code: sine + triangle sweep |
| Dog bark | A campus dog barks (chasing a squirrel or you as a squirrel), within 40 m | `crowd`, `audio.bark` (2812) | `src/systems/campusAudio.ts:152-162`, wired at `src/main.ts:961-964` | Code: 1 to 3 sawtooth yips, bandpass |

## Campus life

`src/systems/campusAudio.ts`, registered at `src/main.ts:960`. All synthesized.

| Sound | When you hear it | Channel / setting | Source | Kind |
|---|---|---|---|---|
| Crowd murmur | Outdoors, follows how many NPCs talk near you (`crowd.murmur`) | `crowd`, `audio.crowd` (2810) | `src/systems/campusAudio.ts:52-82`, `:91-93` | Code: 14 babble voices rendered once offline from overheard lines, looped twice out of step |
| Tower bell | Each hour and as classes let out (`strikesAt`), 8:00 to 22:00, audible 650 m from (0, 0) | `crowd`, `audio.bell` (2811) | `src/systems/campusAudio.ts:140-149`, schedule in `src/systems/campusAudioMath.ts` | Code: six bell partials |
| Carolers / singers | Campus singers event (`src/systems/campusEvents.ts:108`), within 45 m | `crowd`, `audio.singers` (2812) | `src/systems/campusAudio.ts:107-112`, chords `:125-129` | Code: four detuned sawtooths through formant filters, C Am F G |
| Leaf blower | A worker with a leaf blower (`src/systems/campusEvents.ts:98`), within 55 m | `crowd`, `audio.blower` (2812) | `src/systems/campusAudio.ts:113-117` | Code: bandpass noise + revving sawtooth |
| Party music | Greek house party (`src/systems/campusEvents.ts:91`), within 80 m, "through a wall" | `crowd`, `audio.music` 118 bpm (2812) | `src/systems/campusAudio.ts:130-136` | Code: kick drum + bass line |

## Sports and lawn games

`src/systems/sportAudio.ts`, created at `src/main.ts:510`, wired to events at `:511-513`. Remote players' plays go through `SportAudio.from` with distance falloff (`CONFIG.remoteSports.soundM` 60 m): `src/systems/remoteBall.ts:146`, `src/systems/remoteKick.ts:57`, `src/systems/remoteDisc.ts:248`. Gains are in the `T` table at `src/systems/sportAudio.ts:7-11`, **not** in config.ts. All synthesized.

| Sound | When you hear it | Channel | Source |
|---|---|---|---|
| Ball bounce | Basketball hits the floor | `impacts` | `src/systems/sportAudio.ts:73`, `:172-175` |
| Rim clank | Basketball hits the ring or pole | `impacts` | `:77-82` |
| Backboard thud | Basketball hits the board; also disc hits a wall or chair | `impacts` | `:84-89` |
| Net swish | Basketball through the net | `impacts` | `:91-94` |
| Kick | Field goal kick | `impacts` | `:96-100` |
| Upright doink | Field goal hits the post | `impacts` | `:102-107` |
| Cheer | Field goal good, disc golf best score | `ambience` | `:109-117` |
| Perfect fanfare | Field goal perfect: cheer + rising four notes | `ambience` + `impacts` | `:120-123` |
| Groan | Field goal no good | `ambience` | `:125-132` |
| Disc whoosh | Disc golf or frisbee throw | `impacts` | `:135-139` |
| Disc on turf | Disc skips off grass | `impacts` | `:142-146` |
| Chains | Disc in a basket | `impacts` | `:149-156` |
| Trash can tin | Disc hits a bin, plus a squeak "tenant" | `impacts` | `:159-164` |
| Dribble | Disc caught by a catcher | `impacts` | `:75`, `:69` |
| Pop | Something new appears on the lawn | `impacts` | `:167` |
| Score chime | 3 notes for a hit, 4 for a round, 5 for best | `impacts` | `:170` |

Frisbee catch also emits `discGolf` events (`src/systems/frisbeeCatch.ts:263`), so it shares these sounds.

## Disasters

| Sound | When you hear it | Channel / setting | Source | Kind |
|---|---|---|---|---|
| Meteor approach roar | Meteor sandbox, as a meteor falls toward you (`src/systems/meteorSandbox.ts:201`) | `impacts`, `audio.meteor` (2801) | `src/systems/playerAudio.ts:188-212` | Code: looped noise with rising lowpass |
| Meteor impact | Meteor lands, louder closer (`src/systems/meteorSandbox.ts:235`) | `impacts`, `audio.meteor.impact` | `src/systems/playerAudio.ts:109-111` (thud recipe) | Code |

## Music and UI

| Sound | Status |
|---|---|
| Background music | None. The only music is the synthesized party bass heard near Greek houses. |
| Title screen | Video is muted, no title music. |
| UI clicks, toasts, menus | None. |
| Server (`server/`) | No sound. `mutedUntil` in `server/src/moderation.ts:19` is chat moderation, not audio. |

## Gaps noticed

**Things with no sound that probably need one**
- Bikes, onewheels and other two-wheelers: no rolling, pedal or motor sound (only the bop when you ride into someone).
- Drone (`src/systems/drone.ts`): silent.
- Weather (`src/systems/weather.ts`): no rain or thunder, even though rain already changes NPC behavior.
- Snowball throw: only the hit plays, not the throw.
- Doors (`src/systems/doorTransition.ts`, `src/systems/courtDoors.ts`), elevators and indoor spaces: indoors only has footsteps, no room tone.
- UI: no menu, toast or place discovery sound. No title music.
- Traffic cars: other cars have no engine sound, only horns.

**Credits**
- Every shipped audio file has a CREDITS.md row. No missing entries.
- Rows for thwip, rustle and air (CREDITS.md lines 64 to 66) give file names but not the full `public/assets/audio/sfx/` path the other rows use.
- Synthesized sounds are credited only for the meteor (line 68) and disc golf (line 155). Voices, horns, crashes, crowd, bell, owls and sports are also original synthesis but have no row. Not a license problem, just inconsistent.

**Duplicates and mismatches**
- `helicopter.mp3` is opened by two separate `Audio` elements (`src/systems/helicopter.ts:74`, `src/systems/skyTraffic.ts:43`), so both can play at once.
- Sport crowd cheers and groans follow the `ambience` slider ("Wind and birds"), while the campus crowd follows `crowd` ("Crowd, bell and music"). Players will expect cheers under Crowd.
- The car engine hum is on the `horns` bus, so muting horns also mutes the engine.
- Four `AudioContext`s each build their own white noise buffer (`playerAudio.ts:156`, `ambientAudio.ts:63`, `campusAudio.ts:77`, `sportAudio.ts:183`).
- SportAudio's gains live in a local table (`src/systems/sportAudio.ts:7`) instead of config.ts, against the project rule; the comment says until the sports are wired in, and they now are.
