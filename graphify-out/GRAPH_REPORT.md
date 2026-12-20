# Graph Report - VanderbiltSimulator  (2026-12-20)

## Corpus Check
- Large corpus: 1086 files · ~1,111,386 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 7601 nodes · 19070 edges · 238 communities (222 shown, 16 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 617 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Input and Toys
- Belfry Building Parts
- Student Wellbeing Fit
- Chancellor NPC
- Spawn and Resume
- Helicopter Net Riders
- Alumni Interior Plan
- Interior Furniture Seats
- Commons Center Fit
- Alumni Bronze
- West End Heli Pads
- Building Specs Alumni
- Avatar and Drones
- Boulders and Sculpture
- Professor Roster
- Fitted Steps
- EBI Interior
- Config and Supabase
- NPC Attention
- Medical Drive Fit
- Campus Sites
- Medical Center North
- Village Pool and Interp
- Suggestions and Events
- Saves and Run
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 91
- Community 92
- Community 93
- Community 94
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105
- Community 106
- Community 107
- Community 108
- Community 109
- Community 110
- Community 111
- Community 112
- Community 113
- Community 114
- Community 115
- Community 116
- Community 117
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122
- Community 123
- Community 124
- Community 125
- Community 126
- Community 127
- Community 128
- Community 129
- Community 130
- Community 131
- Community 132
- Community 133
- Community 134
- Community 135
- Community 136
- Community 137
- Community 138
- Community 139
- Community 140
- Community 141
- Community 142
- Community 143
- Community 144
- Community 145
- Community 146
- Community 147
- Community 148
- Community 149
- Community 150
- Community 151
- Community 152
- Community 153
- Community 154
- Community 155
- Community 156
- Community 157
- Community 158
- Community 159
- Community 160
- Community 161
- Community 162
- Community 163
- Community 164
- Community 165
- Community 166
- Community 167
- Community 168
- Community 169
- Community 170
- Community 171
- Community 172
- Community 173
- Community 174
- Community 175
- Community 176
- Community 177
- Community 178
- Community 179
- Community 180
- Community 181
- Community 182
- Community 183
- Community 184
- Community 185
- Community 186
- Community 187
- Community 188
- Community 189
- Community 190
- Community 191
- Community 192
- Community 193
- Community 194
- Community 195
- Community 196
- Community 197
- Community 198
- Community 199
- Community 200
- Community 201
- Community 202
- Community 203
- Community 204
- Community 205
- Community 206
- Community 207
- Community 208
- Community 209
- Community 210
- Community 211
- Community 212
- Community 213
- Community 214
- Community 215
- Community 216
- Community 217
- Community 218
- Community 219
- Community 220
- Community 221
- Community 222
- Community 223
- Community 224
- Community 225
- Community 226
- Community 227
- Community 228
- Community 229
- Community 230
- Community 231
- Community 232
- Community 233
- Community 234
- Community 235
- Community 237

## God Nodes (most connected - your core abstractions)
1. `CONFIG` - 203 edges
2. `gridPoint()` - 190 edges
3. `Walker` - 169 edges
4. `Massing` - 124 edges
5. `System` - 111 edges
6. `Slab` - 96 edges
7. `Crowd` - 95 edges
8. `el()` - 90 edges
9. `addMassing()` - 88 edges
10. `Volume` - 85 edges

## Surprising Connections (you probably didn't know these)
- `place()` --calls--> `gridPoint()`  [EXTRACTED]
  src/world/betaGates.ts → shared/grid.ts
- `at()` --calls--> `gridPoint()`  [EXTRACTED]
  src/world/buildingVault.ts → shared/grid.ts
- `at()` --calls--> `gridPoint()`  [EXTRACTED]
  src/world/paths.ts → shared/grid.ts
- `kissam()` --calls--> `gridPoint()`  [EXTRACTED]
  src/world/paths.ts → shared/grid.ts
- `world()` --calls--> `gridPoint()`  [EXTRACTED]
  src/world/planInterior.ts → shared/grid.ts

## Import Cycles
- None detected.

## Communities (238 total, 16 thin omitted)

### Community 0 - "Input and Toys"
Cohesion: 0.02
Nodes (76): FunToy, lerpAngle(), capSpeed(), diveVy(), glideVelocity(), releaseVelocity(), ropeConstrain(), swingPivot() (+68 more)

### Community 1 - "Belfry Building Parts"
Cohesion: 0.04
Nodes (110): RothschildWindowProfile, addBelfryCollar(), addBelfryCrown(), addBelfryShaft(), addPiercedTier(), insetRing(), Tier, addCourtFinish() (+102 more)

### Community 2 - "Student Wellbeing Fit"
Cohesion: 0.02
Nodes (108): arched, braces, joinery, posts, sash, shell, STUDENT_WELLBEING, AEPI (+100 more)

### Community 3 - "Chancellor NPC"
Cohesion: 0.04
Nodes (52): ClassSlot, barkAlpha(), CHANCELLOR_HINT_BODY, CHANCELLOR_HINT_TITLE, CHANCELLOR_LINES, pickChancellorLine(), pickChancellorSpawnNode(), rollChancellorSpawn() (+44 more)

### Community 4 - "Spawn and Resume"
Cohesion: 0.03
Nodes (73): PLAYER_SPAWN, chooseSpot(), movedEnough(), usableSpot(), account, allBuildings, backdrop, buildingAccess (+65 more)

### Community 5 - "Helicopter Net Riders"
Cohesion: 0.03
Nodes (82): heliIndex(), leftBehindDone(), npcName(), Shown, standingPose(), fetchStatus(), isFull(), npcScale() (+74 more)

### Community 6 - "Alumni Interior Plan"
Cohesion: 0.07
Nodes (76): AlumniInteriorPlan, AlumniZone, AlumniZoneId, gridSeat(), AlumniLevel, boundsOf(), buildElevators(), buildStairs() (+68 more)

### Community 7 - "Interior Furniture Seats"
Cohesion: 0.05
Nodes (72): ALUMNI_FLOORS, ButtrickDoor, InteriorPlan, FurnitureSeat, Position, INTERIORS, InteriorSource, Lobby (+64 more)

### Community 8 - "Commons Center Fit"
Cohesion: 0.03
Nodes (64): FeatureWindow, Slab, COMMONS_CENTER, DINING_FACE, diningWindows, LANTERN, lanternGlazing, WEST_DOOR (+56 more)

### Community 9 - "Alumni Bronze"
Cohesion: 0.05
Nodes (74): loadAlumniBronze(), Ring, HeightAt, EntranceApproach, entranceApproach(), EntranceWall, entranceWallContains(), fittedEntrance() (+66 more)

### Community 10 - "West End Heli Pads"
Cohesion: 0.04
Nodes (71): blankColumn(), WEST_END_TOWER, roofHeliPad(), RoofPad, zepposHeliPad(), architecturalGlass(), buildingBase(), footprintNear() (+63 more)

### Community 11 - "Building Specs Alumni"
Cohesion: 0.03
Nodes (74): ALUMNI, ALUMNI_BAY_FRONT, ALUMNI_SPINE_U, ALUMNI_SPINE_W, ALUMNI_WING_U, alumniBay(), alumniBrickPlaza, alumniCoping() (+66 more)

### Community 12 - "Avatar and Drones"
Cohesion: 0.04
Nodes (63): Disguise, NetDrone, arm(), leg(), node(), P(), part(), RB() (+55 more)

### Community 13 - "Boulders and Sculpture"
Cohesion: 0.05
Nodes (68): Sculpture, slopedBar(), addBoulder(), BoulderKind, BoulderSpec, icosphere(), KIND_COLOR(), norm() (+60 more)

### Community 14 - "Professor Roster"
Cohesion: 0.05
Nodes (46): PROFESSOR_LOOKS, ProfessorLookOverride, PROFESSOR_ROSTER, ProfessorEntry, chooseLocalNodes(), FACULTY_BAGS, FACULTY_BOTTOM_COLORS, FACULTY_COLORS (+38 more)

### Community 15 - "Fitted Steps"
Cohesion: 0.04
Nodes (62): FittedBeam, Pavement, bar(), Deck, Flight, flight(), handrail(), masonry (+54 more)

### Community 16 - "EBI Interior"
Cohesion: 0.05
Nodes (67): WaveRoof, EBI_INTERIOR_PLAN, EbiInteriorPlan, InteriorAngledWindowSpec, InteriorClosedDoorSpec, InteriorFloorRectSpec, InteriorLightSpec, InteriorPortalSpec (+59 more)

### Community 17 - "Config and Supabase"
Cohesion: 0.07
Nodes (30): SUPABASE, CONFIG, effectiveCap(), paceFrame(), smoothDt(), Game, System, ARROWS (+22 more)

### Community 18 - "NPC Attention"
Cohesion: 0.04
Nodes (62): AttentionCfg, glanceToward(), KindRule, Listener, Planned, planReactions(), Reaction, span() (+54 more)

### Community 19 - "Medical Drive Fit"
Cohesion: 0.06
Nodes (61): arcVolume(), CHILDRENS_FRONT, CLINIC, clinicLinks, EAST_GARAGE, EAST_NORTH, EAST_SOUTH, eastArc() (+53 more)

### Community 20 - "Campus Sites"
Cohesion: 0.05
Nodes (58): Override, bishop, CAMPUS_SITES, curb, kennedy, school, stage, werthan (+50 more)

### Community 21 - "Medical Center North"
Cohesion: 0.06
Nodes (57): CantedWindow, MEDICAL_CENTER_NORTH, MEDICAL_CENTER_NORTH_CANOPIES, PARTS, bay(), CHAPMAN_QUAD, PORCH_W, stone (+49 more)

### Community 22 - "Village Pool and Interp"
Cohesion: 0.06
Nodes (32): immersion(), waterY, blendDrone(), lerpYaw(), push(), sample(), Snap, NetPose (+24 more)

### Community 23 - "Suggestions and Events"
Cohesion: 0.05
Nodes (44): Suggestion, suggestionInput(), SuggestionLimits, GameEvents, Handler, LOAD_TASKS, LoadTaskId, LoadTaskState (+36 more)

### Community 24 - "Saves and Run"
Cohesion: 0.07
Nodes (32): writeSave(), resume, compass(), DIRS, formatTime(), nearestIndex(), Pt, routeOrder() (+24 more)

### Community 25 - "Community 25"
Cohesion: 0.06
Nodes (51): grassCell(), GrassCfg, inGreekRow(), buildSegIndex(), capList(), clearance(), distToSegment(), makeGroundTest() (+43 more)

### Community 26 - "Community 26"
Cohesion: 0.08
Nodes (14): keyLabel(), funSettings(), GuideView, backTarget(), escapeTarget(), isSubScreen(), Screen, Menus (+6 more)

### Community 27 - "Community 27"
Cohesion: 0.04
Nodes (44): Arcade, FittedDoor, Volume, ADMINISTRATION, CAMPUS_FITS_SOUTH, COHEN, DEAN, HOBBS_DOOR (+36 more)

### Community 28 - "Community 28"
Cohesion: 0.06
Nodes (53): inTreeClearing(), plantedBenches(), plantedTrees(), AUTUMN, barkClumpScale(), benchLevels(), box(), billboardCrown() (+45 more)

### Community 29 - "Community 29"
Cohesion: 0.04
Nodes (54): architecture(), ash, basement, bow(), brick, carpet, centrePerimeter, cream (+46 more)

### Community 30 - "Community 30"
Cohesion: 0.06
Nodes (16): EventBus, Input, Furniture, Screenshot, Pt, Waypoints, WaypointBeacon, TouchControls (+8 more)

### Community 31 - "Community 31"
Cohesion: 0.07
Nodes (37): inPlayZone(), PLAY_ZONE, BirdParams, BirdPose, birdPose(), birdsAbroad(), Leaf, LeafParams (+29 more)

### Community 32 - "Community 32"
Cohesion: 0.07
Nodes (3): mayReceiveToken(), Net, anchor()

### Community 33 - "Community 33"
Cohesion: 0.05
Nodes (40): Massing, CAMPUS_FITS_ATHLETICS, CAMPUS_FITS_MEDICAL, arenaSeams, featureWindows, MEMORIAL_MASSING, NE_DRUM_OUTLINE, NE_SLOTS (+32 more)

### Community 34 - "Community 34"
Cohesion: 0.04
Nodes (44): Stair, BAY_LIGHTS, BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE, doors, featureWindows, GRID_COLS, GRID_FRAME, groundPaint (+36 more)

### Community 35 - "Community 35"
Cohesion: 0.07
Nodes (33): inKissamFront(), newSquirrel(), Squirrel, pickSquirrelSpots(), SquirrelSpot, TreeLite, greekWalkTest(), LampPoint (+25 more)

### Community 36 - "Community 36"
Cohesion: 0.07
Nodes (34): Kind, Ride, arcPath(), at(), dialDeg(), dialSvg(), f(), Speedometer (+26 more)

### Community 37 - "Community 37"
Cohesion: 0.04
Nodes (35): FittedSign, ESKIND, eskindDoor, readingRoom, BROWN, CORE, Corner, DARK (+27 more)

### Community 38 - "Community 38"
Cohesion: 0.04
Nodes (31): A, front(), G, GREENERY, GREENERY_GABLES, HILLSBORO_ROW, P, PANGAEA (+23 more)

### Community 39 - "Community 39"
Cohesion: 0.04
Nodes (37): ATO, GREEK_WEST, beams, box(), doors, fences, KKG, sash() (+29 more)

### Community 40 - "Community 40"
Cohesion: 0.07
Nodes (31): Circle, Colliders, key(), findJunctions(), Junction, Light, lightFor(), lineAngle() (+23 more)

### Community 41 - "Community 41"
Cohesion: 0.04
Nodes (43): PathRamp, AREA_LINE, AREAWAY, AREAWAY_HOLE, BASE_RUNS, BAY, bays, brickWall (+35 more)

### Community 42 - "Community 42"
Cohesion: 0.04
Nodes (26): CAMPUS_FITS_ACADEMIC, ESB_DRUM, ESB_NORTH, ESB_WONDRY, LAW_BRICK, LAW_GLASS_ROOF, LAW_PLAIN, LAW_SCHOOL (+18 more)

### Community 43 - "Community 43"
Cohesion: 0.09
Nodes (35): chunkName(), bake(), fitLine(), GradeOptions, GradePath, gradeToPaths(), keyOf(), target() (+27 more)

### Community 44 - "Community 44"
Cohesion: 0.08
Nodes (33): linesOf(), pdfText(), TextItem, buildPlanner(), dayOf(), flush(), homeRow(), list() (+25 more)

### Community 45 - "Community 45"
Cohesion: 0.04
Nodes (43): ARM_SILLS, BLAIR, blairDoors, blairPavements, blairSlabs, blairVolumes, DRUM_CURVE, DRUM_FRONT (+35 more)

### Community 46 - "Community 46"
Cohesion: 0.05
Nodes (36): Boulder, Tuft, additionDetails, corbelArches, CORNER_C, darkWindow(), at(), span() (+28 more)

### Community 47 - "Community 47"
Cohesion: 0.10
Nodes (25): isTabAudioActive(), tabAudioAllowed(), watchTabAudio(), sync(), AmbientAudio, start(), LAYERS, isAmbientDay() (+17 more)

### Community 48 - "Community 48"
Cohesion: 0.10
Nodes (40): Ankle, ankleAt(), avatarPose(), at(), basePose(), clamp01(), emotePose(), envelope() (+32 more)

### Community 49 - "Community 49"
Cohesion: 0.06
Nodes (40): cache, cross(), CUP, DARK_SOLE, EYE, FRAME, GEO, HAIR_DEG (+32 more)

### Community 50 - "Community 50"
Cohesion: 0.07
Nodes (31): offRoad(), ChunkLayer, brickWalkTexture(), grassTexture(), make(), rng(), speckleTexture(), wrapped() (+23 more)

### Community 51 - "Community 51"
Cohesion: 0.09
Nodes (37): PackedMesh, baySeed(), BayStyle, bayStyles(), C3, css(), draw(), drawBranscombScreen() (+29 more)

### Community 52 - "Community 52"
Cohesion: 0.08
Nodes (19): CampusTime, campusTime(), DAYS, formats, MapPoser, MapPoseSource, TimeOfDay, wrap24() (+11 more)

### Community 53 - "Community 53"
Cohesion: 0.08
Nodes (35): Fence, RoofTone, B_2304G_VANDERBILT_PLACE, deck, wells, B_2304I_VANDERBILT_PLACE, CUMBERLAND_HOUSE, middle (+27 more)

### Community 54 - "Community 54"
Cohesion: 0.05
Nodes (35): BAY_ARCH, BAY_FRONT_FACE, CALHOUN, chairs, COLUMN, CW_N, CW_S, details (+27 more)

### Community 55 - "Community 55"
Cohesion: 0.05
Nodes (41): booth, clearOf(), decks(), roofPlate(), east, eastGrade, endOpenings, entryLane (+33 more)

### Community 56 - "Community 56"
Cohesion: 0.07
Nodes (37): Bedroom, BEDROOM_SIZE, BEDROOMS, CENTER, CHASE, EXIT_OPENING, FLOOR1, FLOOR2 (+29 more)

### Community 57 - "Community 57"
Cohesion: 0.10
Nodes (3): Crowd, open(), open()

### Community 58 - "Community 58"
Cohesion: 0.08
Nodes (37): GroundArea, Item, Pt, Col, Crossing, CrossOpts, cumulative(), dashSegments() (+29 more)

### Community 59 - "Community 59"
Cohesion: 0.10
Nodes (6): board(), HeliPose, nearHeli(), recenterYaw(), DroneState, Helicopter

### Community 60 - "Community 60"
Cohesion: 0.13
Nodes (27): buildBody(), buildFsaeMeshes(), buildWheel(), add(), center(), cross(), dot(), Geo (+19 more)

### Community 61 - "Community 61"
Cohesion: 0.05
Nodes (34): ArchHood, MansardDormer, CAMPUS_FITS_WEST, EBI_EAST_STAIR_LINK, EBI_NORTH_LINK, EBI_TERRACE_STAIR, ebiPerimeter, bays (+26 more)

### Community 62 - "Community 62"
Cohesion: 0.09
Nodes (5): stopLine(), CarSpot, Pt, TrafficSim, Traffic

### Community 63 - "Community 63"
Cohesion: 0.13
Nodes (21): WheelTrailHost, WheelTrails, SnowTracks, WheelSplash, clamp01(), MAX_WHEELS, snowDepth(), snowStrength() (+13 more)

### Community 64 - "Community 64"
Cohesion: 0.06
Nodes (36): checkInterior(), index(), link(), CheckOptions, Grid, Color, Facing, FACINGS (+28 more)

### Community 65 - "Community 65"
Cohesion: 0.06
Nodes (33): balcony(), BAY_A, BAY_B, eastFace, eastGrade, eastN, eastS, eastStub (+25 more)

### Community 66 - "Community 66"
Cohesion: 0.07
Nodes (29): detailOf(), roofFace(), addDome(), addDomeOnDrum(), addGuardianSpirit(), CENTER, FORM, normal() (+21 more)

### Community 67 - "Community 67"
Cohesion: 0.05
Nodes (28): Ramp, doors, featureWindows, fences, NE_A, NE_B, NE_LEN, north (+20 more)

### Community 68 - "Community 68"
Cohesion: 0.06
Nodes (33): BAY_W, BENSON, box(), CROSS_U, CROSS_W, doors, dormers, east (+25 more)

### Community 69 - "Community 69"
Cohesion: 0.11
Nodes (22): Mix, mixLevel(), Bank, BANK_BUS, Bus, BUSES, FILES, Motion (+14 more)

### Community 70 - "Community 70"
Cohesion: 0.07
Nodes (24): BASE, cone(), dim(), Ell, ell(), EYE, Geo, GRAY (+16 more)

### Community 71 - "Community 71"
Cohesion: 0.06
Nodes (30): Portico, baseWindows(), CAMPUS_FITS_COMMONS, centerSash(), crawford, crawfordApproach, east, eastApproach (+22 more)

### Community 72 - "Community 72"
Cohesion: 0.09
Nodes (35): atticDormer(), bands, bounds(), CARMICHAEL, CARMICHAEL_PROMENADE_END, CARMICHAEL_PROMENADE_SIDEWALK, CARMICHAEL_SHRUBS, clipped() (+27 more)

### Community 73 - "Community 73"
Cohesion: 0.07
Nodes (29): airHandler(), beachCourt(), beam(), beams, box(), coping(), deck(), doors (+21 more)

### Community 74 - "Community 74"
Cohesion: 0.14
Nodes (32): alongZ(), box(), ellipsoid(), frames(), hex(), join(), loft(), mirrorX() (+24 more)

### Community 75 - "Community 75"
Cohesion: 0.11
Nodes (32): benchSeats(), buildDining(), buildLounges(), buildShell(), buildStair(), cafeTable(), casing(), chair() (+24 more)

### Community 76 - "Community 76"
Cohesion: 0.10
Nodes (34): VaultSection, bands, bed(), bounds(), coping(), courtPath(), courtSills, courtWalks (+26 more)

### Community 77 - "Community 77"
Cohesion: 0.10
Nodes (23): CameraFollow, copy(), ease(), followAxis(), nearPlane(), shoulderAt(), V3, dollyScale() (+15 more)

### Community 78 - "Community 78"
Cohesion: 0.09
Nodes (33): blade, brickTower, CENTRAL_PARKING_GARAGE, cornerCut(), deck(), eastLanding(), eastNGrade, eastSGrade (+25 more)

### Community 79 - "Community 79"
Cohesion: 0.07
Nodes (25): bands(), base(), BASE_FACE, BAY, BAY_E, BAY_W, brickTrim(), DECK_SLOTS (+17 more)

### Community 80 - "Community 80"
Cohesion: 0.14
Nodes (30): DroneKeys, FlightSpec, Phase, Poof, Left, Staged, advanceRun(), clamp01() (+22 more)

### Community 81 - "Community 81"
Cohesion: 0.09
Nodes (29): bodyQuads(), top(), buildFsaeDecals(), NAME, NICK, paintAtlas(), podPatch(), Quads (+21 more)

### Community 82 - "Community 82"
Cohesion: 0.07
Nodes (29): at(), CAMPUS_FITS_CORE, courtArc(), OWEN, OWEN_BEDS, OWEN_BRICK_A, OWEN_BULB, OWEN_COURT (+21 more)

### Community 83 - "Community 83"
Cohesion: 0.11
Nodes (17): toLatLon(), DebugDetail, head(), line(), DebugStats, estimateTextureBytes(), formatDebug(), groupKey() (+9 more)

### Community 84 - "Community 84"
Cohesion: 0.11
Nodes (8): approachShake(), debrisHeight(), scatter(), MeteorSandbox, launch(), MeteorWizard, DestructibleBuildings, RisingBuildings

### Community 85 - "Community 85"
Cohesion: 0.07
Nodes (22): AlumniFloorPlan, AlumniFloorRect, AlumniUpperId, basement, Bay, floor(), fourth, Frame (+14 more)

### Community 86 - "Community 86"
Cohesion: 0.07
Nodes (29): Spire, box(), CH_FORE, CH_SOUTH, CH_W, DIVINITY, doors, EAST (+21 more)

### Community 87 - "Community 87"
Cohesion: 0.11
Nodes (15): chunkOf(), SafeGround, centroid(), Footprinted, groupByChunk(), add(), ChunkManager, cheb() (+7 more)

### Community 88 - "Community 88"
Cohesion: 0.08
Nodes (31): addOrielBay(), addSegmentedBand(), addSideDoorTrim(), addSteppedButtress(), addTall3x3Window(), BAY_CENTERS, doors, EAST_FACE (+23 more)

### Community 89 - "Community 89"
Cohesion: 0.06
Nodes (31): ACCESSORIES, BAG, BAG_COLORS, BAGS, BOTTOM, BOTTOM_COLORS, BOTTOMS, BUILDS (+23 more)

### Community 90 - "Community 90"
Cohesion: 0.07
Nodes (28): CurtainGable, RoofStrip, BANDS, BAY_A, bayDoor(), bayLines, bayRing(), bayVolume() (+20 more)

### Community 91 - "Community 91"
Cohesion: 0.08
Nodes (28): arc, blockOutline, bridge(), curvedOutline, [east], eastGround, entranceLane, exitLane (+20 more)

### Community 93 - "Community 93"
Cohesion: 0.10
Nodes (23): ALUMNI_INTERIOR_PLAN, AlumniAngledWindow, AlumniCeiling, AlumniClosedDoor, AlumniDoor, AlumniFloor, AlumniPortal, AlumniRect (+15 more)

### Community 94 - "Community 94"
Cohesion: 0.08
Nodes (19): PavementTone, eastRail, KISSAM_BIKE_RACKS, KISSAM_FRONT_BENCHES, KISSAM_FRONT_LAMPS, KISSAM_FRONT_PAVING, KISSAM_FRONT_RAILS, KISSAM_FRONT_STAIR (+11 more)

### Community 95 - "Community 95"
Cohesion: 0.08
Nodes (28): brickTower(), deck(), interior(), knee(), nCore, nNorth, roof, runs (+20 more)

### Community 96 - "Community 96"
Cohesion: 0.09
Nodes (27): band(), bay(), piece(), beams, booth(), box(), doors, face() (+19 more)

### Community 97 - "Community 97"
Cohesion: 0.08
Nodes (28): knee(), aisle, deck(), eastMouth, interior(), core(), knee(), main (+20 more)

### Community 98 - "Community 98"
Cohesion: 0.13
Nodes (5): BuildingAccess, buildMesh(), DoorTransition, ease(), walkingDoor()

### Community 99 - "Community 99"
Cohesion: 0.15
Nodes (20): Route, RouteView, buildRouteGraph(), addEdge(), addNode(), node(), cellKey(), cellOf() (+12 more)

### Community 100 - "Community 100"
Cohesion: 0.10
Nodes (16): BLOB, blobDepth(), blobRadius(), boundsOfChunks(), footprintDistance(), inRRect(), minimapOffset(), Named (+8 more)

### Community 101 - "Community 101"
Cohesion: 0.13
Nodes (25): chunkRuns(), worldToView(), buildWorldMap(), aim(), at(), diamond(), doAction(), draw() (+17 more)

### Community 102 - "Community 102"
Cohesion: 0.08
Nodes (25): axisPoint(), axisZ(), bend, BRIDGE_CLEAR_WIDTH, BRIDGE_STRUCTURE_DEPTH, BridgePoint, crossEast, crossWest (+17 more)

### Community 103 - "Community 103"
Cohesion: 0.09
Nodes (27): addConcreteGrid(), addCopingRail(), allBrickVolume(), bayVolumes(), box(), brickWingVolumes(), CENTRAL_LIBRARY, doors (+19 more)

### Community 104 - "Community 104"
Cohesion: 0.08
Nodes (23): bleacher(), box(), Frame, infield, north, pracPaint, pracSite, Pt (+15 more)

### Community 105 - "Community 105"
Cohesion: 0.13
Nodes (23): aboard(), aboardAny(), HELI_COUNT, HELI_RESPAWN_SEC, HELI_RIDERS, HeliLeave, HeliRole, HeliState (+15 more)

### Community 106 - "Community 106"
Cohesion: 0.15
Nodes (25): SlabTone, face(), deck(), brickPiers(), brickPortal(), cutSpan(), deckFacade(), DeckFacadeOptions (+17 more)

### Community 107 - "Community 107"
Cohesion: 0.07
Nodes (15): BC_GABLE, bcDoors, BELCOURT, [chamferDoorU, chamferDoorW], [chamferWinU, chamferWinW], cornerNotch, gable, PANCAKE (+7 more)

### Community 108 - "Community 108"
Cohesion: 0.15
Nodes (22): clipHalfPlane(), clipTo(), buildRothschildInterior(), beam(), box(), ceiling(), chair(), chandelier() (+14 more)

### Community 109 - "Community 109"
Cohesion: 0.11
Nodes (12): bundleAtlasData(), clumpScale(), createFoliageMaterial(), frac(), glslVec3(), hash2(), leafTextureData(), smooth() (+4 more)

### Community 110 - "Community 110"
Cohesion: 0.11
Nodes (18): ChunkId, [e0, n0], LatLon, Local, CHUNK_SIZE, ORIGIN, SPAWN, TERRAIN_SPACING (+10 more)

### Community 111 - "Community 111"
Cohesion: 0.15
Nodes (12): SaveData, mergeStats(), NUMBERS, sameStats(), statsOf(), Motion, StatsTracker, SwingTip (+4 more)

### Community 112 - "Community 112"
Cohesion: 0.13
Nodes (6): aimingAtFeet(), ballAt(), SnowThrow, SnowThrown, SnowballHost, Snowballs

### Community 113 - "Community 113"
Cohesion: 0.12
Nodes (16): createAlumniFairyLights(), FairyBulbDistance, fairyBulbs(), random(), LightTree, along(), arc(), Bough (+8 more)

### Community 114 - "Community 114"
Cohesion: 0.09
Nodes (23): chordTurn(), bayFacets, AREA_U, AREA_W, BAY_U, BAYS, bow, BOW_CENTER (+15 more)

### Community 115 - "Community 115"
Cohesion: 0.10
Nodes (20): backBay, backDoor, bay, box(), court, doors, east, front (+12 more)

### Community 116 - "Community 116"
Cohesion: 0.13
Nodes (20): beams, box(), Court, court(), courts, island, lobbyPlanter, Point (+12 more)

### Community 117 - "Community 117"
Cohesion: 0.13
Nodes (15): CHAT_MAX, ChatOptions, buildCredits(), CreditBlock, inline(), parseCredits(), el(), cell() (+7 more)

### Community 118 - "Community 118"
Cohesion: 0.17
Nodes (5): ModeSwitch, isVehicle(), transitionPlan(), Hotbar, ModeId

### Community 119 - "Community 119"
Cohesion: 0.20
Nodes (4): ModeTransition, hopArc(), Step, Vehicle

### Community 120 - "Community 120"
Cohesion: 0.14
Nodes (20): icon(), slotNumber(), buildGuide(), go(), render(), figure(), fillLine(), GuideHandlers (+12 more)

### Community 121 - "Community 121"
Cohesion: 0.13
Nodes (18): chunkEdges(), clampCenter(), easeToward(), fitScale(), formatMeters(), MapView, OtherPlayer, scaleBar() (+10 more)

### Community 122 - "Community 122"
Cohesion: 0.10
Nodes (19): BRICK_GARAGE_823263997, LIGHTS, nwFace, podium, POST, RAISED_DECK_682961621, run(), signs (+11 more)

### Community 123 - "Community 123"
Cohesion: 0.09
Nodes (17): bow, cross, doors, Face, face(), FEATHERINGILL, flat, hoods (+9 more)

### Community 124 - "Community 124"
Cohesion: 0.11
Nodes (22): aroundRotunda(), CLERESTORIES, doors, [EAST_U, EAST_W], EYEBROWS, fromWing(), GATE, plaza (+14 more)

### Community 125 - "Community 125"
Cohesion: 0.10
Nodes (17): arc(), { box, wall, beam, slabs, doors, beams, windowCuts }, east, Face, front, grid(), panel(), pavements (+9 more)

### Community 126 - "Community 126"
Cohesion: 0.10
Nodes (18): bed(), box(), brick, bronze, courts, doors, fences, glass (+10 more)

### Community 127 - "Community 127"
Cohesion: 0.14
Nodes (18): setDaylight(), clamp01(), CloudLook, cloudLook(), DAY_SKY, DAY_SUN, DAY_ZENITH, LOW_SUN (+10 more)

### Community 128 - "Community 128"
Cohesion: 0.14
Nodes (20): area2(), ccw(), centroid(), configuredHoles(), cutHoles(), holeAt(), HoleMesh, inConvex() (+12 more)

### Community 129 - "Community 129"
Cohesion: 0.10
Nodes (21): breezeScreen(), canopy(), glassStrip(), latticePost(), PLAIN, railing(), roofRail(), BAY_CENTER (+13 more)

### Community 130 - "Community 130"
Cohesion: 0.10
Nodes (8): KIRKLAND_UPPER, LEVEL2, LEVEL3, LEVEL4, toLevel1(), KIRKLAND_LEVEL1, KirklandLine, KirklandOpening

### Community 131 - "Community 131"
Cohesion: 0.10
Nodes (20): bay, beams, doors, east, eastBay, eastStair, featureWindows, fences (+12 more)

### Community 132 - "Community 132"
Cohesion: 0.12
Nodes (16): beams, box(), east, ramps, rear, shrubs, slabs, street (+8 more)

### Community 133 - "Community 133"
Cohesion: 0.12
Nodes (19): beams, box(), doors, east, Face, face(), gable(), point() (+11 more)

### Community 134 - "Community 134"
Cohesion: 0.13
Nodes (20): BJ, BJ_U, BJ_W, bjWaveSouth(), bjWaveWest(), box(), MIDTOWN_STRIP, PANERA (+12 more)

### Community 135 - "Community 135"
Cohesion: 0.14
Nodes (4): Drone, DroneHud, droneReadout(), staticLevel()

### Community 136 - "Community 136"
Cohesion: 0.16
Nodes (8): freeRuns(), Builder, center(), grow(), inside(), overlaps(), rectPoly(), subtractRect()

### Community 137 - "Community 137"
Cohesion: 0.10
Nodes (20): deg, V, at(), BODIES, Body, bottom(), CarKind, CHROME (+12 more)

### Community 138 - "Community 138"
Cohesion: 0.10
Nodes (20): arcPoints(), bigWindow(), glazedDoor(), LOUVER, ARM_U, ARM_W, BRANSCOMB_MARKET, CORNER (+12 more)

### Community 139 - "Community 139"
Cohesion: 0.13
Nodes (20): box(), cores, coreStrip(), facade(), brick(), HIGHLAND_GARAGE, mainU, mainW (+12 more)

### Community 140 - "Community 140"
Cohesion: 0.12
Nodes (19): block(), bounds(), faceBounds(), panel(), sash(), Body, Face, handOf() (+11 more)

### Community 141 - "Community 141"
Cohesion: 0.15
Nodes (16): sharedTotalHours(), Fall, snowLook(), wrap(), GROUND_SNOW, groundSnowAt(), lerp(), noise() (+8 more)

### Community 142 - "Community 142"
Cohesion: 0.14
Nodes (7): Sky, SkyOut, Weather, WeatherKind, stepWeights(), targetWeights(), weatherEffects()

### Community 143 - "Community 143"
Cohesion: 0.17
Nodes (12): BARK_LINES, BarkKind, BY_KIND, LINES, pickLine(), atlasCell(), atlasRows(), chooseSlot() (+4 more)

### Community 144 - "Community 144"
Cohesion: 0.14
Nodes (15): CHANCELLOR_COLORS, CHANCELLOR_HAIR_DEG, CHANCELLOR_HAIRLINE, CHANCELLOR_HEAD, chancellorHairBase(), cross(), headColumn(), at() (+7 more)

### Community 145 - "Community 145"
Cohesion: 0.19
Nodes (11): fragmentTemplates(), spawnInstanceFragments(), allocBuckets(), bucketInstances(), Buckets, faceCamera(), Vec3, writeMatrix() (+3 more)

### Community 146 - "Community 146"
Cohesion: 0.15
Nodes (9): Box, boxOf(), CONTEXT_NIGHT, ContextTheme, invAt(), MapContext, ROAD_M, MapContextJson (+1 more)

### Community 147 - "Community 147"
Cohesion: 0.17
Nodes (14): buildCalendar(), drawGrid(), makeBlock(), minToPx(), place(), refresh(), yIn(), CalendarHost (+6 more)

### Community 148 - "Community 148"
Cohesion: 0.12
Nodes (18): blackFence(), BREEZE, BRICK, EaveOptions, EaveSide, eaveSlab(), FLOOR, flushEnds() (+10 more)

### Community 149 - "Community 149"
Cohesion: 0.21
Nodes (16): passageDoor(), passageGrade(), passageShellGrade(), CoveredPassage, addGableRoof(), addCloisterBay(), at(), addCoveredVault() (+8 more)

### Community 150 - "Community 150"
Cohesion: 0.11
Nodes (14): annex, bay, east, front, link, porch, rear, shrubs (+6 more)

### Community 151 - "Community 151"
Cohesion: 0.11
Nodes (15): annex, { box, beam, wall, windowCuts, slabs, doors, beams }, east, facet(), pavements, pier(), porch(), sash() (+7 more)

### Community 152 - "Community 152"
Cohesion: 0.18
Nodes (18): buildC210(), buildHall(), buildHalls(), buildKissamInterior(), lightsOf(), buildMarket(), buildRails(), buildServery() (+10 more)

### Community 153 - "Community 153"
Cohesion: 0.19
Nodes (17): Axis, chaffin(), CHAFFIN_FITS, courtRail, courtRailPosts, cStair, fLandingHeights, fStair (+9 more)

### Community 154 - "Community 154"
Cohesion: 0.11
Nodes (12): board, east, Face, fences, front, rear, recess, runs (+4 more)

### Community 155 - "Community 155"
Cohesion: 0.12
Nodes (15): arch(), archedWindow(), back, bay, beds, east, edge, fences (+7 more)

### Community 156 - "Community 156"
Cohesion: 0.20
Nodes (7): GazeCfg, gazePitch(), GazeTarget, pickGaze(), Phase, pickWeighted(), lanePose()

### Community 157 - "Community 157"
Cohesion: 0.35
Nodes (17): buildSignIn(), button(), codeField(), createPage(), emailField(), field(), forgotPage(), form() (+9 more)

### Community 159 - "Community 159"
Cohesion: 0.12
Nodes (16): along(), bollard(), houseRows(), PENTHOUSE_ROOF, plainBlock(), roofRailPath(), BAY_W, BAYS (+8 more)

### Community 160 - "Community 160"
Cohesion: 0.11
Nodes (16): BRANSCOMB_GRID, dormBlock(), pier(), WALL_BRICK, BAY_U, BAYS, BRANSCOMB_SCALES, DOOR_W (+8 more)

### Community 161 - "Community 161"
Cohesion: 0.21
Nodes (16): axisRect(), dirOf(), layoutInterior(), layoutStair(), overlaps(), rectUw(), rightOf(), span() (+8 more)

### Community 162 - "Community 162"
Cohesion: 0.16
Nodes (16): KISSAM_INTERIOR_PLAN, KissamCeiling, KissamClosedDoor, KissamDoor, KissamFloor, KissamLevel, KissamPortal, KissamRect (+8 more)

### Community 163 - "Community 163"
Cohesion: 0.12
Nodes (17): box(), chapters, doors, east, front, hoods, inner, north (+9 more)

### Community 164 - "Community 164"
Cohesion: 0.16
Nodes (5): findChatPairsGrid(), FlowCfg, keepRightPush(), separationPushGrid(), SpatialGrid

### Community 165 - "Community 165"
Cohesion: 0.22
Nodes (10): randomLook(), deal(), pick(), mulberry32(), hash01(), seatKey(), seatsToShow(), taken() (+2 more)

### Community 166 - "Community 166"
Cohesion: 0.19
Nodes (14): mergeStatus(), parsePlace(), parseStatusFile(), record(), scoreText(), StatusFile, StatusPlace, text() (+6 more)

### Community 167 - "Community 167"
Cohesion: 0.13
Nodes (14): doors, GATE1_A, GATE1_B, GATE1_FENCE, GATE1_LEN, huberPt(), huberQuad(), huberSlab() (+6 more)

### Community 168 - "Community 168"
Cohesion: 0.29
Nodes (5): lodgeToGrid(), buildMayfieldLodge(), LodgeBuilder, g(), p()

### Community 169 - "Community 169"
Cohesion: 0.12
Nodes (13): east, entry, Face, fascia, fences, glazed(), north, pavements (+5 more)

### Community 171 - "Community 171"
Cohesion: 0.15
Nodes (11): BuildingSpec, BAYS, BLOCK, hashId(), HOUSE, HOUSE_MAX_AREA, SHOP, Variety (+3 more)

### Community 172 - "Community 172"
Cohesion: 0.17
Nodes (13): addTower(), HIGHLAND_TOWERS, lewis, lewisGround, lobbyGlass(), morgan, morganGround, solid() (+5 more)

### Community 173 - "Community 173"
Cohesion: 0.16
Nodes (3): facingScale(), hurryMul(), paceDrift()

### Community 174 - "Community 174"
Cohesion: 0.23
Nodes (9): EMOTE_LABELS, EMOTES, DIRECTIONS, EmoteWheel, svg(), slicePath(), at(), wheelPoint() (+1 more)

### Community 175 - "Community 175"
Cohesion: 0.22
Nodes (7): CACHE_LIGHT_DOT, Lighting, isShadowCaster(), isShadowReceiver(), SkyDome, NEUTRAL_EFFECTS, WeatherEffects

### Community 176 - "Community 176"
Cohesion: 0.19
Nodes (14): BLADE, body(), buildHeliMeshes(), DARK, GLASS, HeliPaint, METAL, rotor() (+6 more)

### Community 177 - "Community 177"
Cohesion: 0.27
Nodes (15): roof(), interior(), core(), roofDressing(), roofDressing(), STALLS, stalls(), roofDressing() (+7 more)

### Community 178 - "Community 178"
Cohesion: 0.26
Nodes (15): court(), at(), box(), bush(), chimney(), gable(), loc(), parking() (+7 more)

### Community 179 - "Community 179"
Cohesion: 0.23
Nodes (11): dull(), WEATHER_KINDS, clamp01(), fogAltitudeMul(), hazeColor(), snowHaze(), stepSnowCover(), stepWet() (+3 more)

### Community 180 - "Community 180"
Cohesion: 0.25
Nodes (8): PostProcess, bloomFor(), clamp01(), exposureFor(), nightAmount(), poolAlpha(), smooth(), starVisibility()

### Community 182 - "Community 182"
Cohesion: 0.17
Nodes (10): signInCode(), AuthError, AuthUser, explain(), MESSAGES, NpcState, ok, Reply (+2 more)

### Community 183 - "Community 183"
Cohesion: 0.23
Nodes (11): ZERFOSS_HEALTH_CENTER, distToSegment(), fitCrown(), Pt, signedDistToFootprint(), treeHitsBuilding(), crownReach(), fitCrowns() (+3 more)

### Community 184 - "Community 184"
Cohesion: 0.17
Nodes (10): entry(), block(), deck(), groundPaint, hall(), ramps, shrubs, slabs (+2 more)

### Community 185 - "Community 185"
Cohesion: 0.19
Nodes (11): Geo, PaintedPart, RGB, COAT_CORE, mirrorX(), MR_C_COLORS, MR_C_HAT, MR_C_HEAD (+3 more)

### Community 186 - "Community 186"
Cohesion: 0.23
Nodes (10): findRoute(), attach(), h(), link(), px(), pz(), relax(), Heap (+2 more)

### Community 187 - "Community 187"
Cohesion: 0.28
Nodes (11): addGreatRoom(), box(), cyl(), desk(), endWall(), arch(), band(), rod() (+3 more)

### Community 188 - "Community 188"
Cohesion: 0.18
Nodes (12): ccw(), esbPlant(), esbStack(), shape(), flat(), lawStone(), lawVol(), olinFin() (+4 more)

### Community 189 - "Community 189"
Cohesion: 0.18
Nodes (10): ADPI, AXO, CHI_OMEGA, GREEK_NORTH, fences, front, rear, shrubs (+2 more)

### Community 190 - "Community 190"
Cohesion: 0.29
Nodes (11): apartments(), beam(), box(), face(), panel(), xy(), flight(), landing() (+3 more)

### Community 191 - "Community 191"
Cohesion: 0.29
Nodes (9): placeKinds(), placeWeight(), WEIGHTS, bump(), dayPhase(), GoalKind, goalWeights(), sinceBell() (+1 more)

### Community 193 - "Community 193"
Cohesion: 0.24
Nodes (4): LobbyState, SyncState, MenuHost, leave()

### Community 194 - "Community 194"
Cohesion: 0.24
Nodes (10): el(), html(), load(), main(), clickable(), fit(), home(), set() (+2 more)

### Community 196 - "Community 196"
Cohesion: 0.26
Nodes (10): flowerLevels(), kissamRackLevels(), loadStreetProps(), merged(), paint(), pick(), postLevels(), rackLevels() (+2 more)

### Community 197 - "Community 197"
Cohesion: 0.40
Nodes (3): accountEmail(), fail(), tidyName()

### Community 198 - "Community 198"
Cohesion: 0.25
Nodes (9): ANCHOR, GENERIC, key(), matchBuilding(), minutes(), ParsedClass, parseSchedule(), WEEK (+1 more)

### Community 199 - "Community 199"
Cohesion: 0.33
Nodes (6): changedLines(), rangeFor(), Tunable, tunablesOf(), groups(), TuningPanel

### Community 200 - "Community 200"
Cohesion: 0.18
Nodes (4): Next, Poly, Pt, sidestepTarget()

### Community 201 - "Community 201"
Cohesion: 0.22
Nodes (3): TransitionDeps, burst(), TransitionFx

### Community 202 - "Community 202"
Cohesion: 0.24
Nodes (3): stepZoom(), Minimap, strokeRoute()

### Community 203 - "Community 203"
Cohesion: 0.29
Nodes (10): arcBand(), ring(), circle(), fan(), line(), local(), paint(), soccerLines() (+2 more)

### Community 204 - "Community 204"
Cohesion: 0.40
Nodes (10): houseDetails(), beam(), box(), column(), wall(), door(), panel(), point() (+2 more)

### Community 206 - "Community 206"
Cohesion: 0.24
Nodes (8): Bounds, centroid(), worldToMap(), boxOf(), seen(), stroke(), trace(), PathJson

### Community 207 - "Community 207"
Cohesion: 0.39
Nodes (8): alumniPhotoDetails(), endWall(), gallery(), lamp(), lights(), span(), wall(), wingBay()

### Community 208 - "Community 208"
Cohesion: 0.22
Nodes (9): hallArc(), hallBox(), hallRect(), hallRing(), owenHall(), owenLawPlanter, owenPorchSteps, owenWalkFlights (+1 more)

### Community 209 - "Community 209"
Cohesion: 0.44
Nodes (9): box(), wall(), arch(), at(), awning(), entry(), inset(), panel() (+1 more)

### Community 210 - "Community 210"
Cohesion: 0.22
Nodes (5): ALIASES, B, BY_NAME, DEPARTMENT_HOMES, DepartmentHome

### Community 212 - "Community 212"
Cohesion: 0.22
Nodes (6): ICONS, Shape, activeMode(), ModeState, Slot, targetMode()

### Community 213 - "Community 213"
Cohesion: 0.39
Nodes (7): add(), addPoint(), [dx, dz], FOOTPRINT_SHIFT, moved(), onSurvey(), RAND_SHIFT

### Community 214 - "Community 214"
Cohesion: 0.29
Nodes (6): ALUMNI_ROOMS, AlumniRoom, AlumniRoomFloor, Entry, FRAMES, ROOMS

### Community 215 - "Community 215"
Cohesion: 0.33
Nodes (6): KissamInteriorPlan, buildClassroom(), pt(), ring(), classroomBounds(), tierHeight()

### Community 216 - "Community 216"
Cohesion: 0.57
Nodes (7): face(), at(), block(), letters(), porch(), sash(), stack()

### Community 219 - "Community 219"
Cohesion: 0.33
Nodes (6): roomWindow(), upperWindows(), rowsAt(), rowsAt(), endWindow(), rowsAt()

### Community 220 - "Community 220"
Cohesion: 0.40
Nodes (6): box(), onFace(), planter(), rightOf(), slot(), square()

### Community 221 - "Community 221"
Cohesion: 0.47
Nodes (6): archGlass(), gableFront(), lights(), onFace(), proud(), sash()

### Community 222 - "Community 222"
Cohesion: 0.67
Nodes (6): fittings(), armchair(), block(), chair(), dado(), table()

### Community 223 - "Community 223"
Cohesion: 0.47
Nodes (3): LodgeWall, across(), put()

### Community 224 - "Community 224"
Cohesion: 0.40
Nodes (4): area(), courtyard(), Ring, SHELL

### Community 226 - "Community 226"
Cohesion: 0.40
Nodes (5): drumFront(), flat(), lobby(), rooftopUnit(), tile()

### Community 227 - "Community 227"
Cohesion: 0.80
Nodes (4): off(), onKey(), onMouse(), swallow()

### Community 228 - "Community 228"
Cohesion: 0.40
Nodes (4): *.css, ImportMeta, ImportMetaEnv, *?raw

### Community 229 - "Community 229"
Cohesion: 0.50
Nodes (4): plazaAt(), plazaBench(), plazaGround(), plazaWall()

### Community 232 - "Community 232"
Cohesion: 0.67
Nodes (3): nmrArc(), nmrAt(), nmrRing()

### Community 233 - "Community 233"
Cohesion: 0.67
Nodes (3): OLIN_LEDGES, olinLedge(), olinReach()

### Community 234 - "Community 234"
Cohesion: 0.67
Nodes (3): patioWall(), strip(), westBay()

## Knowledge Gaps
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CONFIG` connect `Config and Supabase` to `Input and Toys`, `Belfry Building Parts`, `Student Wellbeing Fit`, `Chancellor NPC`, `Spawn and Resume`, `Helicopter Net Riders`, `Alumni Interior Plan`, `Interior Furniture Seats`, `Alumni Bronze`, `West End Heli Pads`, `Avatar and Drones`, `Boulders and Sculpture`, `Professor Roster`, `EBI Interior`, `NPC Attention`, `Medical Drive Fit`, `Village Pool and Interp`, `Suggestions and Events`, `Saves and Run`, `Community 25`, `Community 28`, `Community 30`, `Community 31`, `Community 35`, `Community 36`, `Community 40`, `Community 43`, `Community 44`, `Community 47`, `Community 48`, `Community 50`, `Community 51`, `Community 52`, `Community 56`, `Community 58`, `Community 63`, `Community 69`, `Community 70`, `Community 74`, `Community 75`, `Community 77`, `Community 80`, `Community 81`, `Community 89`, `Community 99`, `Community 102`, `Community 105`, `Community 109`, `Community 111`, `Community 113`, `Community 121`, `Community 127`, `Community 128`, `Community 137`, `Community 141`, `Community 143`, `Community 145`, `Community 147`, `Community 149`, `Community 165`, `Community 166`, `Community 174`, `Community 175`, `Community 179`, `Community 180`, `Community 182`, `Community 183`, `Community 191`, `Community 199`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `Input and Toys` be split into smaller, more focused modules?**
  _Cohesion score 0.023616343088959723 - nodes in this community are weakly interconnected._
- **Why does `Massing` connect `Community 33` to `Belfry Building Parts`, `Student Wellbeing Fit`, `Interior Furniture Seats`, `Commons Center Fit`, `Alumni Bronze`, `West End Heli Pads`, `Building Specs Alumni`, `Fitted Steps`, `EBI Interior`, `Medical Drive Fit`, `Campus Sites`, `Medical Center North`, `Community 25`, `Community 27`, `Community 34`, `Community 37`, `Community 38`, `Community 39`, `Community 41`, `Community 42`, `Community 45`, `Community 46`, `Community 53`, `Community 54`, `Community 55`, `Community 61`, `Community 65`, `Community 67`, `Community 68`, `Community 71`, `Community 72`, `Community 73`, `Community 76`, `Community 78`, `Community 79`, `Community 82`, `Community 86`, `Community 88`, `Community 90`, `Community 91`, `Community 94`, `Community 95`, `Community 96`, `Community 97`, `Community 103`, `Community 107`, `Community 114`, `Community 115`, `Community 116`, `Community 122`, `Community 123`, `Community 124`, `Community 125`, `Community 129`, `Community 131`, `Community 132`, `Community 133`, `Community 134`, `Community 138`, `Community 139`, `Community 140`, `Community 150`, `Community 151`, `Community 153`, `Community 154`, `Community 155`, `Community 159`, `Community 160`, `Community 163`, `Community 167`, `Community 169`, `Community 172`, `Community 184`, `Community 189`, `Community 213`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `Belfry Building Parts` be split into smaller, more focused modules?**
  _Cohesion score 0.044579533941236066 - nodes in this community are weakly interconnected._
- **Why does `System` connect `Config and Supabase` to `Input and Toys`, `Student Wellbeing Fit`, `Chancellor NPC`, `Spawn and Resume`, `Helicopter Net Riders`, `Interior Furniture Seats`, `West End Heli Pads`, `Professor Roster`, `NPC Attention`, `Suggestions and Events`, `Saves and Run`, `Community 25`, `Community 26`, `Community 28`, `Community 30`, `Community 31`, `Community 32`, `Community 35`, `Community 36`, `Community 40`, `Community 47`, `Community 52`, `Community 57`, `Community 59`, `Community 62`, `Community 63`, `Community 69`, `Community 80`, `Community 83`, `Community 84`, `Community 87`, `Community 92`, `Community 98`, `Community 99`, `Community 105`, `Community 111`, `Community 112`, `Community 118`, `Community 135`, `Community 141`, `Community 142`, `Community 143`, `Community 145`, `Community 165`, `Community 174`, `Community 175`, `Community 199`, `Community 202`, `Community 211`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `Student Wellbeing Fit` be split into smaller, more focused modules?**
  _Cohesion score 0.020619731146046937 - nodes in this community are weakly interconnected._
- **Should `Chancellor NPC` be split into smaller, more focused modules?**
  _Cohesion score 0.04471355379599441 - nodes in this community are weakly interconnected._