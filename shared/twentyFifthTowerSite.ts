import type { Boulder, Fence, FittedBeam, FittedSign, GardenPlant, Massing, Pavement, PavementTone, Ramp, Slab, SlabTone, Stair, Tube } from "./buildingSpecs";
import { rect, run } from "./caterpillarPlaza";
import { arc, clockwise, type Plan } from "./wallBands";

// Ground round the 25th Avenue office tower, grid 58.7: ramp, stairs, planters, plaza and patio on 25th Avenue, the switchback ramp, steps, lawn and
// garage drive on Reidhurst. Read off the 2026 aerial and the street pictures. Street trees are in CONFIG.trees.planted.

type Span = [number, number];
type Point = [number, number, number];
const slabs: Slab[] = [], tubes: Tube[] = [], fences: Fence[] = [], beams: FittedBeam[] = [], signs: FittedSign[] = [], ramps: Ramp[] = [], stairs: Stair[] = [], plants: GardenPlant[] = [];
const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });
const low = (h: number, tone: SlabTone = "infinityStucco", rise?: number): Omit<Slab, "u" | "w" | "turn"> => ({ onGround: true, h, tone, ...(rise !== undefined && { rise }) });
const part = (u: Span, w: Span, y0: number, top: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
const ground = (u: number, w: number, du: number, dw: number, h: number, tone: SlabTone, rise?: number, turn = 0): void => { slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], ...low(h, tone, rise), ...(turn && { turn }) }); };
const plant = (kind: GardenPlant["kind"], u: number, w: number, h: number, r: number, y?: number): void => { plants.push({ kind, u, w, h, r, seed: 700 + plants.length, ...(y !== undefined && { y }) }); };
const pipe = (path: Point[], tone: SlabTone = "catDark", radius = 0.035): void => { for (let i = 1; i < path.length; i++) tubes.push({ from: path[i - 1]!, to: path[i]!, radius, tone }); };
/** Two-bar railing: posts at the points, a top and a middle rail. */
const railing = (path: Point[], height = 0.95): void => {
  for (const f of [1, 0.5]) pipe(path.map(([u, w, y]): Point => [u, w, y + height * f]));
  for (const [u, w, y] of path) pipe([[u, w, y - 0.1], [u, w, y + height]]);
};
const between = ([u0, w0, y0]: Point, [u1, w1, y1]: Point, count: number): Point[] => Array.from({ length: count + 1 }, (_, i) => [u0 + (u1 - u0) * i / count, w0 + (w1 - w0) * i / count, y0 + (y1 - y0) * i / count]);

const pavements: Pavement[] = [
  // 25th Avenue: asphalt out to the real kerb, sidewalk, plaza, entry pad with its dark borders, patio.
  paved(rect(-480.75, -477.25, -315.77, -272.2), "infinityRoad"), paved([[-477.25, -309.4], [-476.75, -310.5], [-476.75, -315.77], [-474.9, -315.77], [-474.9, -272.2], [-477.25, -272.2]], "infinityWalk"),
  paved([[-477.25, -315.77], [-476.75, -315.77], [-476.75, -310.5], [-477.25, -309.4]], "infinityRoad"),
  paved(rect(-474.9, -468.6, -305.9, -294.8), "homewoodWalk"), paved(rect(-474.9, -468.4, -288, -272.2), "homewoodWalk"), paved(rect(-474.9, -468.6, -294.8, -288), "infinityStrip"),
  paved(rect(-474.2, -468.6, -294.2, -293.6), "infinityWalk"), paved(rect(-474.2, -468.6, -293.2, -289.6), "infinityWalk"), paved(rect(-474.2, -468.6, -289.2, -288.6), "infinityWalk"),
  paved(rect(-474.9, -468, -315.77, -305.9), "infinityWalk"), paved(rect(-468, -444.13, -315.8, -315), "sportsplexAsphalt"),
  ...[-303.3, -300.6, -297.7].map((w) => paved(rect(-474.9, -470, w - 0.03, w + 0.03), "homewoodTrim")), paved(rect(-472.4, -472.34, -305.7, -294.8), "homewoodTrim"),
  // Asphalt up to the yard walls, a planted strip under them.
  paved([[-424.3, -311.25], [-444.13, -311.22], [-444.13, -310.4], [-424.3, -310.4]], "mulch"),
  // Reidhurst: asphalt to the kerb, sidewalk with its newer pale slabs, drive, walks, beds.
  paved(rect(-388.15, -385.8, -352.9, -272), "infinityRoad"), paved(rect(-390.35, -388.9, -353.2, -287), "infinityWalk"), ...([[-327.9, -323.3], [-318.7, -315.7]] as Span[]).map(([a, b]) => paved(rect(-390.3, -388.95, a, b), "sportsplexCream")),
  paved([[-395.3, -286.9], [-388.15, -286.9], [-388.15, -272], [-390.4, -272], [-390.4, -278.4], [-395.3, -278.4]], "infinityWalk"),
  paved(rect(-394.5, -390.35, -299.95, -298.4), "infinityStrip"), paved(rect(-394.5, -390.35, -351, -349.8), "infinityWalk"), paved(rect(-393, -390.35, -337.7, -334.2), "sportsplexCream"), paved(rect(-393, -390.35, -334.2, -331.4), "homewoodCourt"),
  paved([...arc(-394.4, -305.05, 1, -90, 90, 14).map(([u, w]): [number, number] => [-394.4 + (u + 394.4) * 2.5, -305.05 + (w + 305.05) * 4.65])], "mulch"),
  paved([[-394.5, -327.4], [-390.4, -327.4], [-390.4, -325.4], [-391.4, -324.6], [-394.5, -324]], "mulch"), paved(rect(-395.4, -390.4, -298.4, -286.9), "leafLitter"), paved(rect(-394.4, -390.6, -353.4, -351), "groundcover"), paved(rect(-395.3, -390.5, -278.4, -272.6), "leafLitter"),
];
slabs.push(...run([[-477.35, -272.2], [-477.35, -309.3], [-476.85, -310.4], [-476.85, -315.77]], 0.18, low(0.14, "infinityWalk"), 6), ...run([[-388.2, -353], [-388.2, -334.4]], 0.18, low(0.14, "infinityWalk"), 6), ...run([[-388.2, -331.2], [-388.2, -287]], 0.18, low(0.14, "infinityWalk"), 6));

