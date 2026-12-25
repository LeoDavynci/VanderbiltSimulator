// K1 Speed Nashville inside: the shell, roof, lamps and columns, the painted concrete, the infield, the pit and the start gantry.
// The barriers are in k1Barriers.ts, the lobby and the signs in k1Lobby.ts. Built in local hall meters, moved to K1_HALL at the end.
import { K1_GRID_SLOTS, K1_HALL, K1_LAP_M, K1_LOBBY, k1At, k1Grid, k1Project, k1World } from "../../shared/k1Track";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBox, addCylinder, addDome, seeded } from "./buildingParts";
import { addWorldBeam } from "./interiorParts";
import { addBarrierColliders, addBarriers, addKerbs, addSprings, clearOfTrack, frustum, K1_EDGE, tube, type Side } from "./k1Barriers";
import { addLobby, buildGateDoor, paintPrints, PRINT_AT, screenPanel, sign, type LobbyMeshes, type PrintName } from "./k1Lobby";
import type { LiveScreen } from "./liveScreen";
import type { PlanInteriorBuild } from "./planInterior";

const K = CONFIG.k1Hall, C = K.colors, { halfX: HX, halfZ: HZ, height: TOP } = K1_HALL;
type Rgba = readonly number[];
type P2 = readonly [number, number];
const N = 0, E = Math.PI / 2, S = Math.PI, W = -Math.PI / 2, WHITE: Rgba = [1, 1, 1, 1];

/** A point beside the track, with the direction of the lap there. */
const beside = (s: number, side: number): { x: number; z: number; yaw: number } => k1At(s, side);

export const K1_COLUMNS: readonly P2[] = Array.from({ length: K.columns.nx * K.columns.nz }, (_, i): P2 => [K.columns.x0 + (i % K.columns.nx) * K.columns.stepX, K.columns.z0 + Math.floor(i / K.columns.nx) * K.columns.stepZ])
  .filter(([x, z]) => clearOfTrack(x, z) > K.columns.clear);
const LAMPS: readonly P2[] = Array.from({ length: K.lamps.nx * K.lamps.nz }, (_, i): P2 => [-HX + ((i % K.lamps.nx) + 0.5) * (2 * HX / K.lamps.nx), -HZ + (Math.floor(i / K.lamps.nx) + 0.5) * (2 * HZ / K.lamps.nz)]);

/** The five start lamps, left to right as the grid sees them: the middle of each lens, world x/z and height. */
export const K1_LAMPS: readonly { x: number; y: number; z: number }[] = Array.from({ length: 5 }, (_, i) => {
  const p = k1World(k1At(K.gantry.s, (i - 2) * K.gantry.lampGap));
  return { x: p.x, y: K1_HALL.y + K.gantry.lampY, z: p.z };
});

const PIT = { from: 264.4, to: 283 }; // meters round the lap, in the corner outside the grid
/** Where karts not in the race stand: two rows with the chargers between them, less the bay a column stands in. World x/z. */
export const K1_PIT_BAYS: readonly { x: number; z: number; yaw: number }[] = [5.75, 8.65].flatMap((side) => Array.from({ length: 8 }, (_, i) => { const p = beside(PIT.from + 1.9 + i * 2.25, side); return p; })).filter((p) => K1_COLUMNS.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > 1.1)).map((p) => ({ ...k1World(p), yaw: p.yaw }));

// Floor paint --------------------------------------------------------------------------------------------------------------------------------

/** The line karts take, meters right of the middle: out wide before a corner and in at its apex. */
function racingSide(s: number): number {
  let bend = 0;
  for (let k = -4; k <= 4; k++) { const a = k1At(s + k * 1.2 - 1).yaw, b = k1At(s + k * 1.2 + 1).yaw; bend += Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 2 / 9; }
  return Math.max(-1.7, Math.min(1.7, bend * 12));
}

function paintFloor(g: CanvasRenderingContext2D): void {
  const px = K.sheet.pxPerM, rnd = seeded("k1 floor"), w = 2 * HX, h = 2 * HZ;
  const box = (x: number, z: number, sx: number, sz: number, c: string): void => { g.fillStyle = c; g.fillRect(x, z, sx, sz); };
  const path = (points: readonly { x: number; z: number }[], width: number, c: string, closed = false): void => {
    g.beginPath(); points.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); if (closed) g.closePath(); g.lineWidth = width; g.strokeStyle = c; g.stroke();
  };
  const along = (from: number, to: number, side: (s: number) => number, step = 0.75): { x: number; z: number }[] => { const n = Math.max(2, Math.ceil((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => { const s = from + ((to - from) * i) / n; return k1At(s, side(s)); }); };
  const glow = (x: number, z: number, r: number, c: string, a: number, squash = 1, turn = 0): void => {
    g.save(); g.translate(x, z); g.rotate(turn); g.scale(1, squash); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.4, `rgba(${c},${a * 0.5})`); q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
  };
  g.save();
  g.setTransform(px, 0, 0, -px, HX * px, HZ * px); // meters, north up
  g.beginPath(); g.rect(-HX, -HZ, w, h); g.clip(); g.lineCap = "round"; g.lineJoin = "round";
  box(-HX, -HZ, w, h, "#87827d");

  // Cloudy concrete: random grey blown up smooth, at a few sizes, then fine grain on top.
  const noise = (cells: number, seed: string, alpha: number, dark: string, pale: string): HTMLCanvasElement => {
    const c = document.createElement("canvas"); c.width = c.height = cells; const q = c.getContext("2d")!, r = seeded(seed);
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { const v = r() * 2 - 1; q.fillStyle = `rgba(${v < 0 ? dark : pale},${Math.abs(v) * alpha})`; q.fillRect(i, j, 1, 1); }
    return c;
  };
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  for (const [cells, seed, a] of [[14, "a", 0.3], [46, "b", 0.26], [150, "c", 0.13]] as const) g.drawImage(noise(cells, `k1${seed}`, a, "58,53,48", "208,204,199"), -HX, -HZ, w, h);
  const grain = noise(256, "k1grain", 0.035, "40,36,32", "235,232,226");
  for (let x = -HX; x < HX; x += 256 / px) for (let z = -HZ; z < HZ; z += 256 / px) g.drawImage(grain, x, z, 256 / px, 256 / px);

  // Pours: saw cuts every few meters, some slabs a touch darker, patches and old spills.
  for (let i = 0; i < 16; i++) for (let j = 0; j < 14; j++) if (rnd() > 0.55) box(-HX + i * 5.375, -HZ + j * 5.286, 5.375, 5.286, `rgba(${rnd() > 0.5 ? "70,62,54" : "205,198,186"},${0.03 + rnd() * 0.07})`);
  for (let i = 1; i < 16; i++) box(-HX + i * 5.375, -HZ, 0.024, h, "rgba(52,48,44,.45)");
  for (let j = 1; j < 14; j++) box(-HX, -HZ + j * 5.286, w, 0.024, "rgba(52,48,44,.45)");
  for (let i = 0; i < 170; i++) glow((rnd() * 2 - 1) * HX, (rnd() * 2 - 1) * HZ, 0.3 + rnd() * 1.5, rnd() > 0.4 ? "56,50,45" : "196,192,187", 0.12 + rnd() * 0.2, 0.4 + rnd() * 0.6, rnd() * 3);
  for (let i = 0; i < 60; i++) { let x = (rnd() * 2 - 1) * HX, z = (rnd() * 2 - 1) * HZ, a = rnd() * 6; const crack = [{ x, z }]; for (let k = 0; k < 7; k++) { a += (rnd() - 0.5) * 1.2; x += Math.cos(a) * 0.35; z += Math.sin(a) * 0.35; crack.push({ x, z }); } path(crack, 0.02, "rgba(48,42,36,.4)"); }

  // The track: driven dark all over, darker still on the line, with tire marks through the corners.
  const lap = along(0, K1_LAP_M, () => 0), line = along(0, K1_LAP_M, racingSide);
  path(lap, 6, "rgba(66,60,54,.3)", true);
  for (const [width, a] of [[4.6, 0.1], [3.6, 0.12], [2.7, 0.14], [1.9, 0.15], [1.2, 0.12]] as const) path(line, width, `rgba(40,37,35,${a})`, true);
  for (let i = 0; i < 260; i++) {
    const s = rnd() * K1_LAP_M, bend = Math.abs(racingSide(s)); if (rnd() > 0.25 + bend * 0.5) continue;
    const off = (rnd() - 0.5) * 2.2, drift = (rnd() - 0.5) * 1.2, len = 3 + rnd() * 7, a = 0.12 + rnd() * 0.2;
    for (const wheel of [-0.5, 0.5]) for (const cut of [0, 0.12, 0.24]) path(along(s + len * cut, s + len * (1 - cut), (q) => Math.max(-2.8, Math.min(2.8, racingSide(q) + off + wheel + (drift * (q - s)) / len))), 0.11, `rgba(26,24,24,${a / 2.4})`); // the ends fade out
  }
  // Broad worn swathes and polish that catches the light on the bare floor.
  for (let i = 0; i < 260; i++) glow((rnd() * 2 - 1) * HX, (rnd() * 2 - 1) * HZ, 0.8 + rnd() * 3, rnd() > 0.45 ? "206,208,210" : "62,56,50", 0.07 + rnd() * 0.11, 0.15 + rnd() * 0.3, rnd() * 3);
  // Dragged dust and dark wet looking smears, all along the way the karts go.
  for (let i = 0; i < 620; i++) { const s = rnd() * K1_LAP_M, p = k1At(s, (rnd() - 0.5) * 5.4), pale = rnd() > 0.5; glow(p.x, p.z, 0.4 + rnd() * 1.7, pale ? "190,186,180" : "34,31,29", 0.1 + rnd() * (pale ? 0.16 : 0.26), 0.12 + rnd() * 0.3, Math.PI / 2 - p.yaw + (rnd() - 0.5) * 0.5); }

  // Soft shade under the barriers and round the columns.
  for (const side of [-1, 1] as const) for (const [out, width, a] of [[-0.15, 1.1, 0.12], [-0.02, 0.5, 0.2], [0.1, 0.34, 0.55], [0.45, 0.7, 0.16]] as const) path(along(0, K1_LAP_M, () => side * (K1_EDGE + out)), width, `rgba(18,16,15,${a})`, true);
  for (const [x, z] of K1_COLUMNS) glow(x, z, 0.75, "22,20,18", 0.55);

  // Paint: the chequered line, the boxes of the grid, the pit and the lobby.
  const rows = 3, cols = 20, cell = 0.3;
  g.lineCap = "butt";
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = k1At((r - rows / 2) * cell, -3 + c * cell), b = k1At((r - rows / 2) * cell, -3 + (c + 1) * cell); path([a, b].map((p) => ({ x: p.x + Math.sin(p.yaw) * cell / 2, z: p.z + Math.cos(p.yaw) * cell / 2 })), cell + 0.005, (r + c) % 2 ? "rgba(24,23,23,.93)" : "rgba(236,236,230,.93)"); }
  for (let i = 0; i < K1_GRID_SLOTS; i++) {
    const p = k1Grid(i), f = [Math.sin(p.yaw), Math.cos(p.yaw)] as const, r = [f[1], -f[0]] as const, at = (ahead: number, right: number): { x: number; z: number } => ({ x: p.x + f[0] * ahead + r[0] * right, z: p.z + f[1] * ahead + r[1] * right });
    path([at(0.55, -0.72), at(1.12, -0.72), at(1.12, 0.72), at(0.55, 0.72)], 0.1, "rgba(238,238,232,.88)");
  }
  g.lineJoin = "miter";
  paintPit(path, along, (p, text) => { g.save(); g.translate(p.x, p.z); g.rotate(-p.yaw); g.scale(1, -1); g.font = "900 0.8px Arial, sans-serif"; g.textAlign = "center"; g.fillStyle = "#f2f2ee"; g.fillText(text, 0, 0); g.restore(); });
  const [lx0, lx1] = K1_LOBBY.x, [lz0, lz1] = K1_LOBBY.z;
  box(lx0, lz0 - 1, lx1 - lx0 + 1, lz1 - lz0 + 1, "rgba(44,45,49,.62)"); // sealed darker in front
  for (const [inset, c] of [[0.55, "#c41f1c"], [0.78, "#e9e9e4"]] as const) { g.strokeStyle = c; g.lineWidth = inset < 0.6 ? 0.22 : 0.06; g.strokeRect(lx0 + inset, lz0 - 1 + inset, lx1 - lx0 + 1 - 2 * inset, lz1 - lz0 + 1 - 2 * inset); }
  const D = K1_LOBBY.desk, door = K1_LOBBY.door;
  path([{ x: door.x, z: door.z + 1.6 }, { x: door.x, z: D.z - 1.2 }], 0.5, "rgba(196,31,28,.9)");
  g.fillStyle = "rgba(196,31,28,.9)"; g.beginPath(); g.moveTo(door.x - 0.7, D.z - 1.3); g.lineTo(door.x + 0.7, D.z - 1.3); g.lineTo(door.x, D.z - 0.3); g.fill();
  box(door.x - 1.3, door.z + 0.15, 2.6, 1.3, "#26262a"); for (let i = 0; i < 12; i++) box(door.x - 1.25, door.z + 0.2 + i * 0.1, 2.5, 0.03, "#3a3a40");
  for (let i = 0; i < 3; i++) box(D.x - 0.9, D.z - 0.5 + i * 0.45, 1.6, 0.06, "rgba(233,233,228,.75)");
  // The staging strip outside the drivers' gate.
  for (let i = 0; i < 8; i++) path([{ x: 24 + i * 1.6, z: lz1 + 0.6 }, { x: 24.9 + i * 1.6, z: lz1 + 2.1 }], 0.22, "rgba(240,196,30,.75)");
  path([{ x: 23.4, z: lz1 + 0.5 }, { x: 37.2, z: lz1 + 0.5 }, { x: 37.2, z: lz1 + 2.2 }, { x: 23.4, z: lz1 + 2.2 }, { x: 23.4, z: lz1 + 0.44 }], 0.12, "rgba(240,196,30,.8)");

  // Every lamp shines back from the polish: a wide soft pool and a bright broken streak. Over the track it is drawn out the way karts look at it.
  for (const [x, z] of LAMPS) {
    const at = k1Project(x, z), onTrack = Math.abs(at.side) < K1_EDGE, turn = onTrack ? Math.PI / 2 - k1At(at.s).yaw : rnd() * 3, thin = onTrack ? 0.3 : 0.55;
    const k = onTrack ? 1 : 0.62;
    glow(x, z, 4.6, "240,243,246", 0.2 * k, onTrack ? 0.5 : 0.8, turn); glow(x, z, 2.3, "250,251,252", 0.45 * k, thin, turn); glow(x, z, 1, "255,255,255", 0.6 * k, thin, turn);
    for (let i = 0; i < 9; i++) { const o = (rnd() - 0.5) * 4.4, q = (rnd() - 0.5) * 0.9; glow(x + Math.cos(turn) * o - Math.sin(turn) * q, z + Math.sin(turn) * o + Math.cos(turn) * q, 0.3 + rnd() * 0.5, "250,251,252", 0.26 * k, 0.35, turn); }
  }
  // Lamps off to the side reach the track as thinner streaks.
  for (let s = 3; s < K1_LAP_M; s += 7.5) {
    const p = k1At(s + rnd() * 3, (rnd() - 0.5) * 4), turn = Math.PI / 2 - p.yaw; glow(p.x, p.z, 2.6, "236,240,244", 0.26, 0.2, turn); glow(p.x, p.z, 0.9, "250,252,253", 0.34, 0.24, turn);
    for (let i = 0; i < 4; i++) { const o = (rnd() - 0.5) * 4; glow(p.x + Math.cos(turn) * o, p.z + Math.sin(turn) * o, 0.4 + rnd() * 0.5, "246,249,251", 0.16, 0.22, turn); }
  }
  // Dirt gathers along the walls.
  for (const [x, z, sx, sz] of [[-HX, -HZ, w, 0.5], [-HX, HZ - 0.5, w, 0.5], [-HX, -HZ, 0.5, h], [HX - 0.5, -HZ, 0.5, h]] as const) box(x, z, sx, sz, "rgba(30,27,24,.28)");
  g.restore();
}

type Path = (points: readonly { x: number; z: number }[], width: number, c: string, closed?: boolean) => void;
/** Blue floor with white diagonals each side of a dark strip where the karts charge, as in the venue's own picture. */
function paintPit(path: Path, along: (from: number, to: number, side: (s: number) => number) => { x: number; z: number }[], number: (p: { x: number; z: number; yaw: number }, text: string) => void): void {
  const { from, to } = PIT, blue = "rgba(14,104,176,.9)", white = "rgba(238,238,232,.9)";
  path(along(from, to, () => 5.6), 2.4, blue); path(along(from, to, () => 8.8), 2.4, blue); path(along(from, to, () => 7.2), 0.95, "rgba(28,28,31,.9)");
  for (const [a, b] of [[4.4, 6.8], [7.6, 10]] as const) {
    path(along(from, to, () => a), 0.1, white); path(along(from, to, () => b), 0.1, white);
    for (let s = from; s < to - 0.9; s += 2.25) path([k1At(s, a), k1At(s + 0.9, b)], 0.1, white);
  }
  number(k1At(to + 1.4, 5.6), "1"); number(k1At(to + 1.4, 8.8), "2");
}

// Building -----------------------------------------------------------------------------------------------------------------------------------

/** One flat floor, and the roof deck in bays that each show the printed ribs once. */
function addFloorAndDeck(m: MeshData): void {
  const { size, pxPerM } = K.sheet, up: V = [0, 1, 0], down: V = [0, -1, 0], flat: V = [0, 1, 0]; // the deck is shaded as if it faced up: the ground tint of the ambient light is brown
  const f = ([[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]] as const).map(([x, z]) => vert(m, [x, 0, z], up, [((x + HX) * pxPerM) / size, 1 - ((HZ - z) * pxPerM) / size], WHITE));
  tri(m, f[0]!, f[1]!, f[2]!, up); tri(m, f[0]!, f[2]!, f[3]!, up);
  const nx = Math.round((2 * HX) / K.roof.deckBay), nz = Math.round((2 * HZ) / K.roof.deckBay), r = PRINT_AT.deck;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = -HX + (2 * HX * i) / nx, x1 = -HX + (2 * HX * (i + 1)) / nx, z0 = -HZ + (2 * HZ * j) / nz, z1 = -HZ + (2 * HZ * (j + 1)) / nz;
    const q = ([[x0, z0, 0, 0], [x1, z0, 1, 0], [x1, z1, 1, 1], [x0, z1, 0, 1]] as const).map(([x, z, a, b]) => vert(m, [x, TOP, z], flat, [(r.x + 2 + a * (r.w - 4)) / size, 1 - (r.y + 2 + b * (r.h - 4)) / size], WHITE));
    tri(m, q[0]!, q[1]!, q[2]!, down); tri(m, q[0]!, q[2]!, q[3]!, down);
  }
}

