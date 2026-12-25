import type { FittedBeam, FittedSign, Massing, Ramp, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { onWall, quad, type Wall } from "./garlandKit";
import { HOSPITALITY_SITE } from "./hospitalityHouseSite";
import { box, type Plan } from "./wallBands";

// Hospitality House on Reidhurst Avenue (way/662268998), grid 58.1: u runs toward 24th Avenue, w toward West End. An old clapboard wing with
// brown shingle roofs round a walled court, and a newer brick and stucco block over open parking. Plan from the 2026 aerial, heights from the
// lidar, openings read off the wall planes in the Earth and street pictures. The ground round it is in hospitalityHouseSite.ts.

type Span = [number, number];
const volumes: Volume[] = [], slabs: Slab[] = [], ramps: Ramp[] = [], wallBands: WallBand[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [], signs: FittedSign[] = [];
const part = (u: Span, w: Span, y0: number, top: number, tone: SlabTone = "infinityStucco"): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
const patch = (f: Wall, x: Span, y0: number, top: number, tone: SlabTone, d = 0.02): void => { slabs.push(quad(f, x, d, y0, top - y0, tone)); };
const proud = (f: Wall, x: Span, depth: Span, y0: number, top: number, tone: SlabTone = "infinityStucco"): void => { slabs.push(onWall(f, x, depth, y0, top - y0, { tone })); };
const spot = (f: Wall, x: number, out: number): Plan[number] => f.axis === "u" ? [f.at + f.out * out, x] : [x, f.at + f.out * out];
/** Glass on a wall between two places along it, out metres in front. */
const glazing = (f: Wall, [a, b]: Span, y: number[], h: number, more: Partial<WallBand> = {}, out = 0.03): void => {
  const ends: Plan = [spot(f, a, out), spot(f, b, out)];
  wallBands.push({ path: (f.axis === "u") === (f.out > 0) ? ends : ends.reverse(), y, h, glass: ["mint", "teal", "mint"], frame: "pewter", pitch: (b - a) / 2, calm: 0.7, bar: 0.07, ...more });
};
const brick = { facade: "brick_nphc_brown", blankFacade: "brick_nphc_brown", roofColor: "homewoodRoof", floors: 1 } as const, white = { solidWall: "infinityStucco", roofColor: "homewoodRoof", floors: 1 } as const;

// New block ----------------------------------------------------------------------------------------------------------------------------------
const FOOT = 2.1, WHITE = 6.2, ROOF = 13.3, HIGH = 16.3; // brick foot over the open parking, foot of the white panels, the two roofs
const WEST = -349.7, SOUTH_W = -323.1;
const FRONT: Record<"left" | "bay" | "right" | "corner", { f: Wall; x: Span }> = {
  left: { f: { axis: "u", at: -369.78, out: -1 }, x: [WEST, -341] }, bay: { f: { axis: "u", at: -369.38, out: -1 }, x: [-341, -333.9] },
  right: { f: { axis: "u", at: -369.8, out: -1 }, x: [-333.9, -326.3] }, corner: { f: { axis: "u", at: -369.58, out: -1 }, x: [-326.3, SOUTH_W] },
};
const REAR: Record<"white" | "bay" | "tower" | "tall" | "end", { f: Wall; x: Span }> = {
  white: { f: { axis: "u", at: -348.85, out: 1 }, x: [-330.4, SOUTH_W] }, bay: { f: { axis: "u", at: -349.45, out: 1 }, x: [-333.95, -330.4] },
  tower: { f: { axis: "u", at: -348.6, out: 1 }, x: [-338.5, -333.95] }, tall: { f: { axis: "u", at: -349.35, out: 1 }, x: [-349.65, -338.5] }, end: { f: { axis: "u", at: -347.9, out: 1 }, x: [-352.45, -349.65] },
};
const SOUTH: Wall = { axis: "w", at: SOUTH_W, out: 1 }, SOUTH_WHITE: Wall = { axis: "w", at: SOUTH_W + 0.12, out: 1 }, WEST_WALL: Wall = { axis: "w", at: WEST, out: -1 };
volumes.push(
  box([-369.38, -349.45], [WEST, SOUTH_W], ROOF, { ...brick, y0: FOOT }),
  box([-369.78, -369.38], [WEST, -341], WHITE, { ...brick, y0: FOOT }), box([-369.8, -369.38], [-333.9, -326.3], WHITE, { ...brick, y0: FOOT }), box([-369.58, -367.3], [-326.3, SOUTH_W], ROOF - 0.03, brick),
  box([-349.5, -348.85], [-330.4, SOUTH_W], WHITE, brick), box([-350.4, -348.6], [-338.5, -333.95], HIGH - 0.03, brick),
  box([-367.3, -352], [-323.7, SOUTH_W], FOOT, brick), box([-369.78, -360], [WEST, -349.2], FOOT, brick), // walls down to the ground on the south and west
  box([-367.3, -349.6], [-349.2, -323.7], FOOT - 0.05, { solidWall: "loewsLouver", floors: 1 }), // the parking lies in deep shade
  box([-358.65, -349.5], [-349.65, -333.95], HIGH, { ...white, y0: ROOF - 0.1 }), box([-357.2, -347.9], [-352.45, -349.65], HIGH, { ...white, y0: 5.9 }), box([-351.5, -347.9], [-352.45, -349.65], 5.9, { solidWall: "hospUmber", floors: 1 }),
  box([-352.5, -349.25], [-349.6, -345.75], 17.9, { ...white, y0: HIGH }),
);
ramps.push({ u: [-369.4, -367.3], w: [-349.2, -326.3], y: [FOOT - 0.02, FOOT - 0.02], canopyThickness: 0.01, paleSoffit: true, tone: "catPodiumRoof" }); // ceiling of the parking
// White panels and the greyer fields in them.
proud(FRONT.left.f, FRONT.left.x, [-0.4, 0], WHITE, 14.2); proud(FRONT.right.f, FRONT.right.x, [-0.42, 0], WHITE, 14.2); proud(REAR.white.f, REAR.white.x, [-0.6, 0], WHITE, 14.2); proud(REAR.tall.f, REAR.tall.x, [-0.15, 0], WHITE, 16.5);
proud(SOUTH_WHITE, [-358, -348.85], [-0.12, 0], WHITE - 0.4, 14.2); proud(WEST_WALL, [-369.78, -357.2], [-0.3, 0.08], WHITE, 14.2);
for (const [f, x, y0] of [[FRONT.left.f, [-348.8, -342.3], 6.5], [FRONT.right.f, [-330.6, -326.6], 6.5], [SOUTH_WHITE, [-352.9, -349.1], 6.1], [REAR.white.f, [-326.8, -323.5], 6.5], [REAR.tall.f, [-345.6, -338.8], 6.5]] as [Wall, Span, number][]) patch(f, x, y0, 13.1, "bakerWhite", 0.03);
patch(FRONT.bay.f, [-341, -333.9], FOOT, FOOT + 0.12, "infinityStucco", 0.05); for (const { f, x } of [FRONT.left, FRONT.right]) patch(f, x, FOOT, FOOT + 0.12, "infinityStucco", 0.05); // white edge over the parking
proud(FRONT.bay.f, [-334.12, -333.92], [0, 0.14], FOOT, 13.6, "hospUmber"); // downpipe beside the right panel

/** Rim round a roof edge with the stepped white cornice in front of it. The steps are ramps because only those can have a pale underside. */
const rim = (f: Wall, [a, b]: Span, foot: number, top: number, ends: [number, number] = [1, 1]): void => {
  proud(f, [a, b], [-0.45, 0], foot, top);
  for (const [out, from, to] of [[0.12, 0.9, 0.42], [0.34, 0.42, 0]] as const) {
    const deep: Span = [f.at - (f.out > 0 ? 0.2 : out), f.at + (f.out > 0 ? out : 0.2)], long: Span = [a - out * ends[0], b + out * ends[1]];
    ramps.push({ u: f.axis === "u" ? deep : long, w: f.axis === "u" ? long : deep, axis: f.axis, y: [top - to + 0.02, top - to + 0.02], canopyThickness: from - to + 0.02, paleSoffit: true, tone: "infinityStucco" });
  }
};
rim(FRONT.left.f, FRONT.left.x, ROOF, 14.45); rim(FRONT.bay.f, FRONT.bay.x, ROOF, 14, [0, 0]); rim(FRONT.right.f, FRONT.right.x, ROOF, 14.45, [1, 0]); rim(FRONT.corner.f, FRONT.corner.x, ROOF, 14.7);
rim(SOUTH, [-369.58, -358], ROOF, 14.5, [1, 0]); rim(SOUTH_WHITE, [-358, -348.85], ROOF, 14.4, [0, 1]); rim(REAR.white.f, REAR.white.x, ROOF, 14.4); rim(REAR.bay.f, REAR.bay.x, ROOF, 14.25, [0, 0]);
rim(WEST_WALL, [-369.78, -358.65], ROOF, 14.45, [1, 0]);
rim(REAR.tower.f, REAR.tower.x, HIGH, 17.4); rim({ axis: "w", at: -333.95, out: 1 }, [-358.65, -348.6], HIGH, 16.95, [1, 0]); rim({ axis: "u", at: -358.65, out: -1 }, [-349.65, -333.95], HIGH, 16.95);
rim(REAR.tall.f, [-345.75, -338.5], HIGH, 16.95, [0, 0]); rim(REAR.end.f, [-352.45, -348.7], HIGH, 16.95); rim({ axis: "w", at: -352.45, out: -1 }, [-357.2, -347.9], HIGH, 16.95); rim({ axis: "u", at: -357.2, out: -1 }, [-352.45, -349.65], HIGH, 16.95, [1, 0]); rim({ axis: "w", at: -349.65, out: -1 }, [-358.65, -357.2], HIGH, 16.95, [1, 0]);

// Windows ------------------------------------------------------------------------------------------------------------------------------------
const ROWS = [3.35, 7.2, 10.7], GLASS = 1.55; // sills
interface Look { narrow?: true; panel: "white" | "brick"; low?: true }
/** One window: two lights, the right one split, a grille panel under it on the upper floors, a pale lintel on brick. */
const sash = (f: Wall, x: number, sill: number, { narrow, panel, low }: Look): void => {
  const half = narrow ? 0.52 : 0.88, onBrick = panel === "brick", d = onBrick ? 0.03 : 0.07;
  if (!low) { patch(f, [x - half, x + half], sill - 0.55, sill, onBrick ? "bakerWhite" : "infinityStucco", d); patch(f, [x - half - 0.03, x + half + 0.03], sill - 0.67, sill - 0.55, "infinityJoint", d + 0.02); }
  else proud(f, [x - half - 0.1, x + half + 0.1], [0, 0.1], sill - 0.17, sill);
  if (onBrick) proud(f, [x - half - 0.3, x + half + 0.3], [0, 0.13], sill + GLASS + 0.03, sill + GLASS + 0.28);
  glazing(f, [x - half, x + half], [sill], GLASS, narrow ? { pitch: 2 * half, rails: [GLASS * 0.5] } : {}, d);
  if (!narrow) { const right = f.axis === "u" ? -f.out : f.out; patch(f, right > 0 ? [x, x + half] : [x - half, x], sill + GLASS * 0.5, sill + GLASS * 0.5 + 0.07, "zerfossUnit", d + 0.09); }
};
const low = { panel: "brick", low: true } as const;
for (const x of [-347.35, -343.4]) { sash(FRONT.left.f, x, ROWS[0]!, low); for (const y of ROWS.slice(1)) sash(FRONT.left.f, x, y, { panel: "white" }); }
for (const x of [-339.1, -335.1]) { sash(FRONT.bay.f, x, ROWS[0]!, low); for (const y of ROWS.slice(1)) sash(FRONT.bay.f, x, y, { panel: "brick" }); }
sash(FRONT.right.f, -332, ROWS[0]!, { ...low, narrow: true }); sash(FRONT.right.f, -328.2, ROWS[0]!, low); for (const y of ROWS.slice(1)) { sash(FRONT.right.f, -332, y, { panel: "white", narrow: true }); sash(FRONT.right.f, -328.2, y, { panel: "white" }); }
for (const x of [-355.5, -350.85]) for (const y of ROWS.slice(1)) sash(SOUTH_WHITE, x, y - 0.15, { panel: "white" });
for (const y of ROWS.slice(1)) { sash(REAR.white.f, -325.3, y, { panel: "white" }); sash(REAR.white.f, -327.95, y, { panel: "white", narrow: true }); sash(REAR.bay.f, -332.05, y, { panel: "brick" }); for (const x of [-339.95, -344]) sash(REAR.tall.f, x, y, { panel: "white" }); }
for (const y of [...ROWS.slice(1), 14.2]) sash(REAR.tower.f, -336.15, y, { panel: "brick" });
sash(REAR.white.f, -325, ROWS[0]!, low); sash(REAR.white.f, -327.95, ROWS[0]!, { ...low, narrow: true }); sash(REAR.tower.f, -336.15, ROWS[0]!, low); sash(REAR.bay.f, -332.05, ROWS[0]!, low);
const REAR_LOW: Wall = { axis: "u", at: -349.45, out: 1 }; sash(REAR_LOW, -339.65, ROWS[0]!, low); sash(REAR_LOW, -341.55, ROWS[0]!, { ...low, narrow: true });
// Dark four-pane windows in the south brick, the last one lower down.
for (const [x, half, sill] of [[-361.45, 0.46, 7.05], [-359.7, 0.66, 7.05], [-361.45, 0.46, 10.55], [-359.7, 0.66, 10.55], [-363.1, 0.66, 3.1]] as const) {
  glazing(SOUTH, [x - half, x + half], [sill], 1.45, { glass: "onyx", frame: "cream", rails: [0.72], calm: 0.8 });
  proud(SOUTH, [x - half - 0.1, x + half + 0.1], [0, 0.1], sill - 0.25, sill); proud(SOUTH, [x - half - 0.24, x + half + 0.24], [0, 0.13], sill + 1.47, sill + 1.72);
}
// Sign board: ring mark and the two lines that can be read. The small line over them cannot, so it is left out.
proud(SOUTH, [-369.2, -364], [0, 0.14], 9.8, 11.95, "infinityStucco"); for (const [x, y] of [[[-369.26, -363.94], [9.74, 9.8]], [[-369.26, -363.94], [11.95, 12.01]]] as [Span, Span][]) proud(SOUTH, x, [0, 0.15], y[0], y[1], "infinityStrip");
const ink = "#a5595f", board = { axis: "w", w: SOUTH_W + 0.17, bg: "transparent", fg: ink } as const;
signs.push({ ...board, u: -365.95, y0: 10.72, width: 3.7, height: 0.62, text: "HOSPITALITY", fontScale: 1.3 }, { ...board, u: -366.75, y0: 10.02, width: 1.9, height: 0.62, text: "HOUSE", fontScale: 1.3 });
for (let i = 0; i < 6; i++) { const at = (k: number): [number, number, number] => [-368.35 + Math.cos(k * Math.PI / 3) * 0.52, SOUTH_W + 0.17, 10.8 + Math.sin(k * Math.PI / 3) * 0.52]; tubes.push({ from: at(i), to: at(i + 1), radius: 0.09, tone: "stripBrick" }); }
// Vent covers, lamps, meters.
const cover = (f: Wall, x: number, y: number, size = 0.26, tone: SlabTone = "bakerWhite"): void => proud(f, [x - size / 2, x + size / 2], [0, 0.1], y - size / 2, y + size / 2, tone);
for (const [x, y] of [[-361.85, 4.75], [-361.4, 4.75], [-360.95, 4.75], [-358.4, 4.75], [-359.65, 12.5], [-359.65, 9], [-350, 4.85]] as const) cover(SOUTH, x, y);
for (const x of [-324.8, -324.4, -324]) cover(FRONT.corner.f, x, 5.35); for (const y of [9.35, 12.85]) for (const x of [-337.6, -336.7]) { cover(FRONT.bay.f, x, y, 0.2); cover(REAR.tower.f, -334.6 - (x + 337.6), y, 0.18); }
cover(FRONT.left.f, -348.8, 5.4, 0.36); cover(FRONT.right.f, -326.9, 5, 0.34); cover(REAR.tower.f, -337.6, 4.4, 0.45); cover(REAR.white.f, -323.8, 5.1); cover(REAR.bay.f, -330.7, 5.1); cover(REAR_LOW, -340.6, 5.4);
for (const [f, x] of [[FRONT.left.f, -349.25], [FRONT.left.f, -342], [FRONT.right.f, -330.6]] as const) for (const y of [9.2, 12.65]) cover(f, x, y, 0.2, "catDark");
proud(WEST_WALL, [-369.1, -368.7], [0, 0.25], 1.2, 1.75, "medSilver"); tubes.push({ from: [-368.9, WEST - 0.12, 1.7], to: [-368.9, WEST - 0.12, 2.1], radius: 0.03, tone: "medSilver" }, { from: [-368.9, WEST - 0.12, 2.1], to: [-368.2, WEST - 0.12, 2.1], radius: 0.03, tone: "medSilver" }); // gas meter

// Roofs of the block.
const unit = (u: number, w: number, y: number): void => { part([u - 0.38, u + 0.38], [w - 0.38, w + 0.38], y + 0.1, y + 0.95, "zerfossUnit"); tubes.push({ from: [u, w, y + 0.95], to: [u, w, y + 0.99], radius: 0.3, tone: "medSilver", mouth: "catDark" }); };
unit(-360.85, -328.6, ROOF); unit(-360.85, -327.5, ROOF); unit(-351.85, -333.35, ROOF); unit(-357.2, -333.35, ROOF); part([-361.5, -360.2], [-329.2, -326.9], ROOF, ROOF + 0.1, "infinityStrip");
for (const path of [[[-360.4, -329.9], [-358.9, -329.9], [-358.3, -329.3], [-358.3, -325.7]], [[-360.4, -328.85], [-358.6, -328.85], [-358.6, -326.4]], [[-360.4, -327.9], [-359.2, -328.1], [-358.45, -327.7]]] as Plan[]) for (let i = 1; i < path.length; i++) tubes.push({ from: [...path[i - 1]!, ROOF + 0.12], to: [...path[i]!, ROOF + 0.12], radius: 0.05, tone: "catDark" });
for (const [u, w] of [[-351.7, -328.4], [-366.6, -345], [-366.6, -332.2]] as const) { tubes.push({ from: [u, w, ROOF], to: [u, w, ROOF + 0.1], radius: 0.24, tone: "zerfossUnit" }); }
for (const [u, w, y] of [[-362.5, -347.7, ROOF], [-362.5, -343.25, ROOF], [-362.5, -339.45, ROOF], [-362.5, -335.4, ROOF], [-362.5, -331.4, ROOF], [-355.9, -327.7, ROOF], [-356.1, -347.4, HIGH], [-354.2, -337.7, HIGH]] as const) tubes.push({ from: [u, w, y], to: [u, w, y + 0.7], radius: 0.07, tone: "medSilver" });
for (const [u, w, y] of [[[-351.55, -351.45], [-332.6, -323.6], ROOF], [[-361.95, -361.87], [-332.9, -324.5], ROOF], [[-361.9, -349.5], [-332.9, -332.82], ROOF], [[-361.9, -349.5], [-332.1, -332.02], ROOF], [[-360.4, -360.32], [-345, -332.9], ROOF]] as [Span, Span, number][]) part(u, w, y, y + 0.015, "catBuff");
for (const [u, w, y] of [[[-358.15, -357.85], [-345.5, -344.3], HIGH], [[-357.6, -357.35], [-343.7, -342], HIGH], [[-358.1, -357.85], [-337.8, -336.2], HIGH], [[-365.75, -365.5], [-343.2, -342.5], ROOF], [[-365.7, -365.5], [-335, -334], ROOF], [[-364.2, -363.4], [-325.9, -324.8], ROOF], [[-354.1, -353.9], [-333.7, -332.8], ROOF]] as [Span, Span, number][]) part(u, w, y, y + 0.015, "catRust");
part([-351.5, -350.15], [-348.15, -347.2], 17.9, 18.25, "medSilver");
const STEP: Wall = { axis: "w", at: -333.95, out: 1 }, STEP_FRONT: Wall = { axis: "u", at: -358.65, out: -1 };
patch(STEP, [-353.45, -352.4], ROOF, 15.45, "stripBrick", 0.04); for (const x of [-343.3, -336.8]) tubes.push({ from: [-358.8, x, ROOF], to: [-358.8, x, 15.9], radius: 0.06, tone: "zerfossUnit" }); cover(STEP_FRONT, -343.5, 13.8, 0.5, "zerfossUnit");

// Rear canopy --------------------------------------------------------------------------------------------------------------------------------
const CANOPY: Span = [-353.3, -342.75], EDGE: Wall = { axis: "u", at: -345.15, out: 1 };
ramps.push({ u: [-347.65, -345.15], w: CANOPY, y: [6.2, 6.5], canopyThickness: 0.12, paleSoffit: true, tone: "medSilver" }, { u: [-349.4, -347.65], w: [-347, -342.9], y: [6.05, 6.15], canopyThickness: 0.1, paleSoffit: true, tone: "medSilver" });
for (let w = CANOPY[0] + 0.3; w < CANOPY[1]; w += 0.62) { beams.push({ from: [-347.65, w, 6.21], to: [-345.2, w, 6.51], width: 0.2, depth: 0.08, tone: "medSilver" }); if (w > -346.9) beams.push({ from: [-349.4, w, 6.06], to: [-347.65, w, 6.16], width: 0.2, depth: 0.08, tone: "medSilver" }); }
proud(EDGE, CANOPY, [-0.1, 0], 5.98, 6.5, "hospUmber"); proud(EDGE, [CANOPY[0] - 0.05, CANOPY[1] + 0.05], [-0.14, 0.08], 6.5, 6.64, "bakerWhite"); proud(EDGE, [-353, -342.85], [-0.25, -0.05], 5.72, 5.98, "bakerWhite");
for (const w of [-353.25, -342.85]) part([-347.65, -345.2], [w - 0.05, w + 0.05], 5.98, 6.35, "hospUmber");
for (const w of [-352.9, -349.9, -346.95, -343.05]) {
  part([-345.42, -345.22], [w - 0.1, w + 0.1], 1.9, 5.75, "bakerWhite"); part([-347.75, -347.55], [w - 0.07, w + 0.07], 6.1, 7.35, "bakerWhite");
  beams.push({ from: [-347.65, w, 7.3], to: [-345.2, w, 6.6], width: 0.1, depth: 0.16, tone: "bakerWhite" });
}
glazing(REAR_LOW, [-347, -343.6], [2.5], 2.5, { glass: "smoke", frame: "cream", pitch: 1.13, rails: [2.05] }); // entrance doors: a tree hides them, so the division is estimated

// Old wing -----------------------------------------------------------------------------------------------------------------------------------
const EAVE = 5.85, HIP = 6.35, OVER = 0.3; // the game's hip roof reaches OVER past its box
const clap = { solidWall: "infinityStucco", roofColor: "homewoodRoof", floors: 1 } as const, umber = { solidWall: "hospUmber", roofColor: "homewoodRoof", floors: 1 } as const, shingle = { solidWall: "infinityStucco", roofColor: "hospShingle", floors: 1 } as const;
const roof = (u: Span, w: Span, eave: number, more: Partial<Volume>): void => { volumes.push(box([u[0] + OVER, u[1] - OVER], [w[0] + OVER, w[1] - OVER], eave, { ...shingle, y0: eave - 0.2, ...more })); };
const LEG: { u: Span; w: Span } = { u: [-368.3, -348.05], w: [-393, -382.5] };
volumes.push(box([-367.6, -356.6], [-392.4, -359.2], EAVE - 0.18, clap), box([-356.6, -348.65], [-392.4, -383.1], EAVE - 0.18, clap), box([-366.3, -351.4], [-366.4, -364.3], EAVE - 0.18, umber), box([-366.3, -351.4], [-364.3, WEST], HIP - 0.18, umber));
roof(LEG.u, LEG.w, EAVE, { roof: "hip", ridge: 1.8, ridgeAlong: "u" }); roof([-368.3, -356], [-393, -358.8], EAVE, { roof: "hip", ridge: 2.15, ridgeAlong: "w" });
volumes.push(box([-368, -351.2], [-366.9, -358.3], EAVE, { ...shingle, y0: EAVE - 0.2, roof: "gable", ridge: 3.5, ridgeAlong: "w", gableTone: "hospUmber", plainRoof: true }));
roof([-366.9, -350.9], [-364.7, -341.7], HIP, { roof: "hip", ridge: 3.95, ridgeAlong: "w" });
part([-356.6, -351.4], [-366.55, -366.4], 2, EAVE - 0.2, "hospUmber"); part([-357.2, -351.5], [-358.4, -358.15], 5.4, HIP - 0.2, "hospUmber"); part([-351.1, -350.88], [-364.7, -358], EAVE - 0.25, HIP - 0.06, "hospUmber"); // hides the lower gable edge under the higher eave
// Pale undersides of the eaves.
for (const [u, w, y] of [[[-368.2, -367.6], [-392.9, -358.9], EAVE], [[-367.6, -348.1], [-392.9, -392.4], EAVE], [[-348.65, -348.15], [-392.9, -382.6], EAVE], [[-356.6, -356.05], [-382.5, -367], EAVE], [[-366.8, -366.3], [-358.3, WEST], HIP], [[-351.4, -350.95], [-364.6, -352.5], HIP]] as [Span, Span, number][]) ramps.push({ u, w, axis: u[1] - u[0] < 1 ? "u" : "w", y: [y - 0.2, y - 0.2], canopyThickness: 0.02, paleSoffit: true, tone: "bakerWhite" });
// Gutters along the eaves, ridge tiles.
for (const [u, w] of [[[-368.35, -368.25], [-393, -358.1]], [LEG.u, [-393.05, -392.95]], [[-348.1, -348], LEG.w], [[-355.9, -348.05], [-382.55, -382.45]], [[-356.05, -355.95], [-382.5, -366.9]], [[-350.95, -350.85], [-366.95, -364.7]]] as [Span, Span][]) part(u, w, EAVE - 0.06, EAVE + 0.06, "bakerWhite");
for (const u of [[-366.95, -366.85], [-350.95, -350.85]] as Span[]) part(u, [-364.7, u[0] < -360 ? WEST : -352.5], HIP - 0.06, HIP + 0.06, "bakerWhite");
const lift = ([u, w, y]: [number, number, number]): [number, number, number] => [u, w, y + 0.03];
const tiles = (...path: [number, number, number][]): void => { for (let i = 1; i < path.length; i++) beams.push({ from: lift(path[i - 1]!), to: lift(path[i]!), width: 0.26, depth: 0.1, tone: "hospRidge" }); };
tiles([-348.1, -392.9, EAVE], [-353.3, -387.75, 7.65], [-361.3, -387.75, 7.65]); tiles([-348.1, -382.6, EAVE], [-353.3, -387.75, 7.65]); tiles([-368.2, -392.9, EAVE + 0.02], [-362.15, -386.85, 8.02], [-362.15, -367, 8.02]);
tiles([-359.6, -367, 9.42], [-359.6, -357.7, 9.45]); tiles([-351, -364.6, HIP + 0.02], [-358.9, -356.7, 10.32], [-358.9, -352.5, 10.32]); tiles([-366.8, -364.6, HIP + 0.02], [-358.9, -356.7, 10.32]);
// Box vents and pipes on the shingles.
const slope = (d: number, eave: number, rise: number, run: number): number => eave + rise * d / run;
for (const w of [-379.8, -375.5, -371.85]) part([-360.3, -359.9], [w - 0.18, w + 0.18], 7, slope(4.1, EAVE, 2.15, 6.15) + 0.25, "catRust"); for (const w of [-379.7, -371.5]) tubes.push({ from: [-358.9, w, 6.6], to: [-358.9, w, 7.35], radius: 0.06, tone: "catDark" });
for (const u of [-357.3, -358.5]) part([u - 0.17, u + 0.17], [-388.9, -388.55], 7, 7.6, "hospUmber"); for (const [u, w, y] of [[-359.3, -358.6, 9.55], [-361.5, -357.1, 9.25]] as const) part([u - 0.18, u + 0.18], [w - 0.18, w + 0.18], y - 0.5, y + 0.12, "catDark");

// Clapboard: brown base, lap lines, corner boards, pairs of windows with a grille below each.
const LAWN: Wall = { axis: "u", at: -367.6, out: -1 }, END: Wall = { axis: "w", at: -392.4, out: -1 }, NORTH: Wall = { axis: "u", at: -348.65, out: 1 }, COURT_BAR: Wall = { axis: "u", at: -356.6, out: 1 }, COURT_LEG: Wall = { axis: "w", at: -383.1, out: 1 }, CORNER_END: Wall = { axis: "w", at: -359.2, out: 1 };
const siding = (f: Wall, [a, b]: Span, base = 2.4): void => {
  proud(f, [a, b], [0, 0.03], -1.2, base, "hospUmber"); for (let y = base + 0.24; y < EAVE - 0.2; y += 0.22) patch(f, [a, b], y, y + 0.07, "bakerWhite", 0.03);
  for (const x of [a + 0.08, b - 0.08]) proud(f, [x - 0.08, x + 0.08], [0, 0.04], base, EAVE - 0.2, "bakerWhite");
};
siding(LAWN, [-392.4, -359.2]); siding(END, [-367.6, -348.65]); siding(NORTH, [-392.4, -383.1]); siding(COURT_BAR, [-383.1, -366.4], 2.7); siding(COURT_LEG, [-356.6, -348.65], 2.7); siding(CORNER_END, [-367.6, -366.3]);
const house = (f: Wall, x: number, grille = true): void => {
  proud(f, [x - 0.9, x + 0.9], [0, 0.05], 3.15, 4.85, "bakerWhite"); glazing(f, [x - 0.74, x + 0.74], [3.3], 1.4, { frame: "cream", glass: ["teal", "mint", "smoke"], rails: [0.68], bar: 0.09 }, 0.07);
  if (grille) { patch(f, [x - 0.52, x + 0.52], 2.65, 3.05, "zerfossUnit", 0.05); patch(f, [x - 0.52, x + 0.52], 2.6, 2.66, "catPodiumRoof", 0.05); }
};
for (const k of [0, 1, 2, 3]) for (const x of [-362.4, -364.7]) house(LAWN, x - 8.3 * k); for (const x of [-387.9, -385.4]) house(NORTH, x);
const spout = (f: Wall, x: number, top: number, foot = 1.6): void => { proud(f, [x - 0.06, x + 0.06], [0.03, 0.15], foot, top - 0.5, "bakerWhite"); const [u0, w0] = spot(f, x, 0.09), [u1, w1] = spot(f, x, 0.6); beams.push({ from: [u0, w0, top - 0.5], to: [u1, w1, top - 0.1], width: 0.11, depth: 0.11, tone: "bakerWhite" }); };
for (const x of [-360.1, -367.7, -376, -384.3]) spout(LAWN, x, EAVE); for (const x of [-391, -383.5]) spout(NORTH, x, EAVE, 1);
// Court side: windows estimated from the lawn side, a door, rafter ends under the eave.
for (const x of [-381, -378.7, -372.8, -370.5]) house(COURT_BAR, x, false); proud(COURT_BAR, [-376.45, -375.15], [0, 0.05], 2.5, 4.85, "bakerWhite"); glazing(COURT_BAR, [-376.25, -375.35], [2.55], 2.1, { frame: "cream", glass: "smoke", pitch: 0.9 }, 0.07);
for (let x = -382.3; x < -366.8; x += 0.85) proud(COURT_BAR, [x - 0.05, x + 0.05], [0, 0.55], EAVE - 0.38, EAVE - 0.2, "bakerWhite");
part([-352.15, -351.75], [-383.1, -366.4], 0.8, 4.55, "hospUmber"); part([-352.3, -351.6], [-383.1, -366.4], 4.55, 4.7, "bakerWhite"); // court wall with its coping
// Brown connector: lawn side, then drive side.
// Their slits are too narrow for a glass band, so the panes are plates.
const LINK: Wall = { axis: "u", at: -366.3, out: -1 }, DRIVE: Wall = { axis: "u", at: -351.4, out: 1 };
for (const x of [-357.2, -354.4]) { proud(LINK, [x - 0.36, x + 0.36], [0, 0.05], 3.5, 4.75, "bakerWhite"); for (const y of [3.58, 4.14]) patch(LINK, [x - 0.24, x + 0.24], y, y + 0.52, "stvGlass", 0.07); }
proud(LINK, [-352.95, -350.15], [0, 0.05], 3.1, 5.15, "bakerWhite"); glazing(LINK, [-352.85, -350.25], [3.2], 1.85, { frame: "cream", glass: "smoke", pitch: 0.87, rails: [0.9] }, 0.07); proud(LINK, [-353.05, -350.05], [0, 0.14], 3, 3.1, "bakerWhite");
proud(DRIVE, [-355.5, -353.7], [0, 0.05], 3.15, 5.1, "bakerWhite"); glazing(DRIVE, [-355.35, -353.85], [3.3], 1.65, { frame: "cream", glass: ["mint", "smoke"], rails: [0.8] }, 0.07);
proud(DRIVE, [-360.75, -360.1], [0, 0.05], 3.5, 4.85, "bakerWhite"); patch(DRIVE, [-360.68, -360.17], 3.58, 4.77, "stvGlass", 0.07);
spout(DRIVE, -356.9, HIP, 2); spout(DRIVE, -363, HIP, 2); spout(DRIVE, -366.2, EAVE, 2);

export const TWENTY_FOURTH_SHOPS: Massing = {
  grid: 58.1, baseH: 0, volumes, wallBands, signs, ...HOSPITALITY_SITE.rest,
  doors: [{ u: -349.42, w: -345.3, y: 2.5, width: 2.3, height: 2.3, visual: false }], // under the rear canopy, drawn as glazing above
  slabs: [...slabs, ...HOSPITALITY_SITE.slabs], tubes: [...tubes, ...HOSPITALITY_SITE.tubes], beams: [...beams, ...HOSPITALITY_SITE.beams], ramps: [...ramps, ...HOSPITALITY_SITE.ramps],
};
