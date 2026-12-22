# Character overhaul

Plan for `feat/character-rig-emotes-faces` at `b21bfc3`. No implementation yet. Written by GPT-6.3 Astra, checked by a Claude Sonnet validator, then revised from that check.

**Keep the generated students and the planted-foot solver.** Give the player and featured NPCs one skinned body, a small animated face and independently poseable hands. Keep background people on the shared, thin-instanced rig. A student who starts a conversation can switch representations without changing identity or restarting a step.

The first proof should be a close two-shot. One student catches the other's eye, waves and asks “Is this the line for the other line?” The listener blinks, raises one brow, points, then laughs. Check the same exchange with 50 students crossing behind them.

## Baseline and failure modes

Paths below are relative to the repo. Line numbers refer to the baseline.

- `src/player/character.ts:5-11,37-68,90-169` defines a boolean and 21 indexed choices, six face proportion presets, five heights, four builds and 14 hair styles. `normalizeLook` clamps invalid choices and understands legacy hair and hoodie saves. `src/core/save.ts:37-82` stores a v1 object. The menu normalizes it, forces average build and hides build and heritage. Changing body also changes hair. Edits immediately save and update the preview (`src/ui/menus.ts:115-119,618-672`, `src/main.ts:304,389-392`).
- `src/player/bodyShapes.ts:18-43,262-271,332-373,375-438` lofts rings, boxes and ellipsoids, caches geometry by key and selects colored pieces with per-look scale and pivot. `src/player/avatar.ts:23-68,93-160` expands each triangle to three corners, bakes directional color, points shaded normals up and merges by joint. A shared material still leaves 12 separate body meshes. The rig is a TransformNode hierarchy with a separate glider.
- `src/player/walker.ts:597-645` feeds speed, phase, acceleration, turn, seat, ride, air and action state to `avatarAnim.ts:115-166,306-324,352-504` in the same directory. Distance drives phase. Heel and ball roll, two-link leg reach, landing compression, seeded gait styles and idle shifts already work. `avatar.ts:198-219` applies Euler angles and selective easing. Rolls bypass interpolation. `rideFit.ts:6-43` solves grip and pedal reach. Keep those constraints.
- Hips deliberately stay level. Arms mirror one sine and shoulder twist follows that same signal (`src/player/avatarAnim.ts:444-465,495-502`). A single rigid trunk carries the pelvis, shoulders and head. Elbows only flex. Hands are boxes fused to forearms, with fingertip attachment nodes (`src/player/bodyShapes.ts:350-360`, `src/player/avatar.ts:105-120`). A wave hinges at the elbow, a point has no index finger and clapping never reaches contact. Dance alters the hips and knees after foot placement.
- `src/player/avatarAnim.ts:228-282,475-485` mostly loops timed waves under a common envelope. Talking gestures with arms and head only. Eyes, brows and lips merge into the skull. `src/npc/gazeMath.ts:4-38` already picks targets and pitch. `src/systems/crowd.ts:843-854,1282-1304` supplies glances, nods, phone, weather and speaking turns. `src/npc/barks.ts:58-83` can reject a line before showing it.
- The wheel reads the ordered list in `src/player/emotes.ts:1-11` (`src/ui/emoteWheel.ts:28-92`, `src/ui/emoteWheelMath.ts:3-18`). Movement, invalid state or timeout drops the action immediately. Dance and crawl are blocked while seated (`src/player/walker.ts:404-407,1289-1292`). Remote players start a local clock on a changed code and reconstruct web/roll state (`src/systems/remotePlayer.ts:123-179`, `src/player/remoteWebPose.ts:23-47`). There is no transmitted clip time.
- `src/systems/crowd.ts:42-80,226-230,790-811,1282-1318` reposes one bare rig and writes matrices to fixed slots grouped by piece. Past 40 m it usually writes every third frame. Simulation and geometry remain. Inactive bodies scale to zero and props get zero matrices, but host counts stay full. The pool scales with tier (`src/main.ts:552-563`, `src/core/config.ts:1046-1048,1149-1152`).
- Professors, room sitters, My NPC and remotes each own a full Avatar (`src/systems/professors.ts:525-555,590-593,641-689`, `roomPeople.ts:40-64`, `myNpc.ts:40-44,108-124`, `remotePlayer.ts:63-67`, same directory). Faculty use stable roster IDs and numeric overrides (`src/npc/professorMath.ts:29-58`, `shared/professorLooks.ts:1-31`). Special NPC builders independently merge painted parts onto bare rigs (`src/systems/mrC.ts:51-73`, `src/systems/chancellor.ts:51-73`). Disguises use those shapes through Avatar. The two heads already separate painted feature keys before merging (`src/player/mrCShape.ts:93-132`, `src/player/chancellorShape.ts:239-288`).

### Computed cost per visible color pass

I ran the checkout's generators and Babylon 9.38.1 NullEngine in memory. Counts below use indices divided by three, doubled for unsided limb pieces worn on both sides. Draws are inferred from enabled single-submesh meshes or nonempty hosts. They exclude culling, shadows, vehicles, tags, floating text and gear unless listed. These are submission estimates, not GPU measurements.

| Current representation | Triangles | Body draws |
| --- | ---: | ---: |
| Player, remote, My NPC or sitter | Default 1,874. All ordinary combinations 1,376 to 2,758 | 12 each |
| Glider | 648 extra, included in the default Avatar's 2,522 even when disabled | +1 when open |
| Faculty, all 215 roster looks | 1,376 to 2,182 each, mean 1,812 | 12 each |
| Existing Mr. C / Chancellor geometry | 2,828 / 3,058 | 12 each |
| First 50 seeded crowd slots | 96,084 worn, 98,116 submitted including prop slots | 50 shared |
| High tier, 280 slots | 537,244 worn, 548,108 submitted, about 1,958 per slot | 50 shared, about 0.18 per slot |

Reproduce with `tests/unit/body-shapes.test.ts:22-73`, seed 4242, one deck and `buildCrowdParts`. Sum indices × thinInstanceCount / 3. There are 7,414 matrices at high tier. The test labeled 60 uses the configured pool. Its separate 400-look sample misses the maximum found by enumerating body, hair style, wardrobe and extras. A 50-live high-tier scene still has the 280-slot buffers. Each extra wearer of an existing shape adds zero draws.

The larger draw risk is 24 sitters × 12 = 288 before the room itself, or 18 outdoor faculty × 12 = 216 (`src/core/config.ts:1380-1393`). A visible name plate adds one draw and two triangles (`src/systems/nameTag.ts:51-75`). The shadow list also matches avatar mesh names (`src/systems/shadowRules.ts:1-7`).

**Reproducible motion defect.** On the default standing rig I sampled clap at 0.01 s intervals for 2.4 s. Transforming each palm center (0, −0.30, 0.004) through its forearm world matrix gave **25.0 cm minimum separation**. The palms are only 2.8 cm thick. Test the inner surfaces and opposing normals on the new rig.

## Options and research

- **Extend rigid parts only.** Least disruption to existing math and props. Every independently drawn wrist, digit or joint adds another submission and exposes seams when bent. Good for the shared background rig.
- **Import a skinned GLB and clips.** Strong authored silhouettes and repeatable performance beats. Requires a source license, outfit weights, retargeting, size variants and a second crowd pipeline. [Khronos skins][skin] explain joint weights and inverse binds. [Animation samplers][keys] separate keyed timing from the skeleton. Neither requires importing an asset.
- **Recommended hybrid.** Generate one skinned mesh from the same colored pieces for featured actors. Preserve the TransformNodes as pose controls and sockets. Use sparse keyed poses for deliberate acting over procedural locomotion and adjustable reach. Reuse the drone throw's key sampling idea (`src/player/avatarAnim.ts:205-218`). No DCC round trip, dependency or external art.
- **Crowd baking.** [Babylon VAT][vat] stores bone matrices per frame for skinned meshes. A thin instance supplies start, end, offset and speed. The pinned shader samples discrete frames with no simultaneous clip blend. A 12-bone, 120-frame float bake costs (12 + 1) × 16 × 4 × 120 = 99,840 bytes before overhead. It needs weighted geometry, phase correction on entry and an outfit/color strategy. Existing per-piece hosts cannot gain that benefit just by attaching a texture. First compact and simplify them. If laptop profiling still identifies distant pose evaluation as the bottleneck, benchmark one baked walk/idle prototype against LOD2 before adopting it. The PRD calls for full skeletal motion within 80 m. This proposal preserves near reactions but reduces detail earlier. Record the proposed deferral of baking and revised visual distances in `docs/PRD.md` and `docs/decisions.md` on approval.
- **Faces.** [Morph targets][morph] smoothly blend matching vertex layouts but whole-head targets duplicate irrelevant data across hairstyles. An eye and mouth atlas can swap independent UV cells as in `src/npc/barkMath.ts:1-10`. It steps between images and looks flat in profile. Choose a small, curved, fixed-topology set of 3D features with [updatable vertices][vertices]. Blend only feature offsets on CPU for close actors. No per-expression meshes, textures or shaders.