// 25th Avenue, north end: a ramp climbs round a quarter-circle planter to the salon door, a stair goes straight up. ---------------------------------
const LANDING = 2.28, WALK = 1.42;
const lane = arc(-468.2, -308.7, 5.55, 182, 265, 9).map(([u, w], i): Point => [u, w, WALK - 0.05 + (LANDING - 0.45 - WALK) * i / 9]);
const pathRamps: Massing["pathRamps"] = [{ points: [...lane, [-468.55, -313.4, 1.9], [-468.8, -312.6, 1.95], [-468.85, -309, LANDING]], width: 1.05, flush: true, tone: "infinityWalk" }];
part([-471.9, -468.6], [-309, -306.1], 0.6, LANDING, "homewoodWalk");
stairs.push({ u: -471.9, w: -307.5, width: 2.7, flip: true, y0: WALK, rise: LANDING - WALK, risers: 6, tread: 0.32, tone: "homewoodWalk", bare: true, landing: 0.1 });
const outer = arc(-468.1, -308.7, 6.2, 181, 270, 10);
slabs.push(...run(outer, 0.26, { y0: 0.4, h: 1.95, tone: "infinityStucco" }), ...run(outer, 0.34, { y0: 2.35, h: 0.1, tone: "zerfossUnit" }));
railing(outer.map(([u, w]): Point => [u, w, 2.4]), 0.45);
// Planter: white battered wall, grey coping, evergreens and tan grass.
const bend = arc(-469.45, -309.1, 3.9, 180, 270, 8), ring: Plan = [...bend, [-469.45, -309.1], bend[0]!];
slabs.push(...run(ring, 0.34, { y0: 0.4, h: 2.35, tone: "infinityStucco" }), ...run(ring, 0.46, { y0: 2.75, h: 0.12, tone: "zerfossUnit" }));
for (let i = 0; i < 4; i++) part([-469.5 - (i + 1) * 0.92, -469.5 - i * 0.92], [-309.2 - Math.sqrt(3.75 ** 2 - (i * 0.92 + 0.6) ** 2), -309.2], 1.5, 2.72, "mulch");
for (const [u, w] of [[-470, -309.9], [-470, -311.1], [-470.9, -310.2]] as const) plant("evergreen", u, w, 1.25, 0.7, 1.25);
for (const [u, w] of [[-471.2, -309.6], [-471.7, -310.4], [-472.4, -309.7], [-471, -311.4]] as const) plant("switchgrass", u, w, 1.1, 0.55, 1.25);
for (const [u, w, r] of [[-470.2, -312.2, 0.45], [-472.4, -310.6, 0.4]] as const) plant("juniper", u, w, 0.35, r, 1.25);
pipe([[-471.7, -308.85, 3.15], [-473.7, -308.85, 2.3], [-474.1, -308.85, 2.3]], "catDark", 0.04); pipe([[-471.7, -306.25, 3.15], [-473.7, -306.25, 2.3]], "catDark", 0.04);
// Wall between the stair and the plaza, its coping running down with the steps; the dark sign slab.
ramps.push({ u: [-473.5, -468.6], w: [-306.1, -305.72], y: [2.35, 3.15], canopyThickness: 1.9, tone: "infinityStucco" }, { u: [-473.55, -468.6], w: [-306.16, -305.66], y: [2.45, 3.25], canopyThickness: 0.1, tone: "zerfossUnit" });
part([-473.45, -471.55], [-306.02, -305.8], 2.3, 3.9, "catDark"); part([-473.35, -471.65], [-305.82, -305.74], 3.05, 3.75, "infinityJoint"); part([-473.4, -471.6], [-305.82, -305.74], 1.6, 2, "bakerWhite");
// Long bed under the grid window: low white wall, brown grasses, a bush at each end.
part([-469.95, -469.7], [-305.7, -296.2], 0.9, 2.12, "infinityStucco"); part([-469.95, -468.6], [-296.45, -296.2], 0.9, 2.12, "infinityStucco"); part([-469.7, -468.6], [-305.7, -296.45], 0.9, 1.95, "mulch");
for (let i = 0; i < 10; i++) for (const [du, dw] of [[-0.12, 0], [0.1, 0.12], [0.1, -0.12], [0, 0.04]] as const) plant("switchgrass", -469.15 + du, -304 + i * 0.63 + dw, 0.95, 0.24, 0.15);
for (const w of [-305, -297.3]) { plant("evergreen", -469.2, w, 1.15, 0.75, 0.15); plant("evergreen", -469.3, w + (w < -300 ? 0.75 : -0.75), 0.85, 0.5, 0.15); }
for (const w of [-303.8, -300.8, -297.8]) tubes.push({ from: [-474.35, w, 1.4], to: [-474.35, w, 2.5], radius: 0.12, tone: "zerfossUnit" }, { from: [-474.35, w, 2.5], to: [-474.35, w, 2.62], radius: 0.13, endRadius: 0.04, tone: "zerfossUnit" });
for (const [u, w] of [[-475.05, -313.35], [-475.45, -312.5]] as const) ground(u, w, u < -475.2 ? 0.8 : 1.6, u < -475.2 ? 0.85 : 0.6, 0.05, "slate"); // vault lids

// Patio south of the entry: black railing planters on two sides, tables, closed umbrellas.
const trough = (u: number, w: number, du: number, dw: number): void => { ground(u, w, du, dw, 0.5, "catDark"); ground(u, w, du - 0.12, dw - 0.12, 0.3, "ivy", 0.48); };
for (let i = 0; i < 5; i++) trough(-474.4, -283.4 + i * 2.27, 0.42, 1.95); for (let i = 0; i < 4; i++) trough(-473.5 + i * 1.62, -286.75, 1.35, 0.42);
fences.push({ points: [[-474.4, -286.7], [-474.4, -272.6]], height: 1.05, pitch: 0.9, tone: "catDark", y: [1.75, 2.02] }, { points: [[-474.4, -286.75], [-468.9, -286.75]], height: 1.05, pitch: 0.9, tone: "catDark", y: [1.75, 1.95] }, { points: [[-474.2, -275], [-472.3, -275], [-471.8, -272.8]], height: 0.95, pitch: 0.6, tone: "catDark", y: 2 });
for (const [u, w] of [[-471, -281.6], [-471.2, -278.9], [-471, -276.6]] as const) {
  ground(u, w, 1.5, 0.95, 0.06, "bakerWhite", 0.72); ground(u, w, 0.9, 0.12, 0.72, "catDark");
  for (const [du, dw] of [[0.45, 0.85], [-0.45, 0.85], [0.45, -0.85], [-0.45, -0.85]] as const) { ground(u + du, w + dw, 0.42, 0.42, 0.06, "catDark", 0.42); ground(u + du, w + dw * 1.24, 0.42, 0.05, 0.5, "catDark", 0.42); ground(u + du, w + dw, 0.08, 0.08, 0.42, "catDark"); }
}
for (const w of [-279, -277.7]) { tubes.push({ from: [-469.2, w, 2.55], to: [-469.2, w, 2.62], radius: 0.42, tone: "bakerWhite" }, { from: [-469.2, w, 1.8], to: [-469.2, w, 2.55], radius: 0.05, tone: "catDark" }); }
for (const [u, w] of [[-471.6, -287.5], [-473.6, -285.9]] as const) { tubes.push({ from: [u, w, 1.75], to: [u, w, 4.3], radius: 0.035, tone: "catDark" }, { from: [u, w, 2.6], to: [u, w, 4.25], radius: 0.2, endRadius: 0.05, tone: "catDark" }); ground(u, w, 0.6, 0.6, 0.1, "catDark"); }

// Reidhurst, north end: three ramp legs beside the wall up to the doors, steps from the brick pad, a black slatted canopy. ----------------------------
const DOOR = 2.95, legs: { u: Span; from: Point; to: Point }[] = [
  { u: [-392.4, -391.45], from: [-391.9, -349.9, 1.62], to: [-391.9, -338.6, 2.05] }, { u: [-393.4, -392.45], from: [-392.9, -339.5, 2.05], to: [-392.9, -348.4, 2.42] }, { u: [-394.4, -393.45], from: [-393.9, -347, 2.42], to: [-393.9, -337.5, DOOR] },
];
for (const { u, from, to } of legs) { const up = from[1] < to[1]; ramps.push({ u, w: up ? [from[1], to[1]] : [to[1], from[1]], y: up ? [from[2], to[2]] : [to[2], from[2]], axis: "w", tone: "infinityWalk" }); }
part([-393.4, -391.45], [-339.5, -337.7], 1, 2.05, "infinityWalk"); part([-394.4, -392.45], [-349.8, -347], 1, 2.42, "infinityWalk"); part([-394.5, -393.1], [-337.7, -327.4], 1, DOOR, "infinityWalk"); part([-393.1, -390.5], [-329.5, -327.4], 1, DOOR, "infinityWalk");
railing(between([-391.4, -349.9, 1.62], [-391.4, -337.8, 2.05], 8)); railing(between([-392.42, -339.4, 2.05], [-392.42, -348.4, 2.42], 6)); railing(between([-393.42, -347, 2.42], [-393.42, -337.6, DOOR], 6)); railing([[-393.4, -349.75, 2.42], [-394.3, -349.75, 2.42]]); railing(between([-391.4, -337.75, 2.05], [-393, -337.75, 2.05], 2));
railing(between([-393.12, -337.5, DOOR], [-393.12, -329.6, DOOR], 5)); railing([[-390.55, -329.4, DOOR], [-390.55, -327.45, DOOR], [-393, -327.45, DOOR]]);
stairs.push({ u: -391.8, w: -329.5, width: 2.5, axis: "w", flip: true, y0: 1.97, rise: DOOR - 1.97, risers: 6, tread: 0.3, tone: "infinityWalk", bare: true, landing: 0.1 });
railing(between([-390.55, -331.4, 1.97], [-390.55, -329.5, DOOR], 2)); railing(between([-393.05, -331.4, 1.97], [-393.05, -329.5, DOOR], 2));
// Glazed doors behind the canopy: the trees hide them, so the division is estimated.
const wall = (w: Span, y0: number, top: number, out: number, tone: SlabTone): void => { slabs.push({ u: [-394.6, -394.6 + out], w, y0, h: top - y0, tone, only: "+u" }); };
wall([-337.8, -327.4], DOOR, 7.3, 0.03, "catDark"); for (let i = 0; i < 6; i++) wall([-337.55 + i * 1.7, -336 + i * 1.7], DOOR + 0.1, i % 3 === 1 ? 5.3 : 7.1, 0.05, i === 4 ? "bakerWhite" : "bakerGlass"); wall([-335.8, -334.3], 5.45, 7.1, 0.05, "bakerGlass"); wall([-330.7, -329.2], 5.45, 7.1, 0.05, "bakerGlass");
for (const u of [-393.2, -394.5]) part([u - 0.07, u + 0.07], [-337.9, -327.2], 7.35, 7.8, "catDark"); for (let i = 0; i <= 19; i++) part([-394.5, -393.2], [-337.85 + i * 0.555, -337.7 + i * 0.555], 7.4, 7.72, "catDark");
for (const w of [-337.8, -332.5, -327.3]) pipe([[-393.2, w, 7.8], [-394.55, w, 8.5]], "catDark", 0.03);
// Yellow and black shrubs by the pad, the big round evergreen, grasses at the gym pane, junipers in the corner bed.
plant("evergreen", -392.4, -326.2, 2.3, 1.25); plant("evergreen", -392.8, -327.0, 1.3, 0.7); for (const [u, w] of [[-392.6, -336.6], [-392.7, -334.9]] as const) plant("abelia", u, w, 0.9, 0.6);
for (const [u, w] of [[-393.7, -308.6], [-393.7, -307.3]] as const) for (const [du, dw] of [[-0.2, -0.2], [0.2, 0.2], [0, 0.3], [0.1, -0.3], [-0.1, 0]] as const) plant("sedge", u + du, w + dw, 1.35, 0.9); plant("evergreen", -393.8, -310.1, 1, 0.35);
for (const [u, w] of [[-391.4, -352.8], [-392.3, -352], [-393.2, -352.7], [-394, -351.9], [-391.3, -351.6]] as const) plant("juniper", u, w, 0.45, 0.65);
const boulders: Boulder[] = [[-393.3, -306.2, 0.6, 0.42], [-393, -305.3, 0.5, 0.36], [-393.7, -305.5, 0.55, 0.32]].map(([u, w, r, h], i) => ({ u: u!, w: w!, size: [r!, h!, r! * 0.85], turn: 40 * i, kind: "limestone", seed: 31 + i }));
ground(-394.1, -306.8, 0.8, 1.9, 0.12, "infinityStrip"); ground(-390.85, -322.3, 0.75, 0.9, 0.06, "infinityStrip"); // pad, vault lid
// Drive: raised divider, bollards.
slabs.push({ u: [-394.6, -391.7], w: [-282.95, -282.45], ...low(0.28, "calhounOlive") }, { u: [-394.6, -391.7], w: [-282.75, -282.6], ...low(0.33, "catYellow") }); for (const w of [-286.95, -282.7, -278.3]) tubes.push({ from: [-394.4, w, 2.4], to: [-394.4, w, 3.6], radius: 0.09, tone: "catYellow" });
// Poles: two timber wire poles, one with a street lamp, and slim parking signs along the sidewalk.
for (const [w, tall] of [[-334.7, 9.5], [-292.2, 11]] as const) { tubes.push({ from: [-388.55, w, 1.6], to: [-388.55, w, tall], radius: 0.15, endRadius: 0.1, tone: "bakerRoof" }); beams.push({ from: [-388.55, w - 0.9, tall - 0.5], to: [-388.55, w + 0.9, tall - 0.5], width: 0.1, depth: 0.12, tone: "bakerRoof" }); }
pipe([[-388.5, -334.7, 8.2], [-386.5, -334.7, 8.6]], "bakerMetal", 0.05); part([-386.6, -386], [-334.82, -334.58], 8.52, 8.68, "bakerMetal"); tubes.push({ from: [-388.3, -291.8, 8], to: [-388.3, -291.8, 9], radius: 0.24, tone: "zerfossUnit" });
for (const [u, w, tone] of [[-389.05, -348.5, "bakerWhite"], [-389.05, -342, "bakerWhite"], [-389.1, -334, "bakerWhite"], [-389.05, -320.7, "bakerWhite"], [-389.05, -301, "bakerWhite"], [-388.85, -288.6, "catYellow"]] as const) { ground(u, w, 0.06, 0.06, 2.3, "catDark"); ground(u + 0.05, w, 0.03, 0.34, 0.5, tone, 1.75); }
ground(-389, -301, 0.04, 0.42, 0.6, "signBlue", 0.95); signs.push({ axis: "u", u: -388.95, w: -301, y0: 3.3, width: 0.4, height: 0.28, text: "PAY TO PARK", bg: "transparent", fg: "#f0d72e" });

export const TOWER_SITE = { slabs, tubes, fences, beams, signs, ramps, rest: { boulders, pavements, pathRamps, stairs, plants } satisfies Partial<Massing> };
