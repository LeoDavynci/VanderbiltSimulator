import type { Slab, SlabTone, Volume } from "./buildingSpecs";
import { addOpening, carvedBlock, onWall, pane, quad, roundPost, type Wall, type WindowCuts } from "./garlandKit";

// Garland Hall's 2025 addition, south to north: a brick pavilion, a narrow dark joint, the red panel wing over a glazed ground
// floor, and a glass north end. Plan from the October 2025 Google Earth top-downs (data/reference/garland-garden/SURVEY.md);
// heights solved from the user's video (f40/021) against the lidar height of the historic wing, about 0.4 m either way.
// Heights are above the building base, which lies near the north end: the terrace at the pavilion stands about 3.8 m above it.
export const SOUTH = -196, PAVILION_N = -186.5, RED_S = -185.1, RED_N = -152.1, NORTH = -150;
export const EAST = 157, JOINT_W = 146, OLD_E = 142.6; // OLD_E: east wall of the old south wing, beside the glazed joint
export const GROUND = 3.95, RED_TOP = 19.6, GLASS_TOP = 20.1, PAVILION_TOP = 19.8, TOWER_TOP = 20.5, WHITE_TOP = 23.1, JOINT_TOP = 18.7;
export const FLOOR = 4.7; // storey height of the red wing, counted in panel courses

const slabs: Slab[] = [];
const cuts: WindowCuts = [];
const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone, turn?: number): Slab =>
  turn === undefined ? { u, w, y0, h, tone } : { u, w, y0, h, tone, turn };
const south: Wall = { axis: "u", at: SOUTH, out: -1 }, east: Wall = { axis: "w", at: EAST, out: 1 };

// ---- South pavilion ----------------------------------------------------------------------------------------------------------
const BRICK = "brick_garland_pavilion";
const BASE_TOP = 4.95; // cream ashlar: about 1.1 m over the terrace, 2 m at the falling south-east corner
const SLOT = { y: 5.1, height: 7.2, width: 0.62, pitch: 0.92 }, UPPER = { y: 14.05, height: 2.65 };
const pier = (wall: Wall, along: [number, number], depth: [number, number], y0: number, top: number): void => {
  slabs.push(onWall(wall, along, depth, y0, top - y0, { facade: BRICK }));
};
const bay = (wall: Wall, c: number, pitch: number): void => {
  for (const d of [-pitch, 0, pitch]) {
    // Tall slots: two uneven lights and two pairs of transoms. Upper windows: small panes across the head and the foot.
    addOpening(slabs, cuts, wall, { c: c + d, y: SLOT.y, width: SLOT.width, height: SLOT.height, depth: 0.2, reveal: "garlandGableBrick",
      frame: 0.06, bar: 0.065, posts: [0.4], bars: [0.02, 0.33, 0.61], glass: "garlandDarkGlass", clear: 0.8, calm: 0.6 });
    addOpening(slabs, cuts, wall, { c: c + d, y: UPPER.y, width: SLOT.width + 0.06, height: UPPER.height, depth: 0.16, reveal: "garlandGableBrick",
      frame: 0.06, bar: 0.065, posts: [0.52], bars: [0.24, 0.8, 0.9], glass: "garlandDarkGlass", clear: 0.8, calm: 0.6,
      sill: { tone: "garlandCarved", over: 0.08, out: 0.09, h: 0.12 } });
  }
  const reach = pitch + SLOT.width / 2 + 0.16;
  slabs.push(onWall(wall, [c - reach, c + reach], [-0.2, 0.14], BASE_TOP, 0.15, { tone: "garlandCarved" })); // long sill under the slots
};
bay(south, 149.8, SLOT.pitch);
bay(south, 153.62, SLOT.pitch);
bay(east, -191.55, 0.98);
// South face: a taller west corner with a buttress that stops under a carved block, a proud pier between the bays, and a shallow
// pilaster at the south-east corner with its own block.
pier(south, [JOINT_W, 148.1], [0, 0.12], BASE_TOP, TOWER_TOP);
pier(south, [JOINT_W + 0.05, 147.35], [0.12, 0.75], BASE_TOP - 0.3, 16.1);
pier(south, [151.1, 152.05], [0, 0.22], BASE_TOP, TOWER_TOP);
pier(south, [155.55, EAST + 0.12], [0, 0.1], BASE_TOP, 16.1);
slabs.push(...carvedBlock(south, [JOINT_W, 147.4], 0.8, 16.1, 1.15), ...carvedBlock(south, [155.6, EAST + 0.05], 0.12, 16.1, 1.15));
slabs.push(...carvedBlock(east, [SOUTH - 0.05, -194.75], 0.14, 16.1, 1.15).slice(0, 7)); // the same block round the corner
// East return: the corner, the window bay, then two piers stepping out toward the joint.
pier(east, [SOUTH, -194.2], [0, 0.12], BASE_TOP, PAVILION_TOP);
pier(east, [-189, -187.95], [0, 0.25], BASE_TOP, TOWER_TOP);
pier(east, [-187.95, PAVILION_N], [0, 0.5], BASE_TOP, TOWER_TOP);
// Ashlar base with a smooth cap, wrapping the piers.
const base = (wall: Wall, along: [number, number], out: number): void => {
  slabs.push(onWall(wall, along, [0, out], 0, BASE_TOP, { facade: "stone_garland" }));
  slabs.push(onWall(wall, along, [0, out + 0.015], BASE_TOP - 0.02, 0.05, { tone: "garlandCarved" }));
};
base(south, [JOINT_W, EAST + 0.2], 0.2);
base(south, [JOINT_W, 147.42], 0.84);
base(east, [SOUTH - 0.2, PAVILION_N], 0.2);
base(east, [-189.05, PAVILION_N], 0.56);
for (const along of [[-188.85, -188.05], [-187.85, -186.6]] as [number, number][]) { // sloped stone feet of the two piers
  slabs.push(onWall(east, along, [0.25, 0.6], BASE_TOP, 0.12, { tone: "garlandCarved" }));
}
// Stone copings, higher over the corner and the pier, so the parapet steps.
const cope = (wall: Wall, along: [number, number], out: number, y: number): void => {
  slabs.push(onWall(wall, along, [-0.4, out + 0.06], y, 0.18, { tone: "garlandCarved" }));
};
cope(south, [148.1, 151.1], 0, PAVILION_TOP);
cope(south, [152.05, EAST + 0.1], 0, PAVILION_TOP);
cope(east, [SOUTH, -189], 0.12, PAVILION_TOP);
for (const [wall, along, out] of [[south, [JOINT_W, 148.1], 0.12], [south, [151.1, 152.05], 0.22], [east, [-189, -187.95], 0.25], [east, [-187.95, PAVILION_N], 0.5]] as [Wall, [number, number], number][]) {
  slabs.push(onWall(wall, along, [-0.4, 0], PAVILION_TOP, TOWER_TOP - PAVILION_TOP, { facade: BRICK }));
  cope(wall, along, out, TOWER_TOP);
}

// ---- Glazed joint on the south face, between the old wing and the pavilion ---------------------------------------------------
const joint: Wall = { axis: "u", at: SOUTH + 1.2, out: -1 };
const JOINT_ROWS = [3.4, 6.05, 7.15, 10.95, 11.95, 16.7, 17.75, JOINT_TOP];
const JOINT_LIGHTS = [OLD_E + 0.05, 144.25, 145.85];
for (let j = 1; j < JOINT_ROWS.length; j++) for (let i = 1; i < JOINT_LIGHTS.length; i++) {
  const y0 = JOINT_ROWS[j - 1]!, h = JOINT_ROWS[j]! - y0;
  slabs.push(pane(joint, [JOINT_LIGHTS[i - 1]!, JOINT_LIGHTS[i]!], 0, y0, h, h < 1.2 ? "garlandGreen" : "garlandDarkGlass", h < 1.2 ? 0.4 : 0.3, 0.7));
}
for (const w of JOINT_LIGHTS) slabs.push(onWall(joint, [w - 0.045, w + 0.045], [-0.08, 0.06], 3.4, JOINT_TOP - 3.4, { tone: "garlandBlack" }));
for (const y of JOINT_ROWS.slice(1)) slabs.push(onWall(joint, [OLD_E, JOINT_W], [-0.08, 0.05], y - 0.05, 0.1, { tone: "garlandBlack" }));
slabs.push(...roundPost(SOUTH + 1.95, 143.55, 0.27, 3.4, JOINT_TOP - 3.4, "garlandGreen"));
for (const y of [6.45, 11.3, 17.05]) { // floor edges with a lit ceiling under each
  slabs.push(onWall(joint, [OLD_E, JOINT_W], [-2.2, -1.1], y, 0.4, { tone: "garlandLobby" }));
  slabs.push(onWall(joint, [144.4, 145.7], [-1.9, -1.2], y - 0.06, 0.04, { tone: "garlandGlow" }));
}
{ // double door at the foot, on the terrace
  const y = 3.72, top = 6.0;
  for (const [a, b] of [[144.32, 145.05], [145.09, 145.82]] as const) {
    slabs.push(quad(joint, [a, b], 0.055, y, top - y, "garlandBlack"));
    slabs.push(pane(joint, [a + 0.12, b - 0.12], 0.07, y + 0.25, top - y - 0.4, "garlandDarkGlass", 0.8, 0.2));
  }
  for (const w of [144.98, 145.16]) slabs.push(onWall(joint, [w - 0.015, w + 0.015], [0.08, 0.13], y + 0.85, 0.5, { tone: "garlandMetal" }));
  slabs.push(onWall(joint, [144.2, JOINT_W], [0, 1.0], y - 0.2, 0.16, { tone: "patio" })); // threshold
}

// ---- Red panel wing ----------------------------------------------------------------------------------------------------------
// Ten window groups in three rows: pairs, with a single in the sixth and tenth. Openings are 0.35 m deep in black linings, which is
// what reads as a black panel beside the glass from an angle. Panels run in long courses with fine dark joints; heavier joints run
// up both edges of every group.
const RED_GROUPS = [2, 2, 2, 2, 2, 1, 2, 2, 2, 1];
const RED_COURSE = FLOOR / 10, RED_WIN = { width: 0.88, height: 6 * RED_COURSE, mullion: 0.22 }, RED_SILLS = [0, 1, 2].map((i) => 5.2 + i * FLOOR);
const RED_FROM = -181.5, RED_TO = RED_N - 1.25;
const widthOf = (count: number): number => count * RED_WIN.width + (count - 1) * RED_WIN.mullion;
const RED_GAP = (RED_TO - RED_FROM - RED_GROUPS.reduce((a, n) => a + widthOf(n), 0)) / (RED_GROUPS.length - 1);
export const redGroups = RED_GROUPS.map((count, i) => {
  const from = RED_FROM + RED_GROUPS.slice(0, i).reduce((a, n) => a + widthOf(n) + RED_GAP, 0);
  return { from, to: from + widthOf(count), count };
});
const STRIP = 0.05; // spandrels and mullions of a group stand this far proud of the field panels
for (const { from, to, count } of redGroups) {
  RED_SILLS.forEach((y, row) => {
    for (let k = 0; k < count; k++) {
      addOpening(slabs, cuts, east, { c: from + RED_WIN.width / 2 + k * (RED_WIN.width + RED_WIN.mullion), y, width: RED_WIN.width, height: RED_WIN.height,
        depth: 0.35, reveal: "garlandBlack", frame: 0.045, glass: "garlandDarkGlass", clear: 0.85, calm: 0.45 });
    }
    if (count === 2) slabs.push(onWall(east, [from + RED_WIN.width + 0.02, from + RED_WIN.width + RED_WIN.mullion - 0.02], [-0.02, STRIP - 0.02], y, RED_WIN.height, { tone: "garlandMaroon" }));
    if (row < 2) slabs.push(onWall(east, [from + 0.05, to - 0.05], [-0.02, STRIP - 0.02], y + RED_WIN.height, FLOOR - RED_WIN.height - 0.02, { tone: "garlandMaroon" }));
    slabs.push(onWall(east, [from - 0.02, to + 0.02], [-0.02, STRIP], y - 0.05, 0.03, { tone: "garlandBlack" })); // metal sill edge
  });
  for (const u of [from - 0.025, to + 0.025]) slabs.push(quad(east, [u - 0.03, u + 0.03], 0.02, RED_SILLS[0]!, RED_SILLS[2]! + RED_WIN.height - RED_SILLS[0]!, "garlandBlack"));
  for (const u of [from, to]) slabs.push(quad(east, [u - 0.012, u + 0.012], 0.012, GROUND, RED_SILLS[0]! - GROUND, "garlandMaroonDeep"));
}
const courses: number[] = [];
for (let k = 1; k < 3; k++) courses.push(GROUND + (RED_SILLS[0]! - GROUND) * k / 3);
for (let y = RED_SILLS[0]!; y < RED_TOP - 0.2; y += RED_COURSE) courses.push(y);
courses.forEach((y, i) => {
  const inWindows = RED_SILLS.some((s) => y > s + 0.02 && y < s + RED_WIN.height - 0.02);
  const between = y > RED_SILLS[0]! && y < RED_SILLS[2]! + RED_WIN.height - 0.02;
  const line = (a: number, b: number, d: number): void => { slabs.push(quad(east, [a, b], d, y - 0.012, 0.024, "garlandMaroonDeep")); };
  if (!between) line(RED_S, RED_N, 0.012);
  else {
    [RED_S, ...redGroups.map((g) => g.to)].forEach((a, k) => line(a, redGroups[k]?.from ?? RED_N, 0.012));
    for (const g of redGroups) {
      if (!inWindows) line(g.from + 0.05, g.to - 0.05, STRIP + 0.012);
      else if (g.count === 2) line(g.from + RED_WIN.width + 0.02, g.to - RED_WIN.width - 0.02, STRIP + 0.012);
    }
  }
  // Butt joints: staggered course by course above the top windows and on the two plain ends.
  const top = Math.min(RED_TOP, y + RED_COURSE);
  if (y >= RED_SILLS[2]! + RED_WIN.height - 0.02) {
    redGroups.forEach((g, k) => { if ((k + i) % 2 === 0) slabs.push(quad(east, [(g.from + g.to) / 2 - 0.012, (g.from + g.to) / 2 + 0.012], 0.012, y, top - y, "garlandMaroonDeep")); });
  } else if (i % 3 === 0) slabs.push(quad(east, [RED_S + 1.8 - 0.012, RED_S + 1.8 + 0.012], 0.012, y, top - y, "garlandMaroonDeep"));
  slabs.push(quad({ axis: "u", at: RED_S, out: -1 }, [EAST - 0.6, EAST], 0.012, y - 0.012, 0.024, "garlandMaroonDeep")); // the narrow south end
});
slabs.push(box([RED_S, RED_N], [EAST - 0.25, EAST + 0.05], RED_TOP, 0.12, "garlandMetal")); // thin metal cap
slabs.push(box([RED_S, NORTH], [140.92, 141], 17.1, RED_TOP - 17.1, "white")); // the west face over the slate eave is pale panel (h315)

// ---- Ground floor glass under the red wing: near black, with the room behind it ----------------------------------------------
const GROUND_FACE = EAST - 0.45, ROOM = 2.1; // the panels oversail the glass by about 0.45 m
export const ROOM_BACK = GROUND_FACE - ROOM;
const ground: Wall = { axis: "w", at: GROUND_FACE, out: 1 };
const DOOR: [number, number] = [-153.2, RED_N];
slabs.push(box([RED_S, RED_N], [ROOM_BACK, EAST - 0.03], GROUND - 0.09, 0.05, "garlandBlack")); // dark underside of the overhang
// Panes run wide, wide, narrow from the door southward (f40/100, 075).
const mullions = [DOOR[0]];
for (let k = 0; mullions.at(-1)! > RED_S + 1.2; k++) mullions.push(mullions.at(-1)! - (k % 3 === 2 ? 0.85 : 1.6));
mullions[mullions.length - 1] = RED_S;
mullions.forEach((u, k) => {
  slabs.push(onWall(ground, [u - 0.045, u + 0.045], [-0.08, 0.07], 0, GROUND - 0.04, { tone: "garlandBlack" }));
  const next = mullions[k + 1];
  if (next !== undefined) slabs.push(pane(ground, [next, u], 0, 0, GROUND - 0.04, "garlandInside", 0.55, 0.65));
});
slabs.push(onWall(ground, [RED_S, RED_N], [-0.08, 0.07], GROUND - 0.2, 0.14, { tone: "garlandBlack" }));
// The lidar ground still slopes through the room, so a dark floor steps down with it.
for (let u = RED_S; u < RED_N; u += 3) slabs.push(box([u, Math.min(u + 3, RED_N)], [ROOM_BACK, GROUND_FACE - 0.02], 0, 0.75 + (-154 - u) * 0.062, "garlandInside"));
for (let u = -183; u < RED_N; u += 7.4) slabs.push(...roundPost(u, GROUND_FACE - 0.75, 0.3, 0, GROUND, "garlandGreen"));
for (let u = -183.4, k = 0; u < -155; u += 3.1, k++) { // warm light lines and a few pendants
  slabs.push(box([u, u + 2.2], [GROUND_FACE - 1.0 - (k % 2) * 0.6, GROUND_FACE - 0.96 - (k % 2) * 0.6], GROUND - 0.5 - (k % 3) * 0.18, 0.035, "garlandGlow"));
  if (k % 2) slabs.push(box([u - 0.4, u - 0.32], [GROUND_FACE - 1.3, GROUND_FACE - 1.22], GROUND - 1.25, 0.22, "white"));
}
{ // glass door in a black frame, with its transom, under the north end of the panels
  const [a, b] = DOOR, y = 0.1, head = 2.45;
  slabs.push(quad(ground, [a, b], 0.02, 0, GROUND - 0.05, "garlandBlack"));
  slabs.push(quad(ground, [a + 0.09, b - 0.09], 0.032, head + 0.12, GROUND - head - 0.32, "garlandInside"), pane(ground, [a + 0.09, b - 0.09], 0.045, head + 0.12, GROUND - head - 0.32, "garlandDarkGlass", 0.75, 0.3));
  slabs.push(quad(ground, [a + 0.19, b - 0.19], 0.032, y + 0.3, head - y - 0.45, "garlandInside"), pane(ground, [a + 0.19, b - 0.19], 0.045, y + 0.3, head - y - 0.45, "garlandDarkGlass", 0.75, 0.3));
  slabs.push(onWall(ground, [a, b], [0, 0.09], head, 0.1, { tone: "garlandBlack" }));
  slabs.push(onWall(ground, [b - 0.17, b - 0.14], [0.05, 0.12], y + 0.85, 0.55, { tone: "garlandMetal" }));
}

// ---- Glass north end ---------------------------------------------------------------------------------------------------------
// The main plane runs from the corner to w 145.6. Beside the old wing it steps back 0.9 m, with the lobby doors at its foot (f40/116, 119).
export const STEP_W = 145.6, STEP_BACK = 0.9;
const north: Wall = { axis: "u", at: NORTH, out: 1 }, recess: Wall = { axis: "u", at: NORTH - STEP_BACK, out: 1 };
const cheek: Wall = { axis: "w", at: STEP_W, out: -1 }, under: Wall = { axis: "u", at: RED_N, out: -1 };
// Each floor has a tall pane and a short one over the slab edge.
const GLASS_ROWS = [0.12, GROUND - 0.05, 4.8, 8.65, 9.5, 13.35, 14.2, 18.05, 18.9, GLASS_TOP];
const curtain = (wall: Wall, from: number, to: number, count: number, seed: number, corner?: number): void => { // no upright at the glass to glass corner
  const step = (to - from) / count;
  for (let i = 0; i < count; i++) for (let j = 1; j < GLASS_ROWS.length; j++) {
    const y0 = GLASS_ROWS[j - 1]!, h = GLASS_ROWS[j]! - y0, short = h < 1, low = j < 3;
    const tint = (i * 7 + j * 5 + seed) % 5; // panes differ a little, as real ones do
    slabs.push(pane(wall, [from + i * step, from + (i + 1) * step], 0, y0, h, low || tint > 2 ? "garlandDarkGlass" : "garlandPane",
      short ? 0.9 : low ? 0.62 : 0.8, low ? 0.7 : wall === recess ? 0.6 : j < 6 ? 0.5 : 0.3));
  }
  for (let i = 0; i <= count; i++) if (from + i * step !== corner) slabs.push(onWall(wall, [from + i * step - 0.02, from + i * step + 0.02], [-0.1, 0.03], 0.1, GLASS_TOP - 0.1, { tone: "garlandBlack" }));
  for (const y of GLASS_ROWS) slabs.push(onWall(wall, [from, to], [-0.1, 0.05], y - 0.035, 0.07, { tone: "garlandBlack" }));
};
curtain(north, STEP_W, EAST, 8, 0, EAST);
curtain(east, RED_N, NORTH, 2, 3, NORTH);
curtain(recess, 141, STEP_W, 4, 1);
slabs.push(pane(cheek, [NORTH - STEP_BACK, NORTH], 0, 0.1, GLASS_TOP - 0.1, "garlandDarkGlass", 0.8, 0.3), pane(under, [GROUND_FACE, EAST], 0, 0.1, GROUND - 0.1, "garlandDarkGlass", 0.6, 0.3));
slabs.push(box([NORTH - 0.03, NORTH], [EAST - 0.03, EAST], 0.1, GLASS_TOP - 0.1, "garlandDarkGlass")); // corner joint
slabs.push(box([RED_N - 0.03, RED_N + 0.03], [GROUND_FACE, EAST + 0.03], 0, GLASS_TOP, "garlandBlack"));
slabs.push(box([RED_N, NORTH - 0.05], [150, EAST - 0.05], 0, 0.45, "garlandInside"), box([RED_N, NORTH - STEP_BACK - 0.05], [141, 150], 0, 0.95, "garlandInside"), box([NORTH - STEP_BACK - 0.05, NORTH - 0.05], [STEP_W, 150], 0, 0.8, "garlandInside"));
// Rooms behind the glass: floor slabs with a warm light line and spots under each, and green round columns.
for (const y of [4.05, 8.75, 13.45, 18.15]) {
  slabs.push(box([RED_N + 0.1, NORTH - 0.95], [141.1, EAST - 0.35], y, 0.6, "garlandLobby"));
  slabs.push(box([RED_N + 0.9, RED_N + 0.94], [146.5, 155.8], y - 0.1, 0.05, "garlandGlow"));
  for (let w = 146.4; w < EAST - 0.5; w += 1.44) slabs.push(box([NORTH - 1.35, NORTH - 1.23], [w - 0.06, w + 0.06], y - 0.04, 0.03, "garlandGlow"));
}
for (const w of [147.6, 151.9, 155.9]) slabs.push(...roundPost(NORTH - 0.8, w, 0.28, 0, GLASS_TOP - 0.3, "garlandGreen"));
{ // lobby doors in the recess, facing the plaza, under a thin canopy edge
  const y = 0.85, head = 3.1;
  slabs.push(quad(recess, [142.15, 144.45], 0.05, 0, head + 0.12, "garlandBlack"));
  for (const [a, b] of [[142.25, 143.27], [143.33, 144.35]] as const) {
    slabs.push(quad(recess, [a + 0.1, b - 0.1], 0.062, y + 0.25, head - y - 0.4, "garlandInside"), pane(recess, [a + 0.1, b - 0.1], 0.078, y + 0.25, head - y - 0.4, "garlandDarkGlass", 0.75, 0.25));
    const pull = a < 143 ? b - 0.05 : a + 0.05;
    slabs.push(onWall(recess, [pull - 0.015, pull + 0.015], [0.08, 0.14], y + 0.8, 0.6, { tone: "garlandMetal" }));
  }
  slabs.push(onWall(recess, [141.6, 145], [0.1, 0.55], GROUND - 0.12, 0.08, { tone: "garlandBlack" }));
}
slabs.push(box([NORTH - 0.02, NORTH + 0.05], [STEP_W, EAST], 0, 0.14, "garlandCarved")); // pale base under the glass

// ---- Roof --------------------------------------------------------------------------------------------------------------------
export const WHITE_U: [number, number] = [-187, NORTH - 1.2], WHITE_W: [number, number] = [147, 154.5]; // set back 2.5 m from the east face
const WHITE_NORTH: [number, number] = [-153, NORTH - 1.2], WHITE_NORTH_W0 = 143.8;
const MECH_TOP = RED_TOP + 2.5; // screened mechanical box, estimate
const PANELS = { u: NORTH - 1.2, w0: 141.5 };
for (let w = 142.2; w < WHITE_W[1]; w += 1.5) slabs.push(box([PANELS.u, PANELS.u + 0.03], [w - 0.025, w + 0.025], GLASS_TOP, WHITE_TOP - GLASS_TOP, "towerConcrete"));
slabs.push(box([PANELS.u, PANELS.u + 0.03], [PANELS.w0, WHITE_W[1]], (GLASS_TOP + WHITE_TOP) / 2, 0.04, "towerConcrete"));
slabs.push(box([PANELS.u - 0.1, PANELS.u + 0.08], [PANELS.w0, WHITE_W[1]], WHITE_TOP - 0.15, 0.2, "towerConcrete"));
// Three square openings and downpipes on the east face of the white storey (h270, h315, ge-ne), estimates.
for (const [u, width, height] of [[-176.5, 1.6, 1.7], [-165, 2.4, 2.0], [-153.2, 1.0, 2.0]] as const) {
  slabs.push(box([u - width / 2 - 0.07, u + width / 2 + 0.07], [WHITE_W[1], WHITE_W[1] + 0.04], 20.43, height + 0.14, "iron"));
  slabs.push(box([u - width / 2, u + width / 2], [WHITE_W[1], WHITE_W[1] + 0.06], 20.5, height, "towerGlassPale"));
}
for (const u of [-180.3, -168.2, -156.2]) slabs.push(box([u - 0.08, u + 0.08], [WHITE_W[1], WHITE_W[1] + 0.12], RED_TOP, WHITE_TOP - RED_TOP - 0.2, "iron"));
for (const [u, w] of [[WHITE_U, [WHITE_W[1] - 0.25, WHITE_W[1]]], [WHITE_U, [WHITE_W[0], WHITE_W[0] + 0.25]],
  [[WHITE_U[0], WHITE_U[0] + 0.25], WHITE_W]] as [[number, number], [number, number]][]) slabs.push(box(u, w, WHITE_TOP, 0.35, "white"));
slabs.push(box([-186, -152.2], [WHITE_W[0] + 1.5, WHITE_W[1] - 1], WHITE_TOP, 0.6, "white")); // raised strip of roof membrane (earth-topdown)
// Four skylights between the slate hip and the white storey (gt-mid, earth-topdown).
for (const c of [-158.8, -166.4, -170.4, -177.4]) {
  const u: [number, number] = [c - 1.8, c + 1.8], w: [number, number] = [142.3, 146.9];
  slabs.push(box(u, w, RED_TOP, 0.25, "white"));
  slabs.push(box([u[0] + 0.12, u[1] - 0.12], [w[0] + 0.12, w[1] - 0.12], RED_TOP + 0.25, 0.55, "garlandGlass"));
  for (let k = 1; k < 4; k++) {
    const r = u[0] + (u[1] - u[0]) * k / 4;
    slabs.push(box([r - 0.05, r + 0.05], [w[0] + 0.1, w[1] - 0.1], RED_TOP + 0.25, 0.6, "iron"));
  }
}

const flat = (u: Volume["u"], w: Volume["w"], eave: number, extra: Partial<Volume> = {}): Volume => ({ u, w, eave, roof: "flat", ...extra });
export const GARLAND_ADDITION = {
  slabs, windowCuts: cuts,
  volumes: [
    flat([SOUTH, PAVILION_N], [JOINT_W, EAST], PAVILION_TOP, { y0: 0, facade: BRICK, blankFacade: BRICK, floors: 4, roofColor: "membrane" }),
    // Solid backs of the glazed parts. The glass itself collides, so the building stays shut.
    flat([SOUTH + 3.4, RED_S], [141, JOINT_W], JOINT_TOP, { solidWall: "garlandInside", roofColor: "membrane" }),
    flat([SOUTH + 1.1, SOUTH + 3.4], [OLD_E, JOINT_W], JOINT_TOP + 0.15, { y0: JOINT_TOP, solidWall: "garlandBlack", roofColor: "membrane" }),
    flat([PAVILION_N, RED_S], [JOINT_W, EAST - 0.5], RED_TOP - 0.2, { solidWall: "garlandBlack", roofColor: "membrane" }),
    flat([RED_S, RED_N], [141, ROOM_BACK], GROUND, { solidWall: "garlandInside" }),
    flat([RED_S, RED_N], [141, EAST], RED_TOP, { y0: GROUND, solidWall: "garlandMaroon", roofColor: "membrane" }),
    flat([RED_N, RED_N + 0.08], [141, EAST - 0.1], GLASS_TOP - 0.3, { solidWall: "garlandLobby" }), // back wall of the glass end, over the panels' north side
    flat([RED_N, NORTH], [STEP_W, EAST], GLASS_TOP, { y0: GLASS_TOP - 0.28, solidWall: "garlandBlack", roofColor: "membrane" }),
    flat([RED_N, NORTH - STEP_BACK], [141, STEP_W], GLASS_TOP, { y0: GLASS_TOP - 0.28, solidWall: "garlandBlack", roofColor: "membrane" }),
    // White and grey panel top storey, with the lower mechanical box toward the slate.
    flat(WHITE_U, WHITE_W, WHITE_TOP, { y0: RED_TOP, solidWall: "white", roofColor: "membrane" }),
    flat(WHITE_NORTH, [WHITE_NORTH_W0, WHITE_W[0]], WHITE_TOP, { y0: RED_TOP, solidWall: "white", roofColor: "membrane" }),
    flat(WHITE_NORTH, [PANELS.w0, WHITE_NORTH_W0], MECH_TOP, { y0: RED_TOP, solidWall: "white", roofColor: "membrane" }),
    flat([PANELS.u - 1, PANELS.u], [PANELS.w0, WHITE_W[1]], WHITE_TOP, { y0: GLASS_TOP, solidWall: "garlandMetal", roofColor: "membrane" }),
  ] satisfies Volume[],
};