## Target design

### Body and controls

Use one rest hierarchy, meters and radians, +z forward. Take matching dimensions from `CONFIG.riderBody`. Keep the seven existing piece categories as legacy attachment groups. Separate the richer joint identifiers so existing painted parts, crowd loops and bone maps stay exhaustive.

- Feet-space root → pelvis → lower spine → chest → neck → head. Independent jaw opening and left/right eye aim are face controls. Give pelvis, spine, head, shoulders, hips, wrists and ankles independent rotation axes, with anatomical limits.
- Each side branches from chest through clavicle → upper arm → elbow/forearm with twist → wrist/palm. The hand is a thumb (opposition and bend), an index finger and a three-finger mitten, two segments each. Five independent fingers would not fit the triangle caps below. Use open, relaxed, fist, grip and point presets with individual overrides. Retain palm-grip and fingertip sockets.
- Each side branches from pelvis through thigh → knee → ankle → toe ball. Knees and elbows hinge. Preserve `bones.head`, `bones.torso`, `rightHand`, `handPos`, `restScale`, ride scale and root ownership for camera, mode transitions, drone, meteor and rope users.
- Transform pieces once into root-local bind space. Link Babylon bones to the matching local nodes. Apply placement and height only on the mesh parent. Start with rigid weights, then blend adjacent rings at shoulders, waist, elbows and knees. Keep props rigid. Preserve the color and light masks. Bound the mesh for reach and flips, dispose its skeleton on replacement.
- Improve silhouettes with a distinct jaw and neck, sloped shoulders, tapered sleeves, fitted cuffs, curved palms and a defined shoe toe. Remove hidden caps and covered skin, simplify soles, straps and hair strands before adding loops. Keep the existing range of hair silhouettes, skin tones, builds, garments and bags. Compare front, side and rear under sun and lamps.

### Rendering budget

Proposed ceilings include the worn outfit and face. They are provisional: the default body has only 326 triangles of headroom and the specials 142, so step 3 counts a prototype first and reports before any cap is fixed. `tests/unit/body-shapes.test.ts` caps a person at 2,600 triangles today and that limit changes with it. Keep gliders, temporary held items, labels and shadow passes separate in the report. All distances, caps, angles, timings and other tunables belong in `src/core/config.ts`.

| Level | Selection | Triangles per person | Color draws |
| --- | --- | ---: | --- |
| LOD0 | The player, the preview, and whoever is in a cutscene or a direct interaction | ≤2,200 default, ≤3,000 dressed, ≤3,500 existing specials (raised from 3,200 by the owner) | 1 skinned body + 1 face |
| LOD1 | Every other visible person through 40 m | ≤1,050 | ≤32 shared hosts |
| LOD2 | Beyond 40 m to existing simulation or visibility cutoff | ≤350 | ≤10 shared hosts |