/** The four walls, white panels with a joint every few meters, pipes, vents, doors and the pictures. */
function addWalls(m: LobbyMeshes): void {
  const T = K.wallThickness, d = m.detail;
  for (const s of [-1, 1]) { addBox(m.solid, 0, -0.3, s * (HZ + T / 2), 2 * HX + 2 * T, TOP + 0.6, T, 0, C.wall); addBox(m.solid, s * (HX + T / 2), -0.3, 0, T, TOP + 0.6, 2 * HZ, 0, C.wall); }
  /** A box on the inside face of a wall: `u` runs along it (x for north and south, z for east and west). */
  const on = (yaw: number, u: number, y: number, w: number, h: number, thick: number, c: Rgba, off = 0): void => {
    const nx = Math.round(Math.sin(yaw)), nz = Math.round(Math.cos(yaw)), o = off + thick / 2;
    addBox(d, nx ? -nx * HX + nx * o : u, y, nz ? -nz * HZ + nz * o : u, nx ? thick : w, h, nx ? w : thick, 0, c);
  };
  const hang = (into: MeshData, print: PrintName, yaw: number, u: number, y: number, w: number, h: number, off = 0.05, c: Rgba = C.print): void => {
    const nx = Math.round(Math.sin(yaw)), nz = Math.round(Math.cos(yaw)); sign(into, print, nx ? -nx * (HX - off) : u, y, nz ? -nz * (HZ - off) : u, yaw, w, h, c);
  };
  const inLobby = (yaw: number, u: number): boolean => (yaw === N && u > K1_LOBBY.x[0]) || (yaw === W && u < K1_LOBBY.z[1]);
  for (const yaw of [N, E, S, W]) {
    const half = yaw === N || yaw === S ? HX : HZ;
    for (let u = -half + 6; u < half - 1; u += 6) on(yaw, u, 0, 0.05, TOP, 0.012, C.wallSeam);
    on(yaw, 0, TOP - 0.5, 2 * half, 0.5, 0.1, C.girder);
    if (yaw === E || yaw === S) on(yaw, 0, 0, 2 * half, 0.14, 0.03, C.steelDark);
    else on(yaw, yaw === N ? -14.2 : 11.2, 0, yaw === N ? 57.6 : 51.4, 0.14, 0.03, C.steelDark);
  }
  const exitDoor = (yaw: number, u: number): void => {
    on(yaw, u, 0, 1.24, 2.24, 0.05, C.steel); on(yaw, u, 0.02, 1.06, 2.12, 0.075, [0.8, 0.82, 0.83, 1]); on(yaw, u, 0.98, 0.9, 0.07, 0.12, C.steelDark); on(yaw, u + 0.25, 1.35, 0.22, 0.5, 0.085, [0.55, 0.66, 0.72, 1]);
    on(yaw, u, 2.42, 0.56, 0.31, 0.06, C.white); hang(m.labels, "exit", yaw, u, 2.575, 0.5, 0.25, 0.065, WHITE);
    on(yaw, u - 1.1, 1.0, 0.16, 0.42, 0.14, C.red); on(yaw, u - 1.1, 1.42, 0.07, 0.08, 0.1, C.black); on(yaw, u - 1.1, 1.65, 0.24, 0.24, 0.02, C.red); // extinguisher
  };
  const roller = (yaw: number, u: number): void => { on(yaw, u, 0, 3.5, 3.7, 0.05, C.steel); hang(m.solid, "roller", yaw, u, 1.75, 3.2, 3.5, 0.056); on(yaw, u, 3.5, 3.5, 0.42, 0.42, C.white); for (const s of [-1, 1]) { on(yaw, u + s * 2, 0, 0.14, 1, 0.14, C.yellow, 0.35); } };
  const framed = (print: PrintName, yaw: number, u: number, y: number, w: number, h: number): void => { on(yaw, u, y - h / 2 - 0.06, w + 0.12, h + 0.12, 0.04, C.black); hang(m.solid, print, yaw, u, y, w, h); };
  const box = (yaw: number, u: number): void => { on(yaw, u, 1.3, 0.55, 0.8, 0.2, C.steel); on(yaw, u, 2.1, 0.06, TOP - 2.1, 0.06, C.steel, 0.03); on(yaw, u + 0.7, 1.5, 0.3, 0.4, 0.12, C.panel); };
  const vent = (yaw: number, u: number): void => { on(yaw, u, 4.1, 1.5, 0.9, 0.05, C.steel); for (let i = 0; i < 7; i++) on(yaw, u, 4.17 + i * 0.12, 1.4, 0.05, 0.075, C.panel); };

  // North wall, seen from most of the lap: posters, doors and the long mural.
  hang(m.solid, "mural", S, -24, 2.75, 16.4, 4.3); on(S, -24, 4.92, 16.6, 0.06, 0.08, C.steelDark);
  exitDoor(S, -11.5); framed("series", S, -7.4, 2.75, 2.35, 3.08); framed("club", S, -3, 2.1, 3.2, 0.8); roller(S, 2.8); framed("party", S, 8.4, 2.75, 2.35, 3.08); framed("club", S, 13, 2.1, 3.2, 0.8); exitDoor(S, 17.6); box(S, 20.5); framed("league", S, 24.4, 2.75, 2.35, 3.08); vent(S, 29); roller(S, 35);
  // East wall north of the lobby.
  framed("team", W, 1.5, 2.6, 6.4, 1.6); exitDoor(W, -5.5); framed("series", W, 9.5, 2.75, 2.35, 3.08); box(W, 13.5); framed("club", W, 18, 2.1, 3.2, 0.8); vent(W, 24); framed("missing", W, 28.5, 2.3, 1.2, 1.57);
  // West wall.
  framed("club", E, 29, 2.1, 3.2, 0.8); roller(E, 22); exitDoor(E, 16); framed("party", E, 11, 2.75, 2.35, 3.08); box(E, 6.5); framed("team", E, 0, 2.6, 6.4, 1.6); vent(E, -7.5); framed("series", E, -12, 2.75, 2.35, 3.08); framed("pit", E, -22, 3, 3.6, 0.9); exitDoor(E, -30);
  // South wall west of the lobby.
  framed("pit", N, -31, 3, 3.6, 0.9); roller(N, -37); framed("league", N, -24.5, 2.75, 2.35, 3.08); framed("club", N, -19.5, 2.1, 3.2, 0.8); exitDoor(N, -14.5); framed("rules", N, -9.5, 2.6, 3.4, 2.2); box(N, -5.2); framed("party", N, 0, 2.75, 2.35, 3.08); framed("club", N, 5, 2.1, 3.2, 0.8); exitDoor(N, 11);
  // Pilasters where the girders land.
  for (let i = 0; i < K.columns.nz; i++) { const z = K.columns.z0 + i * K.columns.stepZ; for (const yaw of [E, W]) if (Math.abs(z) < HZ - 1 && !inLobby(yaw, z)) on(yaw, z, 0, 0.3, TOP, 0.16, C.column); }
}

/** Steel under the deck: girders on the column lines, open web joists across them, the columns that miss the track, and the lamps. */
function addRoof(m: LobbyMeshes): void {
  const d = m.detail, R = K.roof, G = R.girderY, jy = G + R.girderH;
  for (let i = 0; i < K.columns.nz; i++) { const z = Math.min(HZ - 0.4, K.columns.z0 + i * K.columns.stepZ); addBox(d, 0, G, z, 2 * HX, 0.05, 0.26, 0, C.girder); addBox(d, 0, G + 0.05, z, 2 * HX, R.girderH - 0.1, 0.06, 0, C.girder); addBox(d, 0, G + R.girderH - 0.05, z, 2 * HX, 0.05, 0.26, 0, C.girder); }
  const joists = Math.round((2 * HX) / R.joistEvery), webs = Math.round((2 * HZ) / R.web);
  for (let i = 0; i < joists; i++) {
    // Lit and coloured like the deck above it: steel this thin is under a pixel wide across the hall, and any contrast there glitters.
    const x = -HX + (i + 0.25) * R.joistEvery, up: V = [0, 1, 0], down: V = [0, -1, 0];
    const c = ([[-0.05, -HZ], [0.05, -HZ], [0.05, HZ], [-0.05, HZ]] as const).map(([dx, z]) => vert(d, [x + dx, jy, z], up, [0, 0], C.joist)); tri(d, c[0]!, c[1]!, c[2]!, down); tri(d, c[0]!, c[2]!, c[3]!, down);
    for (let k = 0; k < webs; k++) {
      const z = -HZ + k * R.web, a = k % 2 ? jy + 0.02 : TOP - 0.04, b = k % 2 ? TOP - 0.04 : jy + 0.02, w = 0.02;
      for (const s of [-1, 1]) { const n: V = [s, 0, 0], q = ([[z - w, a], [z + w, a], [z + R.web + w, b], [z + R.web - w, b]] as const).map(([pz, py]) => vert(d, [x, py, pz], up, [0, 0], C.joist)); tri(d, q[0]!, q[1]!, q[2]!, n); tri(d, q[0]!, q[2]!, q[3]!, n); }
    }
  }
  for (const [x, z] of K1_COLUMNS) {
    const a = K.columns.size, inside = x > K1_LOBBY.x[0] && z < K1_LOBBY.z[1];
    addBox(inside ? m.solid : d, x, 0, z, a, G, a, 0, C.column); addBox(d, x, 0, z, a + 0.18, 0.025, a + 0.18, 0, C.steel); addBox(d, x, G - 0.03, z, a + 0.24, 0.03, a + 0.24, 0, C.column);
    for (const s of [-1, 1]) if (Math.abs(x + s) < HX) addWorldBeam(d, [x + s * 0.1, G - 0.75, z], [x + s * 0.85, G, z], 0.08, 0.08, C.column); // knee braces
  }
  for (const [x, z] of LAMPS) {
    const y = K.lamps.y, r = K.lamps.radius; tube(d, [x, y + 0.14, z], [x, jy + 0.02, z], 0.012, 5, C.steelDark); frustum(d, x, y, z, r + 0.03, r * 0.6, 0.12, 14, C.white); frustum(m.labels, x, y - 0.16, z, r * 0.45, r * 0.95, 0.1, 12, C.lampOn); frustum(m.labels, x, y - 0.06, z, r * 0.95, r, 0.07, 12, C.lampOn);
  }
  // Two sprinkler mains and a run of duct, red and grey against all that white.
  for (const x of [-15, 21]) tube(d, [x, G - 0.1, -HZ], [x, G - 0.1, HZ], 0.05, 8, C.white);
  tube(d, [-HX, G - 0.32, 6], [HX, G - 0.32, 6], 0.27, 14, C.steel);
}

/** The start lights: a black beam on two posts just past the line, five dark lamps toward the grid. The race draws the light. */
function addGantry(m: LobbyMeshes): void {
  const Q = K.gantry, d = m.detail, p = beside(Q.s, 0), f = [Math.sin(p.yaw), Math.cos(p.yaw)] as const, at = (ahead: number, y: number, right: number): V => [p.x + f[0] * ahead + f[1] * right, y, p.z + f[1] * ahead - f[0] * right];
  for (const s of [-1, 1]) for (const a of [0.25, 0.65]) { const b = at(a, 0, s * Q.post); addBox(d, b[0], 0, b[2], 0.09, 4.3, 0.09, p.yaw, C.black); addBox(d, b[0], 0, b[2], 0.3, 0.02, 0.3, p.yaw, C.steelDark); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) addWorldBeam(d, at(i % 2 ? 0.65 : 0.25, 0.1 + i * 0.7, s * Q.post), at(i % 2 ? 0.25 : 0.65, 0.8 + i * 0.7, s * Q.post), 0.04, 0.04, C.black);
  for (const a of [0.25, 0.65]) for (const y of [3.45, 4.25]) addWorldBeam(d, at(a, y, -Q.post), at(a, y, Q.post), 0.09, 0.09, C.black);
  const mid = at(0.45, 3.42, 0); addBox(d, mid[0], 3.42, mid[2], 2 * Q.post - 0.1, 0.86, 0.36, p.yaw, C.black);
  const front = at(0.2, 3.85, 0), back = at(0.71, 3.85, 0); sign(m.solid, "gantry", front[0], front[1], front[2], p.yaw + Math.PI, 6.6, 0.82); sign(m.solid, "finish", back[0], back[1], back[2], p.yaw, 6.6, 0.62);
  const panel = at(0.13, 0, 0); addBox(d, panel[0], Q.lampY - 0.36, panel[2], 5 * Q.lampGap + 0.2, 0.74, 0.16, p.yaw, C.black);
  for (let i = 0; i < 5; i++) {
    const r = (i - 2) * Q.lampGap, lens = at(0.02, Q.lampY, r), hood = Q.lampRadius + 0.05;
    tube(d, at(0.06, Q.lampY, r), lens, Q.lampRadius, 18, C.lampOff);
    for (let k = 0; k < 18; k++) { // an open hood round each lens, longer on top against the lamps in the roof
      const a0 = (k / 18) * 2 * Math.PI, a1 = ((k + 1) / 18) * 2 * Math.PI, len = (a: number): number => 0.05 + 0.13 * Math.max(0, Math.sin(a));
      for (const [rr, s] of [[hood, 1], [hood - 0.02, -1]] as const) {
        const e = (a: number, out: number): V => at(0.05 - out, Q.lampY + Math.sin(a) * rr, r + Math.cos(a) * rr), am = (a0 + a1) / 2, c = at(0, 0, 0), n0 = at(0, Math.sin(am) * s, Math.cos(am) * s), n: V = [n0[0] - c[0], n0[1], n0[2] - c[2]];
        const q = [e(a0, 0), e(a1, 0), e(a1, len(a1)), e(a0, len(a0))].map((v) => vert(d, v, n, [0, 0], C.black)); tri(d, q[0]!, q[1]!, q[2]!, n); tri(d, q[0]!, q[2]!, q[3]!, n);
      }
    }
  }
}

function tires(m: MeshData, x: number, z: number, n: number, c: Rgba): void {
  for (let i = 0; i < n; i++) { const y = i * 0.2; frustum(m, x, y, z, 0.25, 0.28, 0.05, 14, C.rubber); addCylinder(m, x, y + 0.05, z, 0.28, 0.1, 14, i === n - 2 ? c : C.rubber); frustum(m, x, y + 0.15, z, 0.28, 0.25, 0.045, 14, C.rubber); }
  addCylinder(m, x, n * 0.2 - 0.004, z, 0.13, 0.006, 10, [0.03, 0.03, 0.035, 1]);
}
function cone(m: MeshData, x: number, z: number): void {
  addBox(m, x, 0, z, 0.36, 0.03, 0.36, x, [0.9, 0.35, 0.06, 1]); frustum(m, x, 0.03, z, 0.13, 0.09, 0.2, 10, [0.95, 0.38, 0.06, 1]); frustum(m, x, 0.23, z, 0.09, 0.065, 0.12, 10, C.white); frustum(m, x, 0.35, z, 0.065, 0.025, 0.18, 10, [0.95, 0.38, 0.06, 1]);
}
/** A drum fan on its stand, blowing along yaw. */
function fan(m: MeshData, x: number, z: number, yaw: number): void {
  const s = Math.sin(yaw), c = Math.cos(yaw), y = 0.48; tube(m, [x - s * 0.16, y, z - c * 0.16], [x + s * 0.16, y, z + c * 0.16], 0.42, 20, C.blue); tube(m, [x + s * 0.165, y, z + c * 0.165], [x + s * 0.17, y, z + c * 0.17], 0.37, 18, C.steelDark); tube(m, [x + s * 0.17, y, z + c * 0.17], [x + s * 0.2, y, z + c * 0.2], 0.09, 10, C.steel);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4, h = Math.cos(a) * 0.38, v = Math.sin(a) * 0.38; addWorldBeam(m, [x + s * 0.18 + c * h, y + v, z + c * 0.18 - s * h], [x + s * 0.18 - c * h, y - v, z + c * 0.18 + s * h], 0.02, 0.02, C.steel); }
  for (const q of [-0.3, 0.3]) addBox(m, x + c * q, 0, z - s * q, 0.05, 0.12, 0.5, yaw, C.black);
}
/** The marshal's post by the line: a black stand full of flags. */
function marshalPost(m: LobbyMeshes, x: number, z: number, yaw: number): void {
  const s = Math.sin(yaw), c = Math.cos(yaw), d = m.detail; addBox(d, x, 0, z, 0.62, 1.1, 0.42, yaw, C.black); addBox(d, x, 1.1, z, 0.7, 0.04, 0.5, yaw, C.steelDark); sign(m.solid, "marshal", x + s * 0.216, 0.58, z + c * 0.216, yaw, 0.56, 0.84);
  ([C.green, C.yellow, C.blue, C.red, C.black, C.white] as Rgba[]).forEach((col, i) => {
    const o = -0.25 + i * 0.1, bx = x + c * o, bz = z - s * o, top = 1.95 + (i % 3) * 0.12, lean = (i - 2.5) * 0.05; tube(d, [bx, 1.1, bz], [bx + c * lean, top, bz - s * lean], 0.012, 6, C.wood);
    for (const q of [1, -1]) { const n: V = [s * q, 0, c * q], v = ([[0, 0], [0.09, -0.28], [0.2, -0.62], [0.05, -0.74], [0, -0.45]] as const).map(([a, y]) => vert(d, [bx + c * (lean + a), top - 0.04 + y, bz - s * (lean + a)], n, [0, 0], col)); for (let k = 1; k < 4; k++) tri(d, v[0]!, v[k]!, v[k + 1]!, n); }
  });
}
/** A spare length of barrier, plastic side up. */
function spare(m: MeshData, x: number, y: number, z: number, yaw: number, c: Rgba): void {
  const s = Math.sin(yaw) * 1.5, k = Math.cos(yaw) * 1.5; tube(m, [x - s, y + 0.12, z - k], [x + s, y + 0.12, z + k], 0.12, 10, c);
}

