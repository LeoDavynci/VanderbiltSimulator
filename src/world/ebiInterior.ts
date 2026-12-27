import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import {
  EBI_INTERIOR_PLAN,
  type EbiInteriorPlan,
  type InteriorRoomSpec,
  type InteriorTone,
} from "../../shared/ebiInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBox, addCylinder } from "./buildingParts";
import { uwAngledSpan, uwBox, type InteriorBuild } from "./interiorParts";

export type { InteriorBuild } from "./interiorParts";

const I = CONFIG.ebiInterior;
const RAD = Math.PI / 180;
const WALL_BASE_Y = 0;

function rgba(tone: InteriorTone, shade = 1): [number, number, number, number] {
  const c = I.tones[tone];
  return [c[0] * shade, c[1] * shade, c[2] * shade, 1];
}

function addVaultedDiningCeiling(solid: MeshData, detail: MeshData, grid: number, room: InteriorRoomSpec): void {
  const [u0, u1] = room.u;
  const [w0, w1] = room.w;
  const wMid = (w0 + w1) * 0.5;
  const eave = I.diningEaveHeight;
  const ridge = I.diningRidgeHeight;
  const sheathing = rgba("mahogany", 0.92);
  const beam = rgba("walnut", 0.88);
  const endWall = rgba("plaster", 0.95);

  // Two sloped underside roof planes facing inward/downward so the hall reads like a hammer-beam cathedral ceiling.
  const slopeHalf = (w1 - w0) * 0.5;
  const slopeRise = ridge - eave;
  const slopeLen = Math.hypot(slopeHalf, slopeRise);
  const slopeTilt = Math.atan2(slopeRise, slopeHalf);
  const pitchNormal = (side: -1 | 1): V => {
    const [nx, nz] = gridPoint(grid, 0, (-side * slopeRise) / slopeLen);
    return [nx, -slopeHalf / slopeLen, nz];
  };

  for (const [side, edgeW] of [[-1, w0], [1, w1]] as const) {
    const p00 = gridPoint(grid, u0, edgeW);
    const p10 = gridPoint(grid, u1, edgeW);
    const p01 = gridPoint(grid, u0, wMid);
    const p11 = gridPoint(grid, u1, wMid);
    const n = pitchNormal(side);
    const a = vert(solid, [p00[0], eave, p00[1]], n, [0, 0], sheathing);
    const b = vert(solid, [p10[0], eave, p10[1]], n, [1, 0], sheathing);
    const c = vert(solid, [p11[0], ridge, p11[1]], n, [1, 1], sheathing);
    const d = vert(solid, [p01[0], ridge, p01[1]], n, [0, 1], sheathing);
    tri(solid, a, b, c, n);
    tri(solid, a, c, d, n);
    // Double-sided upward cap so camera raycasts never miss from above.
    const upN: V = [-n[0], -n[1], -n[2]];
    tri(solid, a, c, b, upN);
    tri(solid, a, d, c, upN);
  }

  // West and east gable triangles sealing the vaulted ends.
  for (const [endU, dir] of [[u0, 1], [u1, -1]] as const) {
    const [nx, nz] = gridPoint(grid, dir, 0);
    const n: V = [nx, 0, nz];
    const pL = gridPoint(grid, endU, w0);
    const pR = gridPoint(grid, endU, w1);
    const pT = gridPoint(grid, endU, wMid);
    const iL = vert(solid, [pL[0], eave, pL[1]], n, [0, 0], endWall);
    const iR = vert(solid, [pR[0], eave, pR[1]], n, [1, 0], endWall);
    const iT = vert(solid, [pT[0], ridge, pT[1]], n, [0.5, 1], endWall);
    tri(solid, iL, iR, iT, n);
    tri(solid, iL, iT, iR, [-nx, 0, -nz]);
  }

  // Transverse decorative timber trusses + central ridge beam.
  uwBox(detail, grid, u0, u1, wMid - 0.16, wMid + 0.16, ridge - 0.36, 0.36, beam);
  const trussCount = 5;
  for (let i = 1; i <= trussCount; i++) {
    const u = u0 + ((u1 - u0) * i) / (trussCount + 1);
    uwBox(detail, grid, u - 0.16, u + 0.16, w0 + 0.2, w1 - 0.2, eave - 0.25, 0.34, beam);
    uwBox(detail, grid, u - 0.12, u + 0.12, wMid - 0.12, wMid + 0.12, eave + 0.05, slopeRise - 0.2, beam);
    for (const side of [-1, 1] as const) {
      const rMidW = wMid + side * slopeHalf * 0.5;
      const [rx, rz] = gridPoint(grid, u, rMidW);
      const rBox = emptyMesh();
      addBox(rBox, 0, 0, 0, slopeLen, 0.24, 0.26, 0, beam);
      const yaw = grid * RAD;
      const cs = Math.cos(yaw);
      const sn = Math.sin(yaw);
      const ct = Math.cos(-side * slopeTilt);
      const st = Math.sin(-side * slopeTilt);
      const midY = (eave + ridge) * 0.5 - 0.1;
      for (let k = 0; k < rBox.positions.length; k += 3) {
        const lx = rBox.positions[k]!;
        const ly = rBox.positions[k + 1]!;
        const lz = rBox.positions[k + 2]!;
        const tx = lx * ct - ly * st;
        const ty = lx * st + ly * ct;
        const nx = rBox.normals[k]!;
        const ny = rBox.normals[k + 1]!;
        const nz = rBox.normals[k + 2]!;
        const tnx = nx * ct - ny * st;
        const tny = nx * st + ny * ct;
        vert(
          detail,
          [rx + tx * cs + lz * sn, midY + ty, rz - tx * sn + lz * cs],
          [tnx * cs + nz * sn, tny, -tnx * sn + nz * cs],
          [0, 0],
          beam,
        );
      }
      const base = detail.positions.length / 3 - rBox.positions.length / 3;
      for (const idx of rBox.indices) detail.indices.push(base + idx);
    }
  }
}

function addCofferedBeams(detail: MeshData, grid: number, room: InteriorRoomSpec): void {
  const ceil = room.ceilingHeight;
  const beamColor = rgba("mahogany", 0.9);
  const u0 = room.u[0] + 0.25;
  const u1 = room.u[1] - 0.25;
  const w0 = room.w[0] + 0.25;
  const w1 = room.w[1] - 0.25;
  const du = Math.max(0.5, u1 - u0);
  const dw = Math.max(0.5, w1 - w0);
  const cols = Math.max(2, Math.round(du / 4.2));
  const rows = Math.max(1, Math.round(dw / 4.2));
  for (let i = 1; i < cols; i++) {
    const u = u0 + (du * i) / cols;
    uwBox(detail, grid, u - 0.12, u + 0.12, w0, w1, ceil - 0.24, 0.24, beamColor);
  }
  for (let j = 1; j < rows; j++) {
    const w = w0 + (dw * j) / rows;
    uwBox(detail, grid, u0, u1, w - 0.12, w + 0.12, ceil - 0.24, 0.24, beamColor);
  }
}

function addChandelier(detail: MeshData, glow: MeshData, grid: number, u: number, w: number, ceilY: number, hangY: number, radius = 0.72): void {
  const [cx, cz] = gridPoint(grid, u, w);
  const brass = rgba("brass");
  const bulb = [1, 0.92, 0.72, 1];
  addCylinder(detail, cx, hangY, cz, 0.03, ceilY - hangY, 6, brass);
  addCylinder(detail, cx, hangY, cz, radius, 0.08, 10, brass);
  const arms = 6;
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2;
    const gx = cx + Math.sin(a) * radius;
    const gz = cz + Math.cos(a) * radius;
    addCylinder(detail, gx, hangY + 0.06, gz, 0.05, 0.08, 6, brass);
    addCylinder(glow, gx, hangY + 0.13, gz, 0.07, 0.14, 6, bulb);
  }
}

function addDiningSet(seats: FurnitureSeat[], solid: MeshData, detail: MeshData, grid: number, u: number, w: number, lengthU: number): void {
  const wood = rgba("walnut");
  const top = rgba("oakTable");
  uwBox(solid, grid, u - lengthU * 0.5, u + lengthU * 0.5, w - 0.55, w + 0.55, 0.72, 0.06, top);
  for (const side of [-1, 1] as const) {
    uwBox(solid, grid, u + side * (lengthU * 0.4), u + side * (lengthU * 0.4 + 0.1), w - 0.42, w + 0.42, 0, 0.72, wood);
  }
  const chairs = Math.max(2, Math.round(lengthU / 0.95));
  for (let i = 0; i < chairs; i++) {
    const cu = u - lengthU * 0.5 + ((i + 0.5) / chairs) * lengthU;
    for (const side of [-1, 1] as const) {
      const cw = w + side * 0.8;
      seats.push(tableSeat(gridSeat(grid, cu, cw, 0, 0, -side, CONFIG.furniture.ebiDiningHeight), 0.42, 0.78));
      uwBox(detail, grid, cu - 0.2, cu + 0.2, cw - 0.2, cw + 0.2, 0.44, 0.05, wood);
      uwBox(detail, grid, cu - 0.18, cu + 0.18, cw + side * 0.16, cw + side * 0.22, 0.44, 0.46, wood);
      uwBox(detail, grid, cu - 0.16, cu + 0.16, cw - 0.16, cw + 0.16, 0, 0.44, wood);
    }
  }
}

function addArmchair(seats: FurnitureSeat[], solid: MeshData, detail: MeshData, grid: number, u: number, w: number, faceW: 1 | -1, tone: InteriorTone = "leather"): void {
  seats.push(gridSeat(grid, u, w, 0, 0, faceW, CONFIG.furniture.ebiLoungeHeight));
  const leather = rgba(tone);
  const wood = rgba("mahogany");
  uwBox(solid, grid, u - 0.42, u + 0.42, w - 0.42, w + 0.42, 0.12, 0.34, leather);
  uwBox(detail, grid, u - 0.42, u + 0.42, w - faceW * 0.42, w - faceW * 0.24, 0.46, 0.48, leather);
  for (const s of [-1, 1] as const) {
    uwBox(detail, grid, u + s * 0.34, u + s * 0.44, w - 0.42, w + 0.42, 0.46, 0.22, leather);
  }
  uwBox(detail, grid, u - 0.38, u + 0.38, w - 0.38, w + 0.38, 0, 0.12, wood);
}

function addBookshelf(solid: MeshData, detail: MeshData, grid: number, u0: number, u1: number, w0: number, w1: number, height: number): void {
  const wood = rgba("mahogany", 0.94);
  uwBox(solid, grid, u0, u1, w0, w1, 0, height, wood);
  const tints = [rgba("bookTintA"), rgba("bookTintB"), rgba("bookTintC")];
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const y = 0.35 + r * ((height - 0.6) / rows);
    const c = tints[r % tints.length]!;
    uwBox(detail, grid, u0 + 0.06, u1 - 0.06, w0 - 0.03, w1 + 0.03, y, 0.26, c);
  }
}

function buildEbiFurniture(seats: FurnitureSeat[], plan: EbiInteriorPlan, solid: MeshData, detail: MeshData, glow: MeshData): void {
  const g = plan.grid;
  const dining = plan.rooms.find((r) => r.id === "dining");
  if (dining) {
    const uMid = (dining.u[0] + dining.u[1]) * 0.5;
    const wMid = (dining.w[0] + dining.w[1]) * 0.5;
    for (const du of [-7.5, 0.5, 8.2]) {
      for (const dw of [-3.0, 3.0]) addDiningSet(seats, solid, detail, g, uMid + du, wMid + dw, 5.2);
    }
    for (const du of [-8.0, -2.5, 3.0, 8.5]) {
      for (const dw of [-2.8, 2.8]) addChandelier(detail, glow, g, uMid + du, wMid + dw, 6.6, 4.35, 0.78);
    }
    // Round oak tables in the Dining Octagon (1010A)
    const oct = plan.rooms.find((r) => r.id === "octagon");
    if (oct) {
      const ou = (oct.u[0] + oct.u[1]) * 0.5 + 0.4;
      const ow = (oct.w[0] + oct.w[1]) * 0.5;
      const [ox, oz] = gridPoint(g, ou, ow);
      addCylinder(solid, ox, 0.72, oz, 0.95, 0.06, 12, rgba("oakTable"));
      addCylinder(solid, ox, 0, oz, 0.16, 0.72, 8, rgba("walnut"));
      addChandelier(detail, glow, g, ou, ow, 5.2, 3.6, 0.65);
    }
  }

  // Servery central food island with black granite counter, terrazzo border band, & overhead stainless exhaust hood
  const servery = plan.rooms.find((r) => r.id === "servery");
  if (servery) {
    const su = (servery.u[0] + servery.u[1]) * 0.5 - 0.5;
    const sw = (servery.w[0] + servery.w[1]) * 0.5 + 0.8;
    uwBox(solid, g, su - 2.6, su + 2.6, sw - 4.2, sw + 4.2, 0, 0.92, rgba("steel", 0.9));
    uwBox(solid, g, su - 2.7, su + 2.7, sw - 4.3, sw + 4.3, 0.92, 0.07, rgba("granite"));
    uwBox(detail, g, su - 2.5, su + 2.5, sw - 4.0, sw + 4.0, 2.55, 0.45, rgba("steel", 0.92));
    // Terrazzo perimeter border accent around the island
    for (const s of [-1, 1] as const) {
      uwBox(detail, g, su - 3.6, su + 3.6, sw + s * 5.2 - 0.12, sw + s * 5.2 + 0.12, 0, 0.008, rgba("terrazzoStripe"));
      uwBox(detail, g, su + s * 3.6 - 0.12, su + s * 3.6 + 0.12, sw - 5.2, sw + 5.2, 0, 0.008, rgba("terrazzoStripe"));
    }
  }

  // Lobby welcome rug, reception desk tucked into 1001B alcove, and lounge seating clear of the entrance path
  const lobby = plan.rooms.find((r) => r.id === "lobby");
  if (lobby) {
    const lu = (lobby.u[0] + lobby.u[1]) * 0.5 + 0.8;
    const lw = (lobby.w[0] + lobby.w[1]) * 0.5 + 0.4;
    uwBox(detail, g, lu - 2.6, lu + 2.6, lw - 2.2, lw + 2.2, 0, 0.015, rgba("carpet"));
    uwBox(solid, g, lu - 1.8, lu + 1.4, lobby.w[0] + 0.55, lobby.w[0] + 1.35, 0, 1.05, rgba("mahogany"));
    uwBox(solid, g, lu - 1.85, lu + 1.45, lobby.w[0] + 0.5, lobby.w[0] + 1.4, 1.05, 0.06, rgba("granite"));
    addArmchair(seats, solid, detail, g, lu - 1.6, lw - 0.7, 1, "leather");
    addArmchair(seats, solid, detail, g, lu + 1.6, lw - 0.7, 1, "burgundyLeather");
    uwBox(solid, g, lu - 0.7, lu + 0.7, lw + 0.2, lw + 1.0, 0, 0.45, rgba("limestone"));
    addChandelier(detail, glow, g, lu - 0.4, lw, lobby.ceilingHeight, 3.15, 0.72);
  }

  // Multi-Purpose Room (1003) brass chandeliers
  const mpr = plan.rooms.find((r) => r.id === "multipurpose");
  if (mpr) {
    const muMid = (mpr.u[0] + mpr.u[1]) * 0.5;
    const mwMid = (mpr.w[0] + mpr.w[1]) * 0.5;
    addChandelier(detail, glow, g, muMid - 3.6, mwMid, mpr.ceilingHeight, 3.15, 0.7);
    addChandelier(detail, glow, g, muMid + 3.6, mwMid, mpr.ceilingHeight, 3.15, 0.7);
  }

  // Great Room & Library (1004): red/gold Oriental rug, north Library bookshelves, west chimney fireplace, leather chairs
  const great = plan.rooms.find((r) => r.id === "greatRoom");
  if (great) {
    const gu = (great.u[0] + great.u[1]) * 0.5;
    const gwMid = (great.w[0] + great.w[1]) * 0.5;
    uwBox(detail, g, great.u[0] + 1.3, great.u[1] - 1.3, great.w[0] + 1.6, great.w[1] - 1.8, 0, 0.015, rgba("greatCarpet"));
    // Bookshelves flanking the 1000C7 north doorway against solid north Library walls
    addBookshelf(solid, detail, g, great.u[0] + 0.7, great.u[0] + 3.9, great.w[0] + 0.45, great.w[0] + 0.95, 2.95);
    addBookshelf(solid, detail, g, great.u[1] - 3.9, great.u[1] - 0.7, great.w[0] + 0.45, great.w[0] + 0.95, 2.95);
    // West masonry chimney fireplace, hearth, firebox, mantle shelf, and mahogany overmantel (leaves east windows open)
    const fpW0 = gwMid - 0.4;
    const fpW1 = gwMid + 2.0;
    const fpWMid = (fpW0 + fpW1) * 0.5;
    uwBox(solid, g, great.u[0] + 0.35, great.u[0] + 1.15, fpW0 - 0.15, fpW1 + 0.15, 0, 0.12, rgba("limestone", 0.95));
    uwBox(solid, g, great.u[0] + 0.35, great.u[0] + 0.95, fpW0, fpW1, 0.12, 1.55, rgba("limestone"));
    uwBox(detail, g, great.u[0] + 0.88, great.u[0] + 0.98, fpWMid - 0.55, fpWMid + 0.55, 0.12, 0.98, [0.12, 0.10, 0.09, 1]);
    uwBox(solid, g, great.u[0] + 0.35, great.u[0] + 1.08, fpW0 - 0.1, fpW1 + 0.1, 1.67, 0.14, rgba("limestone", 1.05));
    uwBox(detail, g, great.u[0] + 0.35, great.u[0] + 0.9, fpW0 + 0.15, fpW1 - 0.15, 1.81, 2.35, rgba("mahogany"));
    // Library reading table & Great Room tufted leather lounge chairs
    uwBox(solid, g, gu - 1.5, gu + 1.5, great.w[0] + 3.4, great.w[0] + 4.6, 0.72, 0.06, rgba("oakTable"));
    uwBox(solid, g, gu - 1.35, gu - 1.2, great.w[0] + 3.5, great.w[0] + 4.5, 0, 0.72, rgba("walnut"));
    uwBox(solid, g, gu + 1.2, gu + 1.35, great.w[0] + 3.5, great.w[0] + 4.5, 0, 0.72, rgba("walnut"));
    addArmchair(seats, solid, detail, g, gu - 1.6, fpWMid - 1.8, 1, "leather");
    addArmchair(seats, solid, detail, g, gu + 1.2, fpWMid - 1.8, 1, "burgundyLeather");
    addArmchair(seats, solid, detail, g, gu - 1.6, fpWMid + 1.8, -1, "burgundyLeather");
    addArmchair(seats, solid, detail, g, gu + 1.2, fpWMid + 1.8, -1, "leather");
    uwBox(solid, g, gu - 0.9, gu + 0.5, fpWMid - 0.4, fpWMid + 0.4, 0, 0.44, rgba("limestone"));
    for (const dw of [-5.2, 0.4, 5.8]) {
      addChandelier(detail, glow, g, gu, gwMid + dw, great.ceilingHeight, 4.1, 0.8);
    }
  }
  // South Gallery (1000C6) transverse ceiling ribs, terrazzo edge stripe, & wall sconces
  const gallery = plan.rooms.find((r) => r.id === "gallery");
  if (gallery) {
    const du = Math.abs(gallery.u[1] - gallery.u[0]);
    uwBox(detail, g, gallery.u[0] + 0.3, gallery.u[1] - 0.3, gallery.w[0] + 0.18, gallery.w[0] + 0.34, 0, 0.008, rgba("terrazzoStripe"));
    uwBox(detail, g, gallery.u[0] + 0.3, gallery.u[1] - 0.3, gallery.w[1] - 0.34, gallery.w[1] - 0.18, 0, 0.008, rgba("terrazzoStripe"));
    for (let i = 1; i < 8; i++) {
      const u = gallery.u[0] + (du * i) / 8;
      uwBox(detail, g, u - 0.11, u + 0.11, gallery.w[0], gallery.w[1], gallery.ceilingHeight - 0.22, 0.22, rgba("limestone", 0.95));
      if (i % 2 === 1) {
        uwBox(detail, g, u - 0.06, u + 0.06, gallery.w[0], gallery.w[0] + 0.14, 2.05, 0.18, rgba("brass"));
        uwBox(glow, g, u - 0.07, u + 0.07, gallery.w[0] + 0.05, gallery.w[0] + 0.16, 2.23, 0.16, [1, 0.92, 0.72, 1]);
      }
    }
  }
}

/** Pure builder for EBI's isolated 1st-floor interior map. */
export function buildEbiInterior(plan: EbiInteriorPlan = EBI_INTERIOR_PLAN): InteriorBuild {
  const solid = emptyMesh();
  const detail = emptyMesh();
  const glass = emptyMesh();
  const glow = emptyMesh();
  const g = plan.grid;
  const glassColor = [...I.glassDiffuse, 1];

  // 1. Blueprint-fitted floor and ceiling slabs + Dining vaulted roof & coffer ribs
  for (const rect of plan.floorRects) {
    uwBox(solid, g, rect.u[0], rect.u[1], rect.w[0], rect.w[1], -I.slabPad, I.slabPad, rgba(rect.floorTone));
    if (rect.ceilingKind !== "vaulted") {
      uwBox(solid, g, rect.u[0], rect.u[1], rect.w[0], rect.w[1], rect.ceilingHeight, 0.22, rgba("ceilingTile"));
    }
  }
  for (const room of plan.rooms) {
    if (room.ceilingKind === "vaulted") addVaultedDiningCeiling(solid, detail, g, room);
    else if (room.ceilingKind === "coffered") addCofferedBeams(detail, g, room);
  }

  // 2. Extracted PDF walls with unified wainscoting matched cleanly by wing
  for (const w of plan.walls) {
    if (w.zone === "dining") {
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], WALL_BASE_Y, 2.2, rgba("mahogany"));
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 2.2, 2.2, rgba("diningSage"));
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 4.4, w.h - 4.4, rgba("morrisWall"));
    } else if (w.zone === "greatRoom") {
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], WALL_BASE_Y, 1.9, rgba("mahogany"));
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 1.9, 2.9, rgba("greatTerracotta"));
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 4.8, w.h - 4.8, rgba("morrisWall"));
    } else {
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], WALL_BASE_Y, 1.2, rgba("mahogany"));
      uwBox(solid, g, w.u[0], w.u[1], w.w[0], w.w[1], 1.2, w.h - 1.2, rgba("plaster"));
    }
  }

  // Interior doorway transoms bridging ceiling height transitions (keeps tall halls sealed above lower corridors)
  const corridorRoom = plan.rooms.find((r) => r.id === "corridor");
  const greatRoom = plan.rooms.find((r) => r.id === "greatRoom");
  if (corridorRoom && greatRoom) {
    uwBox(solid, g, corridorRoom.u[0] - 0.1, corridorRoom.u[1] + 0.1, greatRoom.w[0] - 0.16, greatRoom.w[0] + 0.16, 2.75, 2.05, rgba("greatTerracotta"));
    uwBox(solid, g, corridorRoom.u[0] - 0.1, corridorRoom.u[1] + 0.1, greatRoom.w[0] - 0.16, greatRoom.w[0] + 0.16, 4.8, greatRoom.ceilingHeight - 4.8, rgba("morrisWall"));
  }
  const mprRoom = plan.rooms.find((r) => r.id === "multipurpose");
  const galleryRoom = plan.rooms.find((r) => r.id === "gallery");
  if (mprRoom && galleryRoom) {
    uwBox(solid, g, mprRoom.u[0], mprRoom.u[1], mprRoom.w[1] - 0.16, mprRoom.w[1] + 0.16, 2.75, mprRoom.ceilingHeight - 2.75, rgba("plaster"));
  }
  const entranceRoom = plan.rooms.find((r) => r.id === "entrance");
  if (entranceRoom && galleryRoom) {
    uwBox(solid, g, entranceRoom.u[1] - 0.18, entranceRoom.u[1] + 0.18, galleryRoom.w[0], galleryRoom.w[1], 2.75, entranceRoom.ceilingHeight - 2.75, rgba("plaster"));
  }

  // 3. Perimeter windows (knee wall + recessed lit glass + spandrel + mullions)
  for (const win of plan.windows) {
    uwBox(solid, g, win.u[0], win.u[1], win.w[0], win.w[1], 0, win.sill, rgba(win.tone, 0.94));
    uwBox(solid, g, win.u[0], win.u[1], win.w[0], win.w[1], win.head, win.ceil - win.head, rgba(win.tone, 0.94));
    const alongU = Math.abs(win.u[1] - win.u[0]) >= Math.abs(win.w[1] - win.w[0]);
    const gU: readonly [number, number] = alongU ? win.u : [(win.u[0] + win.u[1]) * 0.5 - 0.04, (win.u[0] + win.u[1]) * 0.5 + 0.04];
    const gW: readonly [number, number] = alongU ? [(win.w[0] + win.w[1]) * 0.5 - 0.04, (win.w[0] + win.w[1]) * 0.5 + 0.04] : win.w;
    uwBox(glass, g, gU[0], gU[1], gW[0], gW[1], win.sill, win.head - win.sill, glassColor);
    for (let i = 1; i < win.mullions; i++) {
      const t = i / win.mullions;
      if (alongU) {
        const u = win.u[0] + (win.u[1] - win.u[0]) * t;
        uwBox(solid, g, u - 0.025, u + 0.025, win.w[0], win.w[1], win.sill, win.head - win.sill, rgba("limestone"));
      } else {
        const w = win.w[0] + (win.w[1] - win.w[0]) * t;
        uwBox(solid, g, win.u[0], win.u[1], w - 0.025, w + 0.025, win.sill, win.head - win.sill, rgba("limestone"));
      }
    }
  }

  for (const aw of plan.angledWindows) {
    uwAngledSpan(solid, g, aw.a, aw.b, 0.24, 0, aw.sill, rgba(aw.tone, 0.94));
    uwAngledSpan(solid, g, aw.a, aw.b, 0.24, aw.head, aw.ceil - aw.head, rgba(aw.tone, 0.94));
    uwAngledSpan(glass, g, aw.a, aw.b, 0.1, aw.sill, aw.head - aw.sill, glassColor);
  }

  // 4. Sealed private/exterior doors
  for (const d of plan.closedDoors) {
    uwBox(solid, g, d.u[0], d.u[1], d.w[0], d.w[1], d.h, d.ceil - d.h, rgba("plaster"));
    if (d.kind === "glass") {
      uwBox(glass, g, d.u[0], d.u[1], d.w[0], d.w[1], 0, d.h, glassColor);
      uwBox(solid, g, (d.u[0] + d.u[1]) * 0.5 - 0.05, (d.u[0] + d.u[1]) * 0.5 + 0.05, d.w[0], d.w[1], 0, d.h, rgba("mahogany"));
    } else {
      uwBox(solid, g, d.u[0], d.u[1], d.w[0], d.w[1], 0, d.h, rgba("mahogany", 0.96));
    }
  }

  // 5. Furniture and architectural fixtures
  const seats: FurnitureSeat[] = [];
  buildEbiFurniture(seats, plan, solid, detail, glow);

  // 6. Interactive exit portals and spawn points
  // The glazed lobby door opens under the south arcade.
  const portals = [...plan.portals, {
    u: -49.639, w: -59.297, axis: "w", flip: false, width: 1.008, height: 2.7,
    label: "Exit to Main Courtyard", spawnU: -49.639, spawnW: -57.5, spawnTurn: 90,
  }];
  const exits: BuildingEntrance[] = portals.map((p) => {
    const [x, z] = gridPoint(g, p.u, p.w);
    const sign = p.flip ? -1 : 1;
    const [nx, nz] = p.axis === "w" ? gridPoint(g, 0, sign) : gridPoint(g, sign, 0);
    return {
      building: I.buildingId,
      name: p.label,
      x,
      z,
      y: I.elevation,
      nx,
      nz,
      width: p.width,
      height: p.height,
    };
  });

  const lights = plan.lights.map((l) => {
    const [x, z] = gridPoint(g, l.u, l.w);
    return { x, y: I.elevation + l.y, z, range: l.range, intensity: l.intensity };
  });

  const matches = (a: BuildingEntrance, b: BuildingEntrance) =>
    Math.hypot(a.x - b.x, a.z - b.z) < a.width / 2;
  const spawn = (outside: BuildingEntrance) => {
    const index = exits.findIndex((exit) => matches(exit, outside));
    // Unpaired Kirkland entrances still use the library hall, other entrances the vestibule.
    const [u] = toGrid(g, outside.x, outside.z);
    const portal = portals[index >= 0 ? index : u > 0 ? 1 : 0]!;
    const [x, z] = gridPoint(g, portal.spawnU, portal.spawnW);
    return { x, y: I.elevation, z, yaw: (g + portal.spawnTurn) * RAD };
  };

  const outsideFor: InteriorBuild["outsideFor"] = (exit, doors) => doors.find((door) => matches(exit, door));
  return { solid, detail, glass, glow, exits, lights, spawn, outsideFor, seats };
}