- Use [bone reduction][lod] by omitting finger, toe, wrist and face work on the shared bare rig. LOD1 keeps the current major pivots, coarse hair silhouettes, eyes, sleeve length, skirt, bag, shoe colors, hats, glasses, scarves and headphones. The 32-host cap is unproven against that list (the crowd uses 50 today), so step 9 measures it and adjusts. Use lower ring counts and merge same-tint pieces per joint. LOD2 keeps head, torso, contrasting hair, articulated limbs and foot shapes. Share mirrored geometry. Keep large props like umbrellas visible.
- Keep one shared set of dynamic batches for outdoor students, room sitters and professors. Each system owns simulation, IDs, seats and tags. Submit look, pose inputs and transform to one renderer registered after producers in `src/main.ts`. Keep stable keys by source, ID and spawn generation. The renderer owns visuals only. A camera cut must never change AI, schedules or collisions.
- Reuse `buildCrowdParts` grouping and `src/props/instanceSet.ts:35-43,98-105` buffer handling. [Thin instances][thin] cull as a group. Pack only visible, live, non-promoted entries and active props into reusable matrix and color buffers together. Set counts, hide empty hosts, upload dirty buffers once. Cache far transforms between staggered updates. Force refresh on entry, camera cut or LOD change. Keep ride placement independent of body culling.
- Close-up detail is earned, not automatic: an ambient NPC is promoted only while in a cutscene or a direct interaction (up to **six** at once), never for being nearby. Reuse slots, prepare at most one new body per frame, keep the old representation until ready, then switch atomically with identical phase, scale, yaw, pose and props. Prewarm a requested pair before a scene. Never store per-person animation state on the scratch rig. The player's own face and fingers animate only in cutscenes, interactions, emotes and the preview.
- Keep existing dedicated owners for multiplayer avatars (including departing walkers), My NPC and the two special models. Use the merged body there, freeze distant features at neutral and skip off-camera facial work. This deliberate exception preserves gear, identity and attachment lifetimes. Stress-test joins and departures separately.
- At most 6 × 3,000 + 44 × 1,050 = **64,200 triangles** for 50 ordinary ambient actors during a six-person scene, or 305,700 for 280 all near. Both batched levels plus six promoted actors cost ≤54 body draws. Sixteen ordinary players add ≤32 draws and ≤48,000 triangles. These are targets. Check the whole world before claiming headroom.

### Motion, expressions and customization

Keep `AvatarState → avatarPose → Avatar.apply`. Extend with sparse joint and face channels outside the numeric `blendPose` loop. Clear unspecified channels on every sample. Layer base motion, gesture, gaze and expression, then resolve contact constraints. Keep scripted rotations and action priorities for swimming, knockdown, zip, roll, glider, climb, vehicles and drone. Do not change physics in `funMoves.ts` or replicate joint transforms.

