// Ground-level entrance parts: doors, P32 canopy, P33 loading dock, P36 steeple (guide sections 3 and 5).
// Pure functions writing into one vertex-colored MeshData, so they cost no draw calls.
import { CONFIG } from "../core/config";
import { addUnderside, tri, vert, type GablePlan, type MeshData, type V } from "./buildingGeometry";
import { addBox, frontOf, seeded } from "./buildingParts";
import type { BuildingEntrance } from "./buildingEntrances";
import { gothicArch } from "./buildingMasonry";

const K = CONFIG.entrances;
const stone = CONFIG.landmarkParts.stone;

export type DoorStyle = "wood" | "glass" | "house";

/** Door style by facade family: F1/F2/F5 wood in stone, F3/F4/F6 glass and steel, everything else a house door. */
export function doorStyle(family: string | undefined): DoorStyle {
  if (family === "F1" || family === "F2" || family === "F5") return "wood";
  if (family === "F3" || family === "F4" || family === "F6") return "glass";
  return "house";
}

/** Point d out from the wall (negative sign flips to the back wall) and o along it; boxes use yaw with sx = depth, sz = width. */
function frame(plan: GablePlan, back: boolean) {
  const f = frontOf(plan);
  const s = back ? -1 : 1;
  const nx = f.nx * s, nz = f.nz * s;
  const cx = plan.cx + nx * plan.halfAcross, cz = plan.cz + nz * plan.halfAcross;
  const box = (m: MeshData, d0: number, d1: number, o: number, w: number, y0: number, h: number, c: readonly number[]) => {
    addBox(m, cx + nx * (d0 + d1) / 2 - nz * o, y0, cz + nz * (d0 + d1) / 2 + nx * o, d1 - d0, h, w, f.yaw, c);
  };
  return { f, box, width: f.width };
}

/** Door set into the front wall, slabs slightly proud of the facade. sill is the door threshold above baseY. Centered unless a house. */
export function addEntranceDoor(m: MeshData, plan: GablePlan, family: string | undefined, baseY: number, sill: number, wallH: number, seed: string, size?: { width: number; height: number; paint?: BuildingEntrance["paint"]; glazed?: boolean; storefront?: BuildingEntrance["storefront"]; painted?: boolean }): void {
  const k = K.door, style = size?.glazed ? "glass" : doorStyle(family);
  const { box, width } = frame(plan, false);
  const y = baseY + sill, avail = wallH - sill;
  if (!size && avail < k.minWallH) return;
  const house = style === "house";
  const dw = size?.width ?? (house ? k.houseW : k.w), dh = size?.height ?? Math.min(house ? k.houseH : k.h, avail - 0.4);
  const o = house && !size ? (seeded(seed)() * 2 - 1) * Math.max(0, width / 2 - dw - 0.5) * k.houseOffset * 2 : 0;
  const p = k.proud, e = -0.02; // inner faces sink into the wall so no gap shows
  if (size?.storefront) { // opt-in storefront: metal frame, two glass leaves, center mullion, transom, sidelights, push bars (Featheringill atrium)
    const s = K.storefront, f = s.frame, tr = s.transom, silver = size.storefront === "silver", side = silver || size.storefront === "double" || size.storefront === "slim" ? 0 : s.sidelight;
    const frameTone = silver ? s.silver : size.storefront === "ivory" || size.storefront === "double" ? CONFIG.massing.tones.bensonTrim : size.storefront === "green" ? K.green : s.metal;
    const glass = silver ? s.darkGlass : size.storefront === "uclub" || size.storefront === "slim" ? CONFIG.massing.tones.olinGlass : K.glass;
    const totalW = dw + side * 2 + f * 2;
    box(m, e, p * 0.5, o, totalW, y, dh + f, frameTone); // backing frame plate
    for (const sg of [-1, 1]) {
      box(m, e, p, o + sg * (dw / 2 + f / 2), f, y, dh + f, frameTone); // inner jambs
      if (side) {
        box(m, e, p, o + sg * (dw / 2 + f + side / 2), side - f, y + f, dh - tr - f * 2, glass); // sidelight glass
        box(m, e, p, o + sg * (totalW / 2 - f / 2), f, y, dh + f, frameTone); // outer jambs
      }
      box(m, e, p * 1.15, o + sg * dw * 0.08, f * 0.6, y + dh * 0.33, dh * 0.2, silver ? s.silver : s.metal); // push bar, one per leaf
    }
    box(m, e, p, o, dw, y, f * 0.6, frameTone); // threshold rail
    box(m, e, p, o, f * 0.8, y, dh - tr, frameTone); // center mullion
    for (const sg of [-1, 1]) box(m, e, p * 0.85, o + sg * (dw / 4 + f * 0.2), dw / 2 - f * 1.6, y + f * 0.6, dh - tr - f, glass); // glass leaves
    box(m, e, p, o, totalW, y + dh - tr - f * 0.5, f, frameTone); // transom bar
    box(m, e, p * 0.85, o, totalW - f * 2, y + dh - tr + f * 0.5, tr - f, glass); // transom glass
    box(m, e, p, o, totalW, y + dh, f, frameTone); // head
    return;
  }
  if (size?.painted) { // opt-in painted door: one bright solid leaf in a dark metal frame (Stevenson Mathematics red door)
    const s = K.painted;
    box(m, e, p * 0.5, o, dw + s.frame * 2, y, dh + s.frame, K.storefront.metal);
    box(m, e, p, o, dw, y, dh, s.color);
    box(m, e, p * 1.15, o + dw * s.handle, s.frame, y + dh * 0.42, dh * 0.12, K.storefront.metal); // pull handle
    return;
  }
  if (style === "wood") {
    const sw = k.surround;
    for (const s of [-1, 1]) box(m, e, p, o + s * (dw / 2 + sw / 2), sw, y, dh + k.lintel * 0.5, stone);
    box(m, e, p, o, dw + sw * 2, y + dh, k.lintel, stone);
    for (const s of [-1, 1]) box(m, e, p * 0.5, o + s * dw / 4, dw / 2 - 0.03, y, dh, size?.paint ? CONFIG.entrances[size.paint] : CONFIG.entrances.wood);
  } else if (style === "glass") {
    box(m, e, p * 0.7, o, dw + 0.2, y, dh + 0.15, K.steel);
    for (const s of [-1, 1]) box(m, e, p, o + s * dw / 4, dw / 2 - 0.1, y + 0.05, dh - 0.1, K.glass);
  } else {
    box(m, e, p * 0.4, o, dw, y, dh, K.houseDoor);
    box(m, e, p * 0.7, o, dw + 0.3, y + dh, 0.15, CONFIG.landmarkParts.white); // simple trim over the door
  }
}

export function doorPlan(door: BuildingEntrance): GablePlan {
  return { cx: door.x, cz: door.z, ax: -door.nz, az: door.nx, half: door.width / 2, halfAcross: 0, rectangularity: 1, front: [door.nx, door.nz] };
}

/** Opt-in Buttrick Hall doors: every door of that building is one of these, never the family default. */
function addButtrickDoor(mesh: MeshData, door: BuildingEntrance): void {
  const B = K.buttrick, { nx, nz, x, z, y, width: dw, height: dh } = door, arch = door.arch ?? 0;
  const normal: V = [nx, 0, nz];
  const { box } = frame(doorPlan(door), false);
  const p = CONFIG.massing.archDoor.projection, d1 = p + B.step, d2 = p + B.step * 2, spring = dh - arch;
  const headAt = (t: number): number => spring + arch * (door.pointed ? gothicArch(t) : Math.sqrt(Math.max(0, 1 - t * t)));
  /** Arched panel at depth d: straight jambs to the spring, then the head. */
  const face = (width: number, height: number, rise: number, d: number, color: readonly number[]): void => {
    const half = width / 2, n = CONFIG.massing.archDoor.samples;
    const top = Array.from({ length: n + 1 }, (_, i) => {
      const t = 1 - (2 * i) / n;
      return [half * t, height - rise + rise * (door.pointed ? gothicArch(t) : Math.sqrt(Math.max(0, 1 - t * t)))];
    });
    const points = [[-half, 0], [half, 0], ...top];
    const ids = points.map(([s, h]) => vert(mesh, [x + nx * d - nz * s!, y + h!, z + nz * d + nx * s!], normal, [0, 0], color));
    for (let i = 1; i < ids.length - 1; i++) tri(mesh, ids[0]!, ids[i]!, ids[i + 1]!, normal);
  };
  /** Upright bars inside the arched head, evenly spaced. */
  const headBars = (n: number, color: readonly number[]): void => {
    for (let i = 1; i <= n; i++) {
      const t = (2 * i) / (n + 1) - 1;
      box(mesh, d1, d2, dw * t / 2, B.bar * 0.7, y + spring, headAt(t) - spring, color);
    }
  };
  if (door.buttrick === "entrance") {
    const e = B.entrance;
    face(dw + B.frame * 2, dh + B.frame, arch + B.frame, p, B.woodFrame);
    face(dw, dh, arch, d1, B.wood);
    box(mesh, d1, d2, 0, dw, y + spring - B.bar / 2, B.bar, B.woodFrame); // transom rail at the spring
    box(mesh, d1, d2, 0, B.bar, y, spring, B.woodFrame); // meeting stile
    headBars(e.headBars, B.woodFrame);
    const leaf = dw / 2 - B.bar, pw = leaf / e.columns, ph = spring * (e.paneTo - e.paneFrom) / e.rows;
    for (const side of [-1, 1]) {
      const c = side * (B.bar / 2 + leaf / 2);
      for (let r = 0; r < e.rows; r++) for (let col = 0; col < e.columns; col++) {
        box(mesh, d1, d2, c - leaf / 2 + pw * (col + 0.5), pw - e.gap, y + spring * e.paneFrom + ph * r + e.gap / 2, ph - e.gap, B.pane);
      }
      for (const k of [0, 1]) box(mesh, d1, d2, c, leaf - 0.16, y + 0.12 + k * spring * e.panelTo / 2, spring * e.panelTo / 2 - 0.12, B.panel); // raised panels
    }
    return;
  }
  if (door.buttrick === "court") {
    const c = B.court;
    face(dw + B.frame * 2, dh + B.frame, arch + B.frame, p, B.bronze);
    face(dw - B.bar, dh - B.bar / 2, arch - B.bar / 2, d1, B.darkGlass);
    box(mesh, d1, d2, 0, B.bar, y, headAt(0), B.bronze); // meeting mullion to the crown
    for (const h of [spring - B.bar / 2, spring * c.rail]) box(mesh, d1, d2, 0, dw, y + h, B.bar, B.bronze);
    headBars(c.headBars, B.bronze);
    for (const side of [-1, 1]) box(mesh, d2, d2 + B.bar, side * B.bar * 1.5, B.bar * 0.5, y + spring * c.rail - c.pull, c.pull, B.metal); // pulls
    return;
  }
  if (door.buttrick === "metal") { // one flush leaf in a plain steel frame with a lever
    const m = B.flush;
    box(mesh, -0.02, p, 0, dw + B.frame, y, dh + B.frame / 2, B.bronze);
    box(mesh, -0.02, d1, 0, dw - B.bar, y, dh - B.bar / 2, door.paint ? K[door.paint] : m.color);
    box(mesh, d1, d2 + B.bar, dw / 2 - 0.12, 0.14, y + m.lever, B.bar * 0.5, B.metal);
    return;
  }
  // Square headed doors: a bronze frame plate, then the leaves.
  box(mesh, -0.02, p, 0, dw + B.frame * 2, y, dh + B.frame, B.bronze);
  if (door.buttrick === "side") {
    const s = B.side, leaf = dw * s.leaf, lit = dw - leaf, below = dh - s.transom;
    box(mesh, -0.02, d1, -dw / 2 + leaf / 2, leaf - B.bar, y + B.bar / 2, below - B.bar, B.glass);
    box(mesh, -0.02, d1, dw / 2 - lit / 2, lit - B.bar, y + B.bar / 2, below - B.bar, B.glass);
    box(mesh, -0.02, d1, 0, dw - B.bar, y + below + B.bar / 2, s.transom - B.bar, B.glass);
    for (let i = 1; i < s.transomLights; i++) box(mesh, d1, d2, -dw / 2 + dw * i / s.transomLights, B.bar * 0.6, y + below, s.transom, B.bronze); // transom bars
    box(mesh, d1, d2, -dw / 2 + leaf * 0.2, leaf * 0.5, y + below * 0.45, B.bar * 0.6, B.metal); // push bar
    return;
  }
  if (door.buttrick === "pair") {
    const s = B.pair, leaf = dw / 2 - B.bar / 2;
    for (const side of [-1, 1]) {
      const c = side * (B.bar / 2 + leaf / 2);
      box(mesh, -0.02, d1, c, leaf - B.bar, y + B.bar, dh - B.bar * 2, B.glass);
      box(mesh, d1, d2, c, leaf - B.bar, y + dh * s.rail, B.bar * 0.6, B.bronze); // push rail
      box(mesh, d2, d2 + B.bar, side * B.bar * 1.5, B.bar * 0.5, y + dh * 0.45, s.pull, B.metal); // pulls at the meeting stiles
    }
    return;
  }
  const s = B.service, below = dh - s.transom, leaf = dw / 2 - B.bar / 2;
  box(mesh, -0.02, d1, 0, dw - B.bar, y + below + B.bar / 2, s.transom - B.bar, B.glass);
  for (const side of [-1, 1]) {
    const c = side * (B.bar / 2 + leaf / 2);
    box(mesh, -0.02, d1, c, leaf - B.bar / 2, y, below, B.rust);
    box(mesh, d1, d2, c, leaf * 0.4, y + below * s.light[0], below * (s.light[1] - s.light[0]), B.glass); // vision light
    box(mesh, d1, d2, c, leaf - 0.12, y + 0.05, s.kick, B.metal); // kick plate
  }
}

export function addSitedEntranceDoor(mesh: MeshData, door: BuildingEntrance, family?: string): void {
  if (door.visual === false) return;
  if (door.buttrick) {
    addButtrickDoor(mesh, door);
    return;
  }
  if (!door.arch) {
    addEntranceDoor(mesh, doorPlan(door), family, door.y, 0, door.height, door.building, door);
    return;
  }
  const { nx, nz, x, z, y, arch } = door;
  const { frame: trim, projection, leafOffset, samples } = CONFIG.massing.archDoor;
  const normal: V = [nx, 0, nz];
  const face = (width: number, height: number, d: number, color: readonly number[]): void => {
    const half = width / 2;
    const top = Array.from({ length: samples + 1 }, (_, i) => {
      const a = i * Math.PI / samples;
      const t = door.pointed ? 1 - (2 * i) / samples : Math.cos(a);
      return [half * t, height - arch + arch * (door.pointed ? gothicArch(t) : Math.sin(a))];
    });
    const points = [[-half, 0], [half, 0], ...top];
    const indices = points.map(([s, h]) => vert(mesh, [x + nx * d - nz * s!, y + h!, z + nz * d + nx * s!], normal, [0, 0], color));
    for (let i = 1; i < indices.length - 1; i++) tri(mesh, indices[0]!, indices[i]!, indices[i + 1]!, normal);
  };
  face(door.width + trim * 2, door.height + trim, projection, stone);
  const { fanlight } = door;
  face(door.width, door.height, projection + leafOffset,
    door.iron ? CONFIG.landmarkParts2.dark : door.paint ? CONFIG.entrances[door.paint] : fanlight ? CONFIG.massing.tones.white : K.wood);
  const { box } = frame(doorPlan(door), false);
  const { door: detail } = CONFIG.massing.collegiate;
  const depth = projection + leafOffset;
  if (door.iron) {
    const barColor = CONFIG.massing.tones.slate;
    for (let i = 1; i <= detail.ironBars; i++) {
      const t = (2 * i) / (detail.ironBars + 1) - 1;
      const height = door.height - arch + arch * gothicArch(t);
      const barWidth = t === 0 ? 2.4 * detail.barWidth : detail.barWidth;
      box(mesh, depth, depth + detail.barDepth, door.width * t / 2, barWidth, y, height, barColor);
    }
    for (const level of detail.crossbars) box(mesh, depth, depth + detail.barDepth * 2, 0, door.width, y + door.height * level, detail.barWidth * 2, barColor);
  } else if (fanlight) {
    const { margin, spokes, rows, columns } = CONFIG.massing.archDoor.fanlight;
    const trimTone = CONFIG.massing.tones.white, glass = CONFIG.massing.tones.glass;
    const paneDepth = depth + leafOffset, spring = y + door.height - arch;
    const radius = door.width / 2 - margin;
    const point = (distance: number, high: number): V =>
      [x + nx * paneDepth + nz * distance, high, z + nz * paneDepth - nx * distance];
    const pivot = point(0, spring + margin);
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI / spokes, b = (i + 1) * Math.PI / spokes;
      const arcPoint = (angle: number): V => point(radius * Math.cos(angle), spring + (arch - margin) * Math.sin(angle));
      const triangle = [pivot, arcPoint(a + margin / 3), arcPoint(b - margin / 3)];
      const ids = triangle.map((p) => vert(mesh, p, normal, [0, 0], glass));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, normal);
    }
    const paneH = (spring - y - margin * 2) / (rows + 1);
    const paneW = (door.width - margin * 2) / columns;
    for (let row = 1; row <= rows; row++) for (let col = 0; col < columns; col++) {
      box(mesh, depth, paneDepth, -radius + paneW * (col + 0.5), paneW - margin, y + paneH * row,
        paneH - margin, glass);
    }
    box(mesh, depth, paneDepth + leafOffset, 0, door.width, spring - margin / 2, margin, trimTone);
  } else if (door.glazed) {
    const g = CONFIG.massing.archDoor.glazing;
    const span = door.width * g.span, width = span / g.columns;
    for (let row = 0; row < g.rows; row++) for (let col = 0; col < g.columns; col++) {
      box(mesh, depth, depth + g.depth, -span / 2 + width * (col + 0.5), width - g.gap,
        y + door.height * (g.sill + row * g.paneH), door.height * g.paneH - g.gap, CONFIG.massing.tones.glass);
    }
  }
  if (door.hood) {
    const { hoodOver, hoodRise, hoodWidth } = detail;
    const length = door.width / 2 + trim + hoodOver;
    const at = (s: number, h: number): V => [x + nx * depth - nz * s, y + h, z + nz * depth + nx * s];
    const spring = door.height - arch / 2, peak = door.height + hoodRise;
    for (const side of [-1, 1]) {
      const start = side * length;
      box(mesh, 0, projection, start, hoodWidth * 2, y, spring, stone);
      const points = [at(start, spring), at(0, peak), at(0, peak + hoodWidth), at(start, spring + hoodWidth)];
      const ids = points.map((p) => vert(mesh, p, normal, [0, 0], stone));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, normal);
      tri(mesh, ids[0]!, ids[2]!, ids[3]!, normal);
    }
  }
}

/** Entrance canopy (P32): flat steel slab with a glass inset, on two columns at the outer corners. Skipped when the wall is too low. */
export function addEntranceCanopy(m: MeshData, plan: GablePlan, baseY: number, sill: number, eaveY: number): boolean {
  const k = K.canopy;
  const top = Math.min(baseY + sill + k.clear, eaveY - 0.3);
  if (eaveY - baseY < k.minWallH || top <= baseY + sill + K.door.h) return false;
  const { box } = frame(plan, false);
  const w = K.door.w + 2 * k.overhang;
  box(m, 0, k.depth, 0, w, top - k.thick, k.thick, K.steel);
  box(m, 0.1, k.depth - 0.1, 0, w - 0.4, top - k.thick + 0.01, k.thick + 0.02, K.glass);
  for (const s of [-1, 1]) box(m, k.depth - 0.25, k.depth - 0.25 + k.post, s * (w / 2 - 0.2), k.post, baseY - 0.1, top - baseY + 0.1 - k.thick, K.steel);
  return true;
}

/** Loading dock (P33) on the back wall: dark recess, roll door, platform and two bumpers. Skipped when the wall is too low. */
export function addLoadingDock(m: MeshData, plan: GablePlan, baseY: number, eaveY: number, seed: string): boolean {
  const k = K.dock;
  if (eaveY - baseY < k.minWallH) return false;
  const { box, width } = frame(plan, true);
  const o = (seeded(seed)() < 0.5 ? -1 : 1) * Math.max(0, width / 2 - k.bayW) * k.sideOffset * 2;
  const y = baseY + k.platformH, h = Math.min(k.bayH, eaveY - y - 0.3);
  box(m, -0.02, 0.08, o, k.bayW + 0.4, y - 0.05, h + 0.1, K.steel); // recess surround
  box(m, -0.02, 0.14, o, k.bayW - 0.2, y, h - 0.1, K.rollDoor);
  box(m, -0.02, k.platformDepth, o, k.bayW + 0.8, baseY - 0.2, k.platformH + 0.2, K.slab);
  for (const s of [-1, 1]) box(m, k.platformDepth, k.platformDepth + k.bumper, o + s * (k.bayW / 2 - 0.3), 0.3, y - 0.7, 0.5, K.bumper);
  return true;
}

/** Octagonal steeple (P36): short drum plus 8-sided cone, 3 to 8 m tall, at the plan center on the roof. */
export function addSteeple(m: MeshData, plan: GablePlan, roofY: number): number {
  const k = K.steeple;
  const r = Math.min(k.maxRadius, plan.halfAcross * k.radiusFrac);
  const h = Math.min(k.maxH, Math.max(k.minH, plan.halfAcross * 2 * k.hFrac));
  const drum = h * k.drumFrac, ring = Array.from({ length: k.seg }, (_, i) => (i / k.seg) * Math.PI * 2);
  const at = (a: number, rr: number, y: number): V => [plan.cx + Math.sin(a) * rr, y, plan.cz + Math.cos(a) * rr];
  const wall = K.slab, cap = K.cap;
  for (let i = 0; i < k.seg; i++) {
    const a0 = ring[i]!, a1 = a0 + (Math.PI * 2) / k.seg, am = (a0 + a1) / 2;
    const n: V = [Math.sin(am), 0, Math.cos(am)];
    const q = [at(a0, r, roofY), at(a1, r, roofY), at(a1, r, roofY + drum), at(a0, r, roofY + drum)].map((p) => vert(m, p, n, [0, 0], wall));
    tri(m, q[0]!, q[1]!, q[2]!, n);
    tri(m, q[0]!, q[2]!, q[3]!, n);
    const cn: V = [Math.sin(am) * (h - drum), r, Math.cos(am) * (h - drum)]; // slope normal, normalized by tri/vert users
    const len = Math.hypot(cn[0], cn[1], cn[2]);
    const nn: V = [cn[0] / len, cn[1] / len, cn[2] / len];
    const t = [at(a0, r * 1.15, roofY + drum), at(a1, r * 1.15, roofY + drum), at(0, 0, roofY + h)].map((p) => vert(m, p, nn, [0, 0], cap));
    tri(m, t[0]!, t[1]!, t[2]!, nn);
  }
  addUnderside(m, ring.map((a) => at(a, r * 1.15, roofY + drum)), cap);
  return h;
}