export const K1_PROPS: readonly { kind: "tires" | "cone" | "fan" | "wet"; x: number; z: number; r: number }[] = [
  // Infield, the big island first.
  { kind: "tires", x: 27, z: 17.4, r: 0.3 }, { kind: "tires", x: 27.7, z: 17.1, r: 0.3 }, { kind: "tires", x: 27.4, z: 17.9, r: 0.3 }, { kind: "tires", x: 23.4, z: 1.2, r: 0.3 }, { kind: "tires", x: 24, z: 1.6, r: 0.3 },
  { kind: "fan", x: 21.4, z: 21.6, r: 0.6 }, { kind: "cone", x: 25.2, z: 12, r: 0.2 }, { kind: "cone", x: 24.2, z: 11, r: 0.2 }, { kind: "cone", x: 25.8, z: 10.6, r: 0.2 }, { kind: "wet", x: 28.4, z: 8.6, r: 0.3 },
  { kind: "tires", x: -12.4, z: 3, r: 0.3 }, { kind: "tires", x: -12.9, z: 3.6, r: 0.3 }, { kind: "cone", x: -11.6, z: 1.6, r: 0.2 }, { kind: "tires", x: -0.6, z: -14.6, r: 0.3 }, { kind: "tires", x: -1.2, z: -14.2, r: 0.3 }, { kind: "cone", x: -3, z: -16.2, r: 0.2 }, { kind: "fan", x: -4.4, z: -10.6, r: 0.6 },
  // Outside: pockets of the lap and the staging strip.
  { kind: "tires", x: 5.6, z: 5, r: 0.3 }, { kind: "tires", x: 6.2, z: 5.5, r: 0.3 }, { kind: "cone", x: 4, z: 2.2, r: 0.2 }, { kind: "tires", x: 21.6, z: -13.4, r: 0.3 }, { kind: "tires", x: 22.2, z: -13.2, r: 0.3 }, { kind: "cone", x: 37.8, z: -12.2, r: 0.2 }, { kind: "cone", x: 37.8, z: -13.8, r: 0.2 }, { kind: "fan", x: 40.8, z: -10.4, r: 0.6 },
  { kind: "tires", x: 41.6, z: 34.6, r: 0.3 }, { kind: "tires", x: 41.7, z: 33.9, r: 0.3 }, { kind: "tires", x: 41, z: 35.1, r: 0.3 },
];

/** Everything standing on bare floor: marshals' things, tires, cones, the pit's chargers, and the back corner where old parts go to rest. */
function addProps(m: LobbyMeshes): void {
  const d = m.detail, tones: readonly Rgba[] = [C.red, C.yellow, C.white, C.blue];
  K1_PROPS.forEach((p, i) => { if (p.kind === "tires") tires(d, p.x, p.z, 3 + (i % 3), tones[i % 4]!); else if (p.kind === "cone") cone(d, p.x, p.z); else if (p.kind === "fan") fan(d, p.x, p.z, i * 1.7); else for (const q of [0, 1]) { const yaw = 0.6 + q * Math.PI; sign(m.solid, "wet", p.x + Math.sin(yaw) * 0.09, 0.33, p.z + Math.cos(yaw) * 0.09, yaw, 0.32, 0.62, C.print, 0.25); } });
  const post = beside(2.6, -4.7); marshalPost(m, post.x, post.z, post.yaw + Math.PI / 2); const f = beside(5, -5.2); fan(d, f.x, f.z, f.yaw + 2);

  // The chargers between the two rows of the pit, a yellow bollard at the head of each row.
  for (let i = 0; i < 8; i++) { const p = beside(PIT.from + 1.9 + i * 2.25, 7.2); addBox(d, p.x, 0, p.z, 0.4, 0.12, 1.5, p.yaw, C.black); addBox(d, p.x, 0.12, p.z, 0.26, 0.85, 0.34, p.yaw, C.steelDark); addBox(d, p.x, 0.97, p.z, 0.32, 0.1, 0.42, p.yaw, C.black); for (const q of [-1, 1]) { const b = beside(PIT.from + 1.9 + i * 2.25, 7.2 + q * 0.17); addBox(d, b.x, 0.55, b.z, 0.03, 0.22, 0.2, p.yaw, i % 3 ? C.green : C.red); } }
  for (const side of [5.6, 8.8]) { const p = beside(PIT.to + 0.5, side); addCylinder(d, p.x, 0, p.z, 0.07, 1.05, 12, C.yellow); addCylinder(d, p.x, 0.8, p.z, 0.074, 0.12, 12, C.black); }

  // North west corner, out of everyone's way.
  for (let i = 0; i < 7; i++) spare(d, -33 + (i % 4) * 0.27 + (i > 3 ? 0.13 : 0), i > 3 ? 0.22 : 0, 30, 0, i % 2 ? C.white : C.red);
  for (let i = 0; i < 9; i++) tires(d, -40.6 + (i % 3) * 0.66, 33.4 + Math.floor(i / 3) * 0.66 - 1, 5 + (i % 2), tones[(i * 2) % 4]!);
  for (const [x, z, h] of [[-36.8, 34.6, 1.2], [-35.4, 34.7, 0.8], [-36.6, 33.2, 0.6]] as const) { addBox(d, x, 0, z, 1.1, 0.12, 1, 0, C.wood); addBox(d, x, 0.13, z, 0.95, h, 0.85, 0, [0.72, 0.56, 0.38, 1]); addBox(d, x, 0.13 + h * 0.45, z, 0.97, 0.07, 0.87, 0, [0.85, 0.78, 0.62, 1]); }
  for (let i = 0; i < 3; i++) { const x = -30.4 + i * 2.1, z = 34.2; addBox(d, x, 0, z, 1.5, 0.35, 2.1, 0.1 * i, [0.25, 0.34, 0.5, 1]); addDome(d, x, 0.35, z + 0.15, 0.74, 0.6, [0.29, 0.39, 0.56, 1], 10, 3); } // karts resting under covers
  // A scissor lift, parked since the last lamp.
  addBox(d, -39.6, 0.18, 26, 1.1, 0.5, 2.3, 0, [0.95, 0.45, 0.1, 1]); for (const [ox, oz] of [[-0.45, -0.8], [0.45, -0.8], [-0.45, 0.8], [0.45, 0.8]] as const) tube(d, [-39.6 + ox - 0.08, 0.2, 26 + oz], [-39.6 + ox + 0.08, 0.2, 26 + oz], 0.2, 12, C.rubber);
  for (const s of [-0.4, 0.4]) for (let i = 0; i < 2; i++) { addWorldBeam(d, [-39.6 + s, 0.7 + i * 0.4, 25], [-39.6 + s, 1.1 + i * 0.4, 27], 0.06, 0.09, C.steelDark); addWorldBeam(d, [-39.6 + s, 1.1 + i * 0.4, 25], [-39.6 + s, 0.7 + i * 0.4, 27], 0.06, 0.09, C.steelDark); }
  addBox(d, -39.6, 1.52, 26, 1.1, 0.08, 2.3, 0, C.steelDark); for (const y of [2, 2.5]) for (const s of [-1, 1]) { addBox(d, -39.6 + s * 0.53, y, 26, 0.04, 0.04, 2.3, 0, C.yellow); addBox(d, -39.6, y, 26 + s * 1.13, 1.1, 0.04, 0.04, 0, C.yellow); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) addBox(d, -39.6 + x * 0.53, 1.6, 26 + z * 1.13, 0.04, 0.92, 0.04, 0, C.yellow);
}

/** Warnings on the black strip. They bend with the wall, a hand of slices each. */
function addWarnings(labels: MeshData): void {
  const { size } = K.sheet;
  for (const [side, s, print] of [[1, 22, "bumping"], [-1, 45, "hands"], [1, 90, "brakes"], [-1, 118, "bumping"], [1, 150, "hands"], [-1, 180, "brakes"], [1, 195, "bumping"], [-1, 232, "hands"], [1, 262, "brakes"], [-1, 276, "bumping"]] as readonly (readonly [Side, number, PrintName])[]) {
    const r = PRINT_AT[print], w = 2.7, n = 8, at = (i: number, y: number): number => {
      const p = k1At(s + side * (0.5 - i / n) * w, side * (K1_EDGE + 0.018)); // read from the track: with the lap on the left wall, against it on the right
      return vert(labels, [p.x, y, p.z], [-side * Math.cos(p.yaw), 0, side * Math.sin(p.yaw)], [(r.x + 2 + ((r.w - 4) * i) / n) / size, 1 - (r.y + (y > 0.2 ? 2 : r.h - 2)) / size], [0.75, 0.75, 0.75, 1]);
    };
    for (let i = 0; i < n; i++) { const a = at(i, 0.06), b = at(i + 1, 0.06), c = at(i + 1, 0.3), e = at(i, 0.3), nn: V = [labels.normals[a * 3]!, 0, labels.normals[a * 3 + 2]!]; tri(labels, a, b, c, nn); tri(labels, a, c, e, nn); }
  }
}

/** What the lit screens show: the race that is on, and the fastest laps of all time. */
export interface K1Boards { live: LiveScreen["paint"]; top: LiveScreen["paint"] }

export function buildK1Hall(boards: K1Boards): PlanInteriorBuild {
  const m: LobbyMeshes = { solid: emptyMesh(), detail: emptyMesh(), labels: emptyMesh(), walk: emptyMesh(), high: emptyMesh(), board: emptyMesh(), top: emptyMesh() };
  const trackGuard = emptyMesh();
  addFloorAndDeck(m.solid); addWalls(m); addRoof(m); addGantry(m); addProps(m);
  addBarriers(m.detail); addSprings(m.detail); addKerbs(m.detail); addWarnings(m.labels);
  addBarrierColliders(trackGuard);
  const seats = addLobby(m);
  screenPanel(m, -2, 4.05, HZ - 0.25, S, 4.6, false); // for the drivers, high on the north wall
  for (const data of [...Object.values(m), trackGuard]) for (let i = 0; i < data.positions.length; i += 3) { data.positions[i]! += K1_HALL.x; data.positions[i + 2]! += K1_HALL.z; }

  const door = k1World(K1_LOBBY.door), spawn = K1_LOBBY.spawn, L = K.lights;
  const exit: BuildingEntrance = { building: CONFIG.kartRace.buildingId, name: "Ride back to campus", x: door.x, y: K1_HALL.y, z: door.z, nx: 0, nz: 1, width: 2.4, height: 2.5 };
  return {
    solid: m.solid, detail: m.detail, glow: emptyMesh(), glass: emptyMesh(), walk: m.walk, guardExtensions: m.high, trackGuard,
    roomDoors: [buildGateDoor()],
    lights: L.x.flatMap((x) => L.z.map((z) => ({ ...k1World({ x, z }), y: K1_HALL.y + L.y, range: L.range, intensity: L.intensity }))),
    seats: seats.map((s) => ({ ...s, ...k1World(s) })),
    decals: { surfaceFinish: true, mesh: m.labels, size: K.sheet.size, paint: (g) => { paintPrints(g); paintFloor(g); } },
    screens: [
      { id: "Timing", mesh: m.board, width: K.screens.width, height: K.screens.height, fps: K.screens.fps, paint: boards.live },
      { id: "AllTime", mesh: m.top, width: K.screens.width, height: K.screens.height, fps: 1, paint: boards.top },
    ],
    exits: [exit],
    spawn: () => ({ ...k1World(spawn), y: K1_HALL.y, yaw: (spawn.yaw * Math.PI) / 180 }),
  };
}