- Block [contact, down, passing and up][gait] against existing phase. Keep walk double support, running flight and heel/toe roll. Convey load through knee softness, chest compression, shoulder counter-rotation and delayed hand swing. Preserve the level-hip test and stable camera. Use the current turn and acceleration inputs for starts, braking and short pivot steps. Solve stance after a weight change. Keep leg blending off while planted.
- Use [anticipation, easing and overlap][principles] with separate preparation, accent, hold and recovery keys. Ease into held poses, cross a fast accent without stopping every joint, then settle fingers after wrists. Blend only owned channels on cancel. Movement regains legs immediately. For clap and crawl, solve shoulder-to-wrist reach in the plane of the target and a preferred elbow direction using `rideFit.reach`. Rotate the wrist to align the palm. Occupied hands retain props for one-handed actions. Stow conflicting props for two-handed actions, then restore them.
- Build the face from curved eye whites, iris/pupil patches, lids, independent brows, lip contours, inner mouth and teeth. Derive anchors from existing face proportions. Keep the nose and skull solid. Couple lower lip and chin to jaw. Reuse typed arrays, update only changed positions and relevant normals. Test dark and light palettes, glasses and hats at three-quarter and side angles.
- Blend neutral, happy (raised corners and cheek squint), sad (raised inner brows and downturned corners), annoyed (lowered brows and compressed lips), surprised (wide eyes and open jaw), worried (pinched brows) and skeptical (one brow up) at 0 to 1 intensity. A seeded [blink][eyes] closes, holds briefly and reopens at irregular intervals, sometimes on a focus change. Aim eyes first, ease head and neck after, clamp and release. Reuse `glanceToward`, `gazePitch` and current gaze targets. Avoid synchronized crowd blinks.
- A [viseme][speech] is the visible mouth shape of a sound. Use four: closed, mid, wide and round. Dialogue is text only, so drive them from the text with seeded beats, punctuation pauses and a return to rest. Sound is Animal Crossing style babble: short synthesized peeps (WebAudio, no recordings or assets) on the same beats, pitched per speaker, at the speaker's position and behind the existing mute and volume settings. Multiplayer chat (`say` messages), accepted barks (report playback through the callback in `src/main.ts:576-577`) and scene `talk` cues all call the same `talk`. Clear on interruption, eviction, despawn or speaker change. No microphone, voice service or chat analysis.
- Add independent face outline (original, soft, angular), brow shape (original, straight, arched) and iris color swatches. Keep heritage hidden, preserve saved hair across body changes and retain reset, orbit, pan and zoom. Add a temporary smile/talk preview using the paused menu's update path. Save only appearance. Index zero preserves legacy appearance. Keep the new fields in their own list, outside `LOOK_FIELDS`, because a test requires every `LOOK_FIELDS` option to appear in the crowd and `randomLook` deals from it. Seed a separate variation pass from stable NPC IDs to avoid shifting every subsequent outfit or AI decision.

### Eight emotes, same wheel and durations

| Action and wire byte | Acting beats |
| --- | --- |
| Wave 1 | Eyes find the listener, shoulder lifts, open palm arcs twice at the wrist, fingers trail down. Reuse for passing NPC greetings. |
| Clap 2 | Draw elbows out, turn palms inward, meet at a shared chest-height target, rebound with uneven spacing, smile. |
| Cheer 3 | Compress, lift chest, punch both fists skyward on staggered beats, open-mouth grin, relax. |
| Dance 4 | Shift onto a support foot, tap the other out, reverse with a shoulder lag and wrist flick, finish on balance. |
| Point 74 | Look first, rotate chest, extend index with other fingers curled, hold a raised brow, retract. |
| Laugh 75 | Intake, eyes crease, chest folds in two uneven bursts, hand to belly, exhale and settle. |
| All fours 76 | Lower to knees, plant flat palms under shoulders, alternate diagonal supports in place, look up and recover. |
| 6-7 77 | Shrug, rotate palms up, alternate forearm lifts with delayed wrists and a skeptical head tilt, drop hands. |

Respect seated restrictions. Mask legs and pelvis for permitted seated gestures. Preserve G, digits, arrows, pointer, dead zone and Escape. Append only in future. Lock bytes 5–8 for mounted actions, 9–72 for squirrels and 73 for FSAE. Keep 20/33-byte poses, optional two-byte suffix, relay ID and legacy strip (`src/net/protocol.ts:9-25,73-82,113-123,150-155`). Keep v1, palette order, hoodie fallback and the 1,500-character JSON look limit (`src/net/protocol.ts:301-323`). Old readers ignore extra keys. Normalize at consumers. Derive remote faces from visible actions locally. Late arrivals cannot recover exact elapsed time.

### Small acting interface for later scenes

Accept typed, local cue data on an actor handle obtained from its owner. Example times are seconds from the start of a line or scene. The caller supplies a validated path, target and text.

```ts
[
  { at: 0, op: "move", path: approach, duration: 1.4 },
  { at: 1, op: "lookAt", target: listener, duration: 3 },
  { at: 1.3, op: "pose", clip: "wave", duration: 2 },
  { at: 1.4, op: "express", mood: "happy", weight: 0.7, duration: 2.6 },
  { at: 1.6, op: "talk", text: line, duration: 2 }
] satisfies ActorCue[]
```

Expose `actor.play(cues)` returning a cancellable handle and keep `sampleCues(cues, elapsed)` pure. Use a discriminated union. Pose accepts an existing clip or sparse joint rotations. Sample by elapsed time so pause, seek and skip are deterministic. The latest active cue owns its channel. Route movement through the actor owner and existing path sampling (`src/npc/myNpcMath.ts:40-54`) with speed feeding the gait. Never move a remote, bypass collisions or write a visual root against Walker. Refuse busy actors. Cancellation, loss of target, completion or disposal releases overrides and promotion, restores control and resumes from the last valid position. Text display stays with the caller. Write one adapter for any `Avatar` owner (player, My NPC, professors, Mr. C, Chancellor), add a way to place a stationary scene actor for future quest givers, and give crowd students an adapter once promotion exists. No quests, editor, camera director, subtitles, saved timelines or new packets.

## Delivery order and gates

One shippable commit at a time after approval. Check board ownership first. Run `npm test` and `npm run build` and pass each visual check before advancing. Below, player and system filenames are under `src/player` and `src/systems`. Test names refer to `tests/unit/*.test.ts`. Update `CREDITS.md` with source and license as each original model, animation or face asset lands.

The order puts what you asked for (faces, talking, emotes, cutscenes) ahead of the crowd renderer work.

1. **Baseline fixtures.** Extend `avatar`, `body-shapes`, `emotes` and `net-protocol` tests. Add `tests/e2e/characters.ts` using `openGame.ts` and fixed-time samples.
   - Verify the table and legacy bytes. Record the clap gap as a baseline diagnostic.
   - Capture front/profile gait strips, contact frames, a close pair and a seeded crowd. Record laptop baseline.

2. **One body draw.** In `avatar.ts`, new `avatarSkin.ts` and `shadowRules.ts`, bind current shapes rigidly first. Reuse the binder in `mrC.ts` and `chancellor.ts` for existing painted parts and disguises. Keep bare rigs meshless.
   - Replace the 13-mesh assertion with draw, triangle, bind-pose and disposal checks. Run `shadow-rules`, `disguise`, `mr-c`, `chancellor`.
   - Compare silhouettes, shadows, first person, glider and ride sockets before and after.

3. **Articulation and shape pass.** Extend `avatar.ts`, `avatarSkin.ts`, `bodyShapes.ts`, `avatarAnim.ts`, `src/core/config.ts`. Add the hierarchy, hand presets, soft joint rings and refined shape budget.
   - Verify joint limits, normalized weights, finite geometry, worst outfits and socket transforms in `avatar`, `body-shapes`, `ride-fit`, `remote-drone`, `remote-web-pose`.
   - Inspect deep bends, gripping, pointing, sitting, web and drone poses at both height extremes.
   - Built: default 1,966 triangles, random outfits up to 2,698, Mr. C 2,956, Chancellor 3,186, 33 bones. No blend at the shoulder (a raised arm would pinch). The jaw and neck reshape moves to step 4 with the face, where the Chancellor's 14 spare triangles need settling.

4. **Face and speech.** Add pure `facePose.ts` and feature geometry in `avatar.ts` / `bodyShapes.ts`. Wire `walker.ts`, `remotePlayer.ts`, `myNpc.ts`, `professors.ts`, the chat path, `src/npc/barks.ts` and `src/main.ts`. Build the face mesh as updatable (`geoMesh` does not). Preserve existing special face geometry via keyed feature ranges where applicable.
   - Test blink seeds, gaze limits, cue boundaries, mouth closure, rejected barks and slot reuse.
   - Inspect a silent emotion sheet and alternating speakers at conversational distance.
   - Built differently from the text above: face features are joints of the skinned body (`avatarFace.ts`), so there is no updatable face mesh and no second draw call. Crowd barks peep but their faces wait for promotion (step 9). The gaze channels exist; nothing aims them yet, so eye and head targeting moves to the scene cues step.

5. **Gesture pass.** Key the eight actions in config, sample in `avatarAnim.ts`, handle release in `walker.ts` and `remotePlayer.ts`, share wave timing with `crowd.ts`.
   - Extend `emotes` and `net-protocol`. Require opposing palm surfaces within 1 cm on clap, planted crawl supports, seated masks, exact bytes and smooth interruption.
   - Capture all eight through the wheel and mocked relay, including cup conflicts.
   - Built: gestures in `emotePose.ts`. Two-handed emotes take the cup arm with them (the cup stays in the hand, it is not stowed). No listener to look at yet, so wave and point lead with a fixed head turn. Captured on the stage, not through the wheel or a mocked relay.

6. **Weight and timing.** Tune `avatarAnim.ts`, `walker.ts`, `remotePlayer.ts` and config.
   - Extend `gait` and `walker-movement` at 30/60/120 Hz. Retain <1.5 cm × scale stance drift, <1.2 cm sink and <8 mm hip range in the existing tests.
   - Watch side and rear loops, stops, turns, stairs and jump landings. Compare simulated remote movement.
   - Owner sign-off on before and after strips. Tests cannot judge better weight.
   - Built: chest fold and late shoulders and forearms on each step, toes down at push off, upper body carried through starts, stops and turns, remote players given the same inputs plus landing squash. No extra knee bend (the hips stay level) and no pivot steps (the walker only turns while moving). Awaiting the owner's sign-off in game. Separately, limbs no longer go dark when raised.

7. **Customization.** Update `character.ts`, `bodyShapes.ts`, `src/ui/menus.ts`, `walker.ts` and `src/main.ts`.
   - Exercise `character`, `save`, `net-protocol`, `professors` and `my-npc-math`. Load legacy and invalid looks, edit, reset, reload and rejoin a mocked room.
   - Compare preview, local, remote and owner-only NPC. Verify preview animation never changes game time or broadcasts an action.
   - Built: face shape, eyebrows and eye color on the character screen with smile and talk buttons; changing body keeps your hair; professors and seated students get their own mix from their stable ID. Eye color tints the whole eye (player faces have no separate iris). The crowd keeps the original face until step 9. My NPC wears the owner's look.

8. **Scene cues.** Add `actorCue.ts`, one adapter for `Avatar` owners, a stationary scene actor, and the two-shot fixture in `tests/e2e/characters.ts`.
   - Test overlap, seek, blocked movement, skip, despawn, recycled IDs and restored control.
   - Play and interrupt the exchange above. Repeat the laptop and download gates. Document accepted PRD changes and measured results.
   - Built: `actorCue.ts` plays move, lookAt, pose, express and talk cues on any full avatar, with actor handles for the player, My NPC, professors, Mr. C and the Chancellor, and `sceneActor.ts` for a placed quest giver (the only one that walks). NPCs wait in place while performing; the player takes control back by moving. Nothing in the game calls it yet. Not done: the 50-student background check, and the laptop and download gates.

9. **Compact the crowd and add distance levels.** Extract the buffer writer from `crowd.ts` to `peopleRenderer.ts`, wired through `src/main.ts`, keep current geometry first, then add the levels, promotion, crowd faces and the crowd cue adapter (`bodyShapes.ts`, `crowd.ts`, config).
   - Update stats and `body-shapes` tests for zero, one, 50 and 280 live slots, recycling, color alignment and hidden props.
   - Verify inactive slots submit zero and a camera whip shows no ghosts, missing riders or origin mesh.
   - Test host caps, per-level triangles, stable selection, phase continuity and abrupt camera moves.
   - Walk across both thresholds in rain with 50+ actors. Check hats, skin, bags, phones and shadow transitions. Repeat the laptop check.
   - Built: `peopleRenderer.ts` packs only live people; `bodyLod.ts` has the two levels (measured in `body-shapes.test.ts`: at most 1,050 and 350 triangles, about 24 hosts across both); up to six students wear a full body for a scene cue (`Crowd.actor`) or while reacting to the player with a spoken line. The renderer stays inside `Crowd`, not wired through `main.ts`. Faces and features on the near level are blocks. Running game at noon: 74 students, 35.6k triangles, 21 draws. Not done: the rain walk across the threshold and the laptop check.

10. **Share NPC batches (only if step 9 draw counts call for it).** Switch `roomPeople.ts` and `professors.ts` to the renderer via `src/main.ts`. Preserve ownership, staggered uploads, seat occupancy, tags and indoor filtering.
   - Extend `room-people`, `professor-spawn` and `professors`.
   - Visit a full room and leave twice. Verify no duplicate seats, floating tags or growth in meshes and textures.

### Verification and risks

- Use `tests/e2e/browser.ts` with a single hardware Chromium, Vulkan on Linux, verify AMD Radeon Graphics (RADV REMBRANDT), bounded waits and closure in `finally`. Software fallback only by configuration. Inspect frame strips and real-time playback. Avoid the screenshot harness's `--clean`, which hides people.
- **User's laptop required.** Repeat a warm 60-second Alumni Lawn class change, crowded room and close conversation at the same resolution, tier and camera path before and after. Verify ≥50 animated outdoors. Report average, 1% low, lowest sustained fps, peak calls, triangles, texture estimate and hitches. Use F3 and frame samples (`src/ui/debugOverlay.ts:158-167`, `debugDetail.ts:45-80`). I found no wired PRD `?perf=1` route. Headless fps cannot pass this gate.
- Target 60 fps, floor 30. Require whole-scene <500 calls, <2M triangles, <512 MB textures and cold initial transfer <40 MB through Play. Check shadows and name tags plus a full mocked lobby. Inspect a cold network trace and count bone textures too. If over, identify the costly pass first, trim distant geometry or promotion count, and retest without cutting the 50-person requirement.
- Highest risks are skin seams, hand/prop clipping, LOD identity pops, leaked skeletons and phase drift. Keep the old drawing path until bind parity passes, then remove it. Stress repeated customization and spawn/despawn. Never use an NPC's schedule or private account data for performance cues. Preserve existing special cases from `docs/decisions.md` without expanding the roster.

## Owner decisions (2026-12-22)

1. Close-up detail shows only in cutscenes and direct interactions with an NPC or player.
2. Quest dialogue is text only, with Animal Crossing style peeps. No recorded voices.
3. Friends see each other's facial acting only when nearby (a `CONFIG` distance, 8 m to start).
4. Body build stays hidden.
5. Camera moves and subtitles wait until the first quest.

## References opened

- Babylon.js [thin instances][thin], [baked animation textures][vat], [morph targets][morph] and [vertex updates][vertices]. Also checked the installed 9.38.1 baker and shader for matrix layout and frame sampling.
- Khronos [skins][skin] and [animation channels][keys], plus Epic [skeletal LOD and bone reduction][lod].
- Adobe [animation principles][principles] and Animation Mentor [walk blocking][gait] (a sneak-walk tutorial, weak for an ordinary walk) and [blink and gaze staging][eyes]. The validator got HTTP 403 on both Animation Mentor pages, so they are unverified by the second reader.
- Microsoft [visemes and timing][speech] and [Rhubarb mouth poses](https://github.com/DanielSWolf/rhubarb-lip-sync#mouth-shapes). Rhubarb is [MIT licensed](https://raw.githubusercontent.com/DanielSWolf/rhubarb-lip-sync/master/LICENSE.md). Reference only. No tool, illustration, third-party mesh, recording or clip is needed or imported.

[thin]: https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances
[vat]: https://doc.babylonjs.com/features/featuresDeepDive/animation/baked_texture_animations
[morph]: https://doc.babylonjs.com/features/featuresDeepDive/mesh/morphTargets
[vertices]: https://doc.babylonjs.com/features/featuresDeepDive/mesh/creation/custom/updatingVertices
[skin]: https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_020_Skins.html
[keys]: https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_007_Animations.html
[lod]: https://dev.epicgames.com/documentation/en-us/unreal-engine/skeletal-mesh-lods-in-unreal-engine
[principles]: https://www.adobe.com/creativecloud/animation/discover/principles-of-animation.html
[gait]: https://www.animationmentor.com/blog/tutorial-animating-sneak-walk-cycle-with-personality/
[eyes]: https://www.animationmentor.com/blog/tutorial-animate-blinks-eye-movement/
[speech]: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme
