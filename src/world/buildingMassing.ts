// Photo-fit massing: turns a spec's volumes into walls, roofs and a tower. Pure math plus mesh writes, no Babylon.
import { CONFIG } from "../core/config";
import { addGabledWall } from "./gabledWall";
import { addChapelFront } from "./chapelFront";
import { addBronzeTree } from "./bronzeTree";
import { gridPoint, toGrid } from "../../shared/grid";
import { paintedType, WINDOW_TYPES, type WindowType } from "../../shared/windowTypes";
import { addBeam } from "./interiorParts";
import { addWaveRoof } from "./waveRoof";
import { addSail } from "./buildingSails";
import { addSculpture, addTube } from "./buildingSculpture";
import { addCantedWindow } from "./buildingCantedWindows";
import { addBoulder, type BoulderKind } from "./boulderGeometry";
import { addGardenStone, isGardenStone } from "./gardenStones";
import { addGrassTuft } from "./grassTufts";
import { addGardenKit } from "./gardenFurniture";
import { addGardenPatch, addGardenPlant } from "./gardenPlants";
import { addBroadwayTrim } from "./broadwayTrim";
import { addCentennialBuilding } from "./centennialBuildings";
import { addMidtownPart } from "./midtownBuildings";
import { addMedicalDrive } from "./medicalDrive";
import { addWallBands } from "./wallBands";
import { addCourtWall } from "./warrenFacade";
import { addWarrenGarden } from "./warrenGarden";
import { addWarrenCourt } from "./warrenCourt";
import { addEskind } from "./eskindExterior";
import { addLangford } from "./langfordExterior";
import type { ArchDoor, ArchHood, Loggia, Massing, Portico, Ramp, Slab, Stair, Volume } from "../../shared/buildingSpecs";
import { addUnderside, addWallFace, type WallFinish, addFlatRoof, addWalls, detailOf, appendMesh, emptyMesh, levelsOf, markForSnow, tri, vert, type Earcut, type GablePlan, type MeshData, type Pt, type RoofSlope, type V } from "./buildingGeometry";
import { addPassage, addRoofCoping, addStoneCrown, addStoneRibs, face, gothicArch } from "./buildingMasonry";
import { addCloisterBay, addCoveredVault } from "./buildingVault";
import { addSlabSide } from "./slabSide";
import { addLight, addModeledWindow, addReflection, canModel, windowLook, type WallFrame } from "./windowModels";
import { addAshlarPlinth, addFeatureWindow, addGableDormers, addOpenLantern, addQuoins, featureWindowFace, towerWindows } from "./buildingCollegiate";
import { addBelfryCrown, addBelfryShaft } from "./buildingBelfry";
import { addGroundPavement, addPaverField, addPavingBase, pavementLift, raisedGround } from "./buildingPaving";
import { addBedLitter, addPavingCourse, bedPatch, isBedTone, plantingGround } from "./gardenPaving";
import { addGardenWall } from "./gardenWall";
import { addCafeTable, addCourtFinish } from "./buildingCafe";
import { addSitedWalls, terrainSurfaceAt, type PaintedWindow } from "./buildingFacadeGrade";
import { doorOpening, openingsOverlap, windowAgainstCorner, windowBeyondWall, type FacadeOpening } from "./buildingFacadeOpenings";
import type { BuildingEntrance } from "./buildingEntrances";
import { addArcWall, addBattlement, addEntranceStair, addParapetGable, addPicketFence, addPortal, stairProfile } from "./buildingParts2";
import { bufferPolyline } from "./pathsGeometry";
import { addPathRamp } from "./pathRamp";
import { addBand, addBox, addClockTower, addCylinder, addDome, addParapet, addPlinthAndBands, addPyramid } from "./buildingParts";

import { addWestEndTower } from "./westEndTower";
import { addSpiralStair } from "./spiralStair";
import { addMansardDormer, addMansardRoof, addTurretRoof } from "./buildingMansard";
import { addStadiumBowl } from "./stadiumBowl";
import { addCurtainGable, addRoofStrips } from "./recCenterParts";
import { isUniformBrickTone } from "./facadeKeys";

const F = CONFIG.facade;
const K = CONFIG.landmarkParts;
const M = CONFIG.massing;
const RAD = Math.PI / 180;

export { gridPoint }; // lives in shared/grid.ts so the lidar fitter uses the same math

export function volumeRing(grid: number, v: Volume): Pt[] {
  const [u0, u1] = v.u, [w0, w1] = v.w;
  const c = v.chamfer ?? 0;
  const corners = v.outline ?? (c > 0
    ? [[u0 + c, w0], [u1 - c, w0], [u1, w0 + c], [u1, w1 - c], [u1 - c, w1], [u0 + c, w1], [u0, w1 - c], [u0, w0 + c]] as Pt[]
    : [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] as Pt[]);
  const uc = (u0 + u1) / 2, wc = (w0 + w1) / 2, [cx, cz] = gridPoint(grid, uc, wc);
  return v.turn && !v.outline
    ? corners.map(([u, w]) => { const [x, z] = gridPoint(grid + v.turn!, u - uc, w - wc); return [cx + x, cz + z] as Pt; })
    : corners.map(([u, w]) => gridPoint(grid, u, w));
}

export function volumePlan(grid: number, v: Volume): GablePlan {
  const alongU = v.ridgeAlong === "u", g = grid + (v.turn ?? 0);
  const [cx, cz] = gridPoint(grid, (v.u[0] + v.u[1]) / 2, (v.w[0] + v.w[1]) / 2);
  const [ax, az] = alongU ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1);
  const du = (v.u[1] - v.u[0]) / 2, dw = (v.w[1] - v.w[0]) / 2;
  return { cx, cz, ax, az, half: alongU ? du : dw, halfAcross: alongU ? dw : du, rectangularity: 1 };
}

/** Hipped roof over a gable plan: four slopes, ridge shortened by the half width at both ends (45 degree hips). */
export function addHipRoof(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], overhang = 0.3, glazed = false,
  seams?: { seam: number; rib: number; ribDark: number; hipLift: number }): void {
  const px = -p.az, pz = p.ax;
  const L = p.half + overhang, W = p.halfAcross + overhang, R = Math.max(0, L - W);
  if (seams && !glazed) addHipSeams(m, p, eaveY, ridgeH, rgba, L, W, R, seams);
  const pt = (s: number, t: number, y: number, len = L): V => [p.cx + p.ax * len * s + px * W * t, y, p.cz + p.az * len * s + pz * W * t];
  addUnderside(m, [pt(-1, -1, eaveY), pt(1, -1, eaveY), pt(1, 1, eaveY), pt(-1, 1, eaveY)]);
  const ry = eaveY + ridgeH;
  const roofFace = (pts: V[]): void => {
    const [a, b, c] = pts as [V, V, V];
    const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    face(m, pts, n, glazed ? M.roofGlass.frameColor : rgba);
    if (!glazed) return;
    const [left, right, ridgeRight] = pts as [V, V, V];
    const ridgeLeft = pts[3] ?? ridgeRight;
    const glass = M.roofGlass;
    const span = Math.hypot(right[0] - left[0], right[2] - left[2]);
    const cols = Math.max(1, Math.round(span / glass.pane));
    const rows = Math.max(1, Math.round(Math.hypot(W, ridgeH) / glass.pane));
    const panePoint = (u: number, v: number): V => {
      const p: V = [0, 0, 0];
      for (const k of [0, 1, 2] as const) {
        const eave = left[k] + (right[k] - left[k]) * u;
        const ridge = ridgeLeft[k] + (ridgeRight[k] - ridgeLeft[k]) * u;
        p[k] = eave + (ridge - eave) * v + n[k] * glass.lift;
      }
      return p;
    };
    const inset = glass.frame / (2 * glass.pane);
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const u0 = (col + inset) / cols, u1 = (col + 1 - inset) / cols;
      const v0 = (row + inset) / rows, v1 = (row + 1 - inset) / rows;
      face(detailOf(m), [panePoint(u0, v0), panePoint(u1, v0), panePoint(u1, v1), panePoint(u0, v1)], n, glass.glazing);
    }
  };
  for (const t of [-1, 1]) {
    const front = [pt(-1, t, eaveY), pt(1, t, eaveY), pt(1, 0, ry, R)];
    if (R > 0) front.push(pt(-1, 0, ry, R));
    roofFace(front);
  }
  for (const s of [-1, 1]) roofFace([pt(s, -1, eaveY), pt(s, 1, eaveY), pt(s, 0, ry, R)]);
}

/** Opt-in standing seams on a hip roof (Divinity School copper): dark ribs run from the eave straight up each slope and stop at the hip line. */
function addHipSeams(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], L: number, W: number, R: number,
  s: { seam: number; rib: number; ribDark: number; hipLift: number }): void {
  const det = detailOf(m), px = -p.az, pz = p.ax;
  const dark = [rgba[0]! * s.ribDark, rgba[1]! * s.ribDark, rgba[2]! * s.ribDark, 1];
  const at = (along: number, across: number, y: number): V => [p.cx + p.ax * along + px * across, y + s.hipLift, p.cz + p.az * along + pz * across];
  const strip = (a: V, b: V, c: V, d: V): void => {
    const e1: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2: V = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: V = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    face(det, [a, b, c, d], n, dark);
  };
  const run = L - R; // plan distance from an end eave to the ridge end, equal to W unless the hip is a pyramid
  for (const t of [-1, 1]) { // long slopes: rib at along x climbs from across W to the hip line
    for (const [, r0, r1] of seamPanels(2 * L, s.seam, s.rib).slice(0, -1)) {
      const x0 = -L + r0, x1 = -L + r1, x = (x0 + x1) / 2;
      const top = Math.abs(x) > R ? W * (Math.abs(x) - R) / run : 0;
      if (top >= W - s.rib) continue;
      const y = (a: number): number => eaveY + ridgeH * (1 - a / W);
      strip(at(x0, t * W, eaveY), at(x1, t * W, eaveY), at(x1, t * top, y(top)), at(x0, t * top, y(top)));
    }
  }
  for (const e of [-1, 1]) { // end slopes: rib at across c runs in from the end eave to the hip line
    for (const [, r0, r1] of seamPanels(2 * W, s.seam, s.rib).slice(0, -1)) {
      const c0 = -W + r0, c1 = -W + r1, c = (c0 + c1) / 2;
      const stop = R + run * Math.abs(c) / W;
      if (stop >= L - s.rib) continue;
      const y = (along: number): number => eaveY + ridgeH * (L - along) / run;
      strip(at(e * L, c0, eaveY), at(e * L, c1, eaveY), at(e * stop, c1, y(stop)), at(e * stop, c0, y(stop)));
    }
  }
}

/** Panel breakpoints along a slope of length `len`: n equal panels, each ending in a rib of width `rib`. Returns [start, ribStart, end] per panel. */
export function seamPanels(len: number, spacing: number, rib: number): [number, number, number][] {
  const n = Math.max(1, Math.round(len / spacing)), step = len / n;
  return Array.from({ length: n }, (_, i): [number, number, number] => [i * step, (i + 1) * step - rib, (i + 1) * step]);
}

/** Gable roof with slate or seams, brick ends, and an optional flat ridge. */
export function addSeamGableRoof(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], seams = true, closedEaves = false, slateTiles = false, ridgeFlat = 0, crestColor: readonly number[] = M.tones.patio, gableGlazing?: number, gableColor: readonly number[] = M.gableBrick, rakeColor: readonly number[] = M.tones.stone, fine: boolean | { seam: number; rib: number; ribDark: number } = false, rakeWidth: number = M.gable.coping, sideOver?: number, finish?: WallFinish): void {
  const G = typeof fine === "object" ? { ...M.gable, ...fine } : fine ? { ...M.gable, seam: M.gable.fineSeam, rib: M.gable.fineRib } : M.gable, px = -p.az, pz = p.ax, L = p.half + G.endOver, W = p.halfAcross + (sideOver ?? G.sideOver), ry = eaveY + ridgeH;
  const pt = (s: number, t: number, y: number, w = W): V => [p.cx + p.ax * s + px * w * t, y, p.cz + p.az * s + pz * w * t];
  const dark = [rgba[0]! * G.ribDark, rgba[1]! * G.ribDark, rgba[2]! * G.ribDark, 1];
  const crest = ridgeFlat / 2;
  const run = W - crest, l = Math.hypot(ridgeH, run);
  const top = (s: number, t: number): V => pt(s, t, ry, crest);
  if (crest) {
    const n: V = [0, 1, 0];
    const a = vert(m, top(-L, -1), n, [0, 0], crestColor);
    const b = vert(m, top(L, -1), n, [0, 0], crestColor);
    const c = vert(m, top(L, 1), n, [0, 0], crestColor);
    const d = vert(m, top(-L, 1), n, [0, 0], crestColor);
    tri(m, a, b, c, n); tri(m, a, c, d, n);
  }
  for (const t of [-1, 1]) {
    const n: V = [(px * ridgeH * t) / l, run / l, (pz * ridgeH * t) / l];
    const quad = (s0: number, s1: number, c: readonly number[]): void => {
      const a = vert(m, pt(s0, t, eaveY), n, [0, 0], c), b = vert(m, pt(s1, t, eaveY), n, [0, 0], c);
      const e = vert(m, top(s1, t), n, [0, 0], c), d = vert(m, top(s0, t), n, [0, 0], c);
      tri(m, a, b, e, n); tri(m, a, e, d, n);
    };
    if (slateTiles) {
      quad(-L, L, rgba); // plain roof plane to collide with: thousands of tile triangles are far too slow to ray test
      const det = detailOf(m), LIFT = 0.08;
      const slate = F.rothschildMasonry.slate;
      const rows = Math.ceil(l / slate.course);
      const tilePoint = (s: number, row: number): V => { const q = pt(s, t, eaveY + ridgeH * row / rows, W - run * row / rows); return [q[0] + n[0] * LIFT, q[1] + n[1] * LIFT, q[2] + n[2] * LIFT]; };
      for (let row = 0; row < rows; row++) for (let x = -L - (row % 2) * slate.tile / 2, tile = 0; x < L; x += slate.tile, tile++) {
        const a = Math.max(-L, x), b = Math.min(L, x + slate.tile);
        const shade = slate.variation[Math.abs(row * 7 + tile * 13 + Math.floor(p.cx)) % slate.variation.length]!;
        const color = [rgba[0]! * shade, rgba[1]! * shade, rgba[2]! * shade, 1];
        const cut = Math.min(b, a + slate.seam);
        for (const [from, to, tone] of [[a, cut, dark], [cut, b, color]] as const) {
          if (to - from < 1e-6) continue;
          const i = vert(det, tilePoint(from, row), n, [0, 0], tone), j = vert(det, tilePoint(to, row), n, [0, 0], tone);
          const k = vert(det, tilePoint(to, row + 1), n, [0, 0], tone), h = vert(det, tilePoint(from, row + 1), n, [0, 0], tone);
          tri(det, i, j, k, n); tri(det, i, k, h, n);
        }
      }
    }
    else if (!seams) quad(-L, L, rgba);
    else for (const [a, r, b] of seamPanels(2 * L, G.seam, G.rib)) {
      quad(-L + a, -L + r, rgba);
      quad(-L + r, -L + b, dark);
    }
  }
  for (const s of [-1, 1]) {
    const n: V = [p.ax * s, 0, p.az * s];
    const end = (len: number, w: number, h: number, c: readonly number[]): void => {
      const a = vert(m, pt(s * len, -1, eaveY, w), n, [0, 0], c), b = vert(m, pt(s * len, 1, eaveY, w), n, [0, 0], c), e = vert(m, pt(s * len, -1, eaveY + h, crest), n, [0, 0], c);
      if (crest) {
        const d = vert(m, pt(s * len, 1, eaveY + h, crest), n, [0, 0], c);
        tri(m, a, b, d, n); tri(m, a, d, e, n);
      } else tri(m, a, b, e, n);
    };
    if (gableGlazing) {
      const glassPlane = p.half, look = windowLook(pt(s * glassPlane, 0, eaveY), 1);
      const f: WallFrame = { normal: n, pt: (across, up, out) => pt(s * (glassPlane + out), across / W, eaveY + up) };
      const head = (across: number) => ridgeH * Math.min(1, (W - Math.abs(across)) / run);
      for (let i = 0; i < gableGlazing; i++) {
        const l = W * (2 * i / gableGlazing - 1), r = l + 2 * W / gableGlazing;
        const pane = ([[l, 0], [r, 0], [r, head(r)], [l, head(l)]] as const).filter(([, y], k) => k < 2 || y > 1e-6); // an even count puts the ridge on a rib
        addLight(m, f, pane, 0, "pane", { ...look, shade: 0 });
        addReflection(m, f, pane, CONFIG.windowModels.reflection - CONFIG.windowModels.light, look);
      }
      const frame = M.collegiate.window.mullion;
      const surface = glassPlane + M.collegiate.window.reveal;
      const paneTop = (t: number) => eaveY + ridgeH * Math.min(1, W * (1 - Math.abs(t)) / run);
      for (let i = 1; i < gableGlazing; i++) {
        const t = 2 * i / gableGlazing - 1;
        const a = t - frame / (2 * W), b = t + frame / (2 * W);
        face(m, [pt(s * surface, a, eaveY), pt(s * surface, b, eaveY),
          pt(s * surface, b, paneTop(b)), pt(s * surface, a, paneTop(a))], n, M.tones.stone);
      }
    } else {
      end(L - 0.02, W + rakeWidth, ridgeH + rakeWidth * 2, rakeColor);
      if (finish) {
        const points = [pt(s * L, -1, eaveY), pt(s * L, 1, eaveY)];
        if (crest) points.push(pt(s * L, 1, ry, crest));
        points.push(pt(s * L, -1, ry, crest));
        addWallFace(finish, points, n, eaveY);
      } else end(L, W, ridgeH, gableColor);
    }
  }
  if (!closedEaves) {
    addUnderside(m, [pt(-L, -1, eaveY), pt(L, -1, eaveY), pt(L, 1, eaveY), pt(-L, 1, eaveY)]);
    return;
  }
  // Only the overhang, so a hall can stay open to its roof.
  for (const sign of [-1, 1]) {
    addUnderside(m, [pt(-L, sign, eaveY), pt(L, sign, eaveY), pt(p.half, sign, eaveY, p.halfAcross), pt(-p.half, sign, eaveY, p.halfAcross)]);
    addUnderside(m, [pt(sign * L, -1, eaveY), pt(sign * L, 1, eaveY), pt(sign * p.half, 1, eaveY, p.halfAcross), pt(sign * p.half, -1, eaveY, p.halfAcross)]);
  }
}

/** Half disc outline (straight edge at u, bulging toward +u), counterclockwise in grid space. */
export function plazaRing(grid: number, p: { u: number; w: number; radius: number }): Pt[] {
  const n = M.plazaSegs;
  return Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / n; return gridPoint(grid, p.u + p.radius * Math.cos(a), p.w + p.radius * Math.sin(a)); });
}

const S = CONFIG.landmarkParts2.stair;

/** Scroll newels and iron rails for a stair, as slabs. Mirrors addEntranceStair: landing then treads, cheek walls every second step. */
export function stairTrim(st: Stair, riseTotal: number): Slab[] {
  const { n, rise, top } = stairProfile(riseTotal, st.y0 !== undefined, st.risers);
  const w = Math.min(S.maxWidth, Math.max(S.minWidth, st.width)), sgn = st.flip ? -1 : 1;
  const rect = (d0: number, d1: number, o0: number, o1: number): Pick<Slab, "u" | "w"> => {
    const d: [number, number] = sgn > 0 ? [d0, d1] : [-d1, -d0];
    return st.axis === "w" ? { u: [st.u + o0, st.u + o1], w: [st.w + d[0], st.w + d[1]] } : { u: [st.u + d[0], st.u + d[1]], w: [st.w + o0, st.w + o1] };
  };
  const tread = st.tread ?? S.tread;
  const out: Slab[] = [], reach = S.landing + (n - 1) * tread;
  for (const side of [-1, 1]) {
    const o = side * (w / 2 + S.cheekW / 2), h = M.newel / 2;
    out.push({ ...rect(reach - M.newel, reach, o - h, o + h), h: M.newelH, tone: "stone" });
    const rail = (d0: number, d1: number, y: number): void => { out.push({ ...rect(d0, d1, o - M.railW / 2, o + M.railW / 2), y0: y + S.cheekTop, h: M.railH, tone: "iron" }); };
    rail(0, S.landing, top);
    for (let i = 1; i < n; i += 2) { const d = S.landing + (i - 1) * tread; rail(d, Math.min(d + 2 * tread, reach + tread), top - i * rise); }
  }
  return out;
}

/** Vertical extent of a ground slab: bottom dips 0.3 m under the lower of base and terrain, top clears the higher of the two by h (never buried). */
export function slabSpan(baseY: number, ground: number, h: number): { bottom: number; top: number } {
  return { bottom: Math.min(baseY, ground) - 0.3, top: Math.max(baseY, ground) + h };
}

/** Stair base height: the building base, or the terrain at st.follow (patio or plaza) when that is higher, plus st.lift. */
export function stairBase(grid: number, st: Stair, baseY: number, groundAt: (x: number, z: number) => number): number {
  if (st.y0 !== undefined) return baseY + st.y0;
  const g = st.follow ? groundAt(...gridPoint(grid, st.follow[0], st.follow[1])) : baseY;
  return Math.max(baseY, g) + (st.lift ?? 0);
}

function slopePlane([ux, uz]: Pt, start: number, grade: number): RoofSlope {
  const length = Math.hypot(grade, 1);
  return {
    normal: [-ux * grade / length, 1 / length, -uz * grade / length],
    offset: (x, z) => (x * ux + z * uz - start) * grade,
  };
}

export function volumeWallSlope(grid: number, v: Volume): RoofSlope | undefined {
  if (v.roof !== "flat") return undefined;
  if (v.turn && !v.outline && (v.slopeU || v.slopeW)) { // turned box: slope along its own axes, measured from its low edge
    const alongU = !!v.slopeU, g = grid + v.turn;
    const dir = alongU ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1);
    const [cx, cz] = gridPoint(grid, (v.u[0] + v.u[1]) / 2, (v.w[0] + v.w[1]) / 2);
    const half = alongU ? (v.u[1] - v.u[0]) / 2 : (v.w[1] - v.w[0]) / 2;
    return slopePlane(dir, cx * dir[0] + cz * dir[1] - half, (alongU ? v.slopeU! : v.slopeW!) / (2 * half));
  }
  if (v.slopeU) return slopePlane(gridPoint(grid, 1, 0), v.u[0], v.slopeU / (v.u[1] - v.u[0]));
  if (v.slopeW) return slopePlane(gridPoint(grid, 0, 1), v.w[0], v.slopeW / (v.w[1] - v.w[0]));
  return undefined;
}

function addHandrail(mesh: MeshData, a: Pt, b: Pt, y0: number, y1: number, earcut: Earcut, postSpacing: number = M.ramp.postSpacing, firstPost = true, ground?: (p: Pt) => number): void {
  const r = M.ramp;
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const [ux, uz] = [dx / length, dz / length];
  const slope = slopePlane([ux, uz], a[0] * ux + a[1] * uz, (y1 - y0) / length);
  const offset = (p: Pt, side: number): Pt => [p[0] + uz * side, p[1] - ux * side];
  const h = r.railSize / 2;
  const ring = [offset(a, -h), offset(b, -h), offset(b, h), offset(a, h)];
  const railY = y0 + r.railHeight;
  addWalls(mesh, ring, railY - r.railSize, railY, F.bayWidth, F.floorHeight, false, { slope, slopeBase: true, color: M.tones.iron });
  addFlatRoof(mesh, ring, [], railY, M.tones.iron, earcut, slope);
  const posts = Math.ceil(length / postSpacing);
  for (let i = firstPost ? 0 : 1; i <= posts; i++) {
    const t = (h + i * (length - 2 * h) / posts) / length;
    const x = a[0] + dx * t, z = a[1] + dz * t;
    const rail = y0 + slope.offset(x, z) + r.railHeight;
    const foot = ground ? ground([x,z]) - h : rail - r.railHeight;
    addBox(mesh, x, foot, z, r.railSize, rail - foot, r.railSize, Math.atan2(ux, uz), M.tones.iron);
  }
}

function addRamp(mesh: MeshData, grid: number, ramp: Ramp, baseY: number, earcut: Earcut): void {
  const r = M.ramp;
  const alongU = ramp.axis !== "w";
  const [start, end] = alongU ? ramp.u : ramp.w;
  const across = alongU ? ramp.w : ramp.u;
  // A turned ramp is laid out in its own frame, rotated about its centre (cu, cw).
  const frame = grid + (ramp.turn ?? 0), cu = ramp.turn ? (ramp.u[0] + ramp.u[1]) / 2 : 0, cw = ramp.turn ? (ramp.w[0] + ramp.w[1]) / 2 : 0;
  const [ox, oz] = ramp.turn ? gridPoint(grid, cu, cw) : [0, 0];
  const local = (u: number, w: number): [number, number] => { const [px, pz] = gridPoint(frame, u - cu, w - cw); return [px + ox, pz + oz]; };
  const at = (a: number, b: number): [number, number] => alongU ? local(a, b) : local(b, a);
  const dir = alongU ? gridPoint(frame, 1, 0) : gridPoint(frame, 0, 1);
  const slope = slopePlane(dir, start - (alongU ? cu : cw) + ox * dir[0] + oz * dir[1], (ramp.y[1] - ramp.y[0]) / (end - start));
  const top = baseY + ramp.y[0];
  const [lo, hi] = across;
  const surface = [at(start, lo), at(end, lo), at(end, hi), at(start, hi)];
  const color = M.tones[ramp.tone ?? "patio"];
  const thickness = ramp.boards ? M.cafe.boards.thickness : ramp.canopyThickness;
  const foot = thickness === undefined
    ? baseY + (ramp.foundation ? -CONFIG.terrain.buildingSkirt : Math.min(...ramp.y) - r.skirt)
    : top - thickness;
  addWalls(mesh, surface, foot, top, F.bayWidth, F.floorHeight, false,
    { slope, slopeBase: thickness !== undefined, color: ramp.foundation ? M.baseStone : color });
  if (ramp.tone === "rowConcrete") {
    const { panelLength, jointWidth } = CONFIG.ground.rowConcrete;
    const panels = Math.max(1, Math.round((end - start) / panelLength));
    const joint = [...CONFIG.paths.colors.joint!, 1];
    const band = (a: number, b: number, tint: readonly number[]) =>
      addFlatRoof(mesh, [at(a, lo), at(b, lo), at(b, hi), at(a, hi)], [], top, tint, earcut, slope);
    let cursor = start;
    for (let i = 1; i < panels; i++) {
      const seam = start + (end - start) * i / panels - jointWidth / 2;
      band(cursor, seam, color);
      cursor = seam + jointWidth;
      band(seam, cursor, joint);
    }
    band(cursor, end, color);
  } else addFlatRoof(mesh, surface, [], top, color, earcut, slope);
  if (thickness !== undefined) addFlatRoof(mesh, surface, [], foot, color, earcut, slope, true);
  if (ramp.boards) {
    const [u0, u1] = ramp.u, [w0, w1] = ramp.w;
    addCourtFinish(mesh, grid, { foundation: true, y: ramp.y[0], tone: "patio", finish: "boards",
      points: [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] }, top, earcut, slope);
  }
  if (ramp.rails) for (const c of [lo + r.railSize / 2, hi - r.railSize / 2]) {
    addHandrail(mesh, at(start, c), at(end, c), top, baseY + ramp.y[1], earcut);
  }
}

/** Stone arch hood: a stone arch face with a darker brick panel set inside it, both a little proud of the wall. */
/**
 * Two-centered arch over a span of half width `half`, its centres `point * half` either side of the axis (point 0 is a semicircle,
 * 1 the equilateral Gothic arch) and `drop * half` under the spring line (0: the legs rise vertically from the spring; more: a
 * flatter pointed head whose legs meet the spring at a slant). Offset inward by `inset`, every inset is concentric. Points run from
 * the right foot over the crown to the left foot as [across, height over the spring].
 */
function twoCenteredArc(half: number, point: number, inset: number, samples: number, drop = 0): Pt[] {
  const c = point * half, d = drop * half, r = Math.max(Math.hypot(half + c, d) - inset, Math.hypot(c, d) + 1e-6);
  const from = Math.asin(Math.min(1, d / r)), top = Math.acos(Math.min(1, c / r)), n = Math.max(1, Math.round(samples / 2));
  const right = Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = from + (top - from) * i / n;
    return [i === n ? 0 : r * Math.cos(a) - c, i === 0 ? 0 : r * Math.sin(a) - d];
  });
  return [...right, ...right.slice(0, -1).reverse().map(([x, y]): Pt => [-x, y])];
}

/** Crown height over the spring of twoCenteredArc. */
function twoCenteredRise(half: number, point: number, inset: number, drop = 0): number {
  const c = point * half, d = drop * half, r = Math.hypot(half + c, d) - inset;
  return Math.sqrt(Math.max(0, r * r - c * c)) - d;
}

function addArchHood(mesh: MeshData, grid: number, hood: ArchHood, baseY: number, finish?: WallFinish): void {
  const p = featureWindowFace(grid, { u: hood.u, w: hood.w, axis: hood.axis, flip: hood.flip, y: hood.y, width: hood.width, height: hood.height }, baseY);
  const normal: V = [p.nx, 0, p.nz], d = M.hood;
  // Opt-in two-centered ring head (ArchHood.point): every inset shares the outer arc's centres, so the ring stays even.
  const point = hood.ring === true && hood.point !== undefined ? hood.point : undefined;
  const face = (inset: number, depth: number, color: readonly number[], shift = 0, skin?: WallFinish): void => {
    const outerRise = point !== undefined ? twoCenteredRise(hood.width / 2, point, 0, hood.drop) : hood.rise ?? hood.width / 2;
    const ring = hood.ring === true && inset !== 0;
    const half = hood.width / 2 - inset, rise = ring ? Math.max(outerRise - inset, 0) : Math.min(outerRise - inset * 0.5, hood.height);
    const spring = ring || point !== undefined ? hood.height - outerRise : hood.height - rise; // a ring panel shares the hood's spring line
    const arc = point !== undefined ? twoCenteredArc(hood.width / 2, point, inset, d.samples, hood.drop).map(([a, h]): Pt => [a, spring + h])
      : Array.from({ length: d.samples + 1 }, (_, i): Pt => {
        const a = i * Math.PI / d.samples;
        return [half * Math.cos(a), spring + rise * (hood.pointed ? gothicArch(Math.cos(a)) : Math.sin(a))];
      });
    const foot = inset && !ring ? d.panelFoot : 0;
    const points = ([[-half, foot], [half, foot], ...arc] as Pt[]).map(([across, h]): V =>
      [p.x + p.nx * depth + p.nz * (across + shift), p.y + h, p.z + p.nz * depth - p.nx * (across + shift)]);
    if (skin) return addWallFace(skin, points, normal);
    const ids = points.map((point) => vert(mesh, point, normal, [0, 0], color));
    for (let i = 1; i < ids.length - 1; i++) tri(mesh, ids[0]!, ids[i]!, ids[i + 1]!, normal);
  };
  if (hood.opening) {
    addArchSurround(mesh, p, normal, hood, hood.opening, M.tones[hood.frameTone ?? "stone"]);
    return;
  }
  const frame = hood.frame ?? d.frame, lines = hood.ring === true ? hood.ringLines : undefined;
  // Opt-in ring lines: a dark rim just behind the ring round its extrados, and a dark band under its intrados in front of it.
  if (lines) face(-lines.outer, d.projection - d.panelOver * 0.5, M.tones[lines.tone]);
  face(0, d.projection, M.tones[hood.frameTone ?? "stone"]);
  if (lines) face(frame - lines.inner, d.projection + d.panelOver, M.tones[lines.tone]);
  // Opt-in shade: the opening shifted sideways in the line tone, so only a crescent shows past the panel, widest at the foot on
  // that side and gone at the crown (a recess shadow under one side of the ring).
  if (lines?.shade) face(frame, d.projection + d.panelOver * 1.5, M.tones[lines.tone], lines.shade);
  face(frame, d.projection + d.panelOver * (lines ? 2 : 1), M.tones[hood.panel ?? "brickDeep"], 0, isUniformBrickTone(hood.panel ?? "brickDeep") ? finish : undefined);
}

// Open arch surround: per order, a flat stone face covering the hood rectangle minus an arched hole, stepping out from the wall.
function addArchSurround(mesh: MeshData, p: { x: number; y: number; z: number; nx: number; nz: number }, normal: V, hood: ArchHood,
  o: NonNullable<ArchHood["opening"]>, color: readonly number[]): void {
  const n = M.hood.samples, outerHalf = hood.width / 2, top = hood.height;
  const put = (across: number, h: number, depth: number): number =>
    vert(mesh, [p.x + p.nx * depth + p.nz * across, p.y + h, p.z + p.nz * depth - p.nx * across], normal, [0, 0], color);
  for (let j = 0; j < o.orders; j++) {
    const depth = M.hood.projection + o.depthStep * j;
    const half = Math.min(o.width / 2 + o.step * j, outerHalf - 0.05), height = Math.min(o.height + o.step * j, top - 0.05);
    const rise = height - o.spring;
    // Hole outline from the right foot up, over the arch, down to the left foot; the outer boundary is walked the same way.
    const hole: Pt[] = [[half, 0], ...Array.from({ length: n + 1 }, (_, i): Pt => {
      const a = i * Math.PI / n;
      return [half * Math.cos(a), o.spring + rise * (hood.pointed ? gothicArch(Math.cos(a)) : Math.sin(a))];
    }), [-half, 0]];
    const lengths = [o.spring, top - o.spring, 2 * outerHalf, top - o.spring, o.spring];
    const total = lengths.reduce((s, x) => s + x, 0);
    const outerAt = (t: number): Pt => {
      let d = t * total;
      const legs: [Pt, Pt][] = [[[outerHalf, 0], [outerHalf, o.spring]], [[outerHalf, o.spring], [outerHalf, top]], [[outerHalf, top], [-outerHalf, top]],
        [[-outerHalf, top], [-outerHalf, o.spring]], [[-outerHalf, o.spring], [-outerHalf, 0]]];
      for (let k = 0; k < legs.length; k++) {
        const len = lengths[k]!, [a, b] = legs[k]!;
        if (d <= len || k === legs.length - 1) {
          const f = len > 0 ? Math.min(1, d / len) : 0;
          return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        }
        d -= len;
      }
      return [-outerHalf, 0];
    };
    // Match each hole point to the outer boundary at the same fraction of its walk: the feet to the feet, the spring points
    // to the outer spring line, the arch to the upper rectangle.
    const outer = hole.map((_, i): Pt => {
      if (i === 0) return outerAt(0);
      if (i === hole.length - 1) return outerAt(1);
      const s0 = o.spring / total, s1 = 1 - o.spring / total;
      return outerAt(s0 + (s1 - s0) * (i - 1) / n);
    });
    for (let i = 0; i < hole.length - 1; i++) {
      const a = put(hole[i]![0], hole[i]![1], depth), b = put(hole[i + 1]![0], hole[i + 1]![1], depth);
      const c = put(outer[i + 1]![0], outer[i + 1]![1], depth), e = put(outer[i]![0], outer[i]![1], depth);
      tri(mesh, a, b, c, normal);
      tri(mesh, a, c, e, normal);
    }
    if (j === 0 && o.soffit) addArchSoffit(mesh, p, normal, hole, outer, depth, o.soffit, o.soffitTone ? M.tones[o.soffitTone] : color);
  }
}

// Opt-in (ArchOpening.soffit): jambs and arch soffit run from the face back through the wall, closed by an inner face of the
// same outline, so the open arch has a real thickness when seen at an angle or from behind.
function addArchSoffit(mesh: MeshData, p: { x: number; y: number; z: number; nx: number; nz: number }, normal: V,
  hole: readonly Pt[], outer: readonly Pt[], depth: number, soffit: number, color: readonly number[]): void {
  const put = (across: number, h: number, d: number, n: V): number =>
    vert(mesh, [p.x + p.nx * d + p.nz * across, p.y + h, p.z + p.nz * d - p.nx * across], n, [0, 0], color);
  const back = depth - soffit, inward: V = [-normal[0], 0, -normal[2]];
  for (let i = 0; i < hole.length - 1; i++) {
    const [a0, h0] = hole[i]!, [a1, h1] = hole[i + 1]!;
    const len = Math.hypot(a1 - a0, h1 - h0);
    if (len < 1e-9) continue;
    // The hole is walked counterclockwise in (across, height), so the left normal points into the opening.
    const na = -(h1 - h0) / len, nh = (a1 - a0) / len;
    const n: V = [p.nz * na, nh, -p.nx * na];
    const q = [put(a0, h0, depth, n), put(a1, h1, depth, n), put(a1, h1, back, n), put(a0, h0, back, n)];
    tri(mesh, q[0]!, q[1]!, q[2]!, n);
    tri(mesh, q[0]!, q[2]!, q[3]!, n);
    const b0 = put(a0, h0, back, inward), b1 = put(a1, h1, back, inward);
    const c1 = put(outer[i + 1]![0], outer[i + 1]![1], back, inward), c0 = put(outer[i]![0], outer[i]![1], back, inward);
    tri(mesh, b0, b1, c1, inward);
    tri(mesh, b0, c1, c0, inward);
  }
}

function addArchDoor(mesh: MeshData, grid: number, door: ArchDoor, baseY: number): void {
  const d = M.archDoor;
  const [nx, nz] = gridPoint(grid, 1, 0);
  const normal: V = [nx, 0, nz];
  const face = (depth: number, width: number, height: number, color: readonly number[]): void => {
    const half = width / 2;
    const arc: Pt[] = Array.from({ length: d.samples + 1 }, (_, i): Pt => {
      const a = i * Math.PI / d.samples;
      return [half * Math.cos(a), height - door.rise + door.rise * Math.sin(a)];
    });
    const points: Pt[] = [[-half, 0], [half, 0], ...arc];
    const vertices = points.map(([w, y]) => {
      const [x, z] = gridPoint(grid, door.u + depth, door.w + w);
      return vert(mesh, [x, baseY + door.y + y, z], normal, [0, 0], color);
    });
    for (let i = 1; i < vertices.length - 1; i++) tri(mesh, vertices[0]!, vertices[i]!, vertices[i + 1]!, normal);
  };
  face(d.projection, door.width, door.height, M.tones.stone);
  face(d.projection + d.leafOffset, door.width - 2 * d.frame, door.height - d.frame, M.tones.door);
}

function addFittedPortico(mesh: MeshData, grid: number, portico: Portico, baseY: number): void {
  const k = M.portico;
  const [x, z] = gridPoint(grid, portico.u, portico.w);
  const sign = portico.flip ? -1 : 1;
  const [nx, nz] = portico.axis === "w" ? gridPoint(grid, 0, sign) : gridPoint(grid, sign, 0);
  const cx = x + nx * portico.depth / 2, cz = z + nz * portico.depth / 2;
  const bottom = baseY + portico.base, top = baseY + portico.eave;
  const ornate = portico.capital === "corinthian" ? k.corinthian : undefined;
  const entablature = ornate?.entablature ?? k.entablature;
  const capital = ornate?.capital ?? k.capital;
  const radius = ornate?.radius ?? k.shaftRadius * (portico.columnScale ?? 1);
  const baseRadius = ornate?.base ?? k.baseRadius * (portico.columnScale ?? 1);
  const capitalY = top - entablature - capital;
  const yaw = Math.atan2(nx, nz);
  const soffit = portico.soffitThickness ?? entablature;
  addBox(mesh, cx, top - soffit, cz, portico.width, soffit, portico.depth, yaw, M.tones.stone);
  if (ornate || portico.cornice) {
    const c = k.cornice;
    addBox(mesh, cx, top - entablature * c.capHeight, cz, portico.width + c.capOver, entablature * c.capHeight,
      portico.depth + c.capOver, yaw, M.tones.white);
    addBox(mesh, cx, top - entablature, cz, portico.width + c.lipOver, entablature * c.lipHeight,
      portico.depth + c.lipOver, yaw, M.tones.white);
  }
  for (let i = 0; i < portico.columns; i++) {
    const across = (i / (portico.columns - 1) - 0.5) * (portico.width - 2 * k.inset);
    const px = x + nx * (portico.depth - k.inset) + nz * across;
    const pz = z + nz * (portico.depth - k.inset) - nx * across;
    addCylinder(mesh, px, bottom, pz, baseRadius, k.plinth, k.segments, M.tones.stone);
    addCylinder(mesh, px, bottom + k.plinth, pz, radius, capitalY - bottom - k.plinth, k.segments, M.tones.white);
    addCylinder(mesh, px, capitalY, pz, ornate ? radius : baseRadius, capital, k.segments, M.tones.stone);
    if (ornate) {
      for (let leaf = 0; leaf < ornate.leafCount; leaf++) {
        const angle = 2 * Math.PI * leaf / ornate.leafCount;
        addBox(mesh, px + Math.sin(angle) * radius, capitalY + capital * 0.19, pz + Math.cos(angle) * radius,
          radius * 0.37, capital * 0.58, radius * 0.34, angle, M.tones.white);
      }
      addBox(mesh, px, top - entablature - capital * 0.22, pz, 2 * baseRadius, capital * 0.22, 2 * baseRadius, yaw, M.tones.white);
    }
  }
  if (portico.ridge > 0) addSeamGableRoof(mesh, { cx, cz, ax: nx, az: nz, half: portico.depth / 2,
    halfAcross: portico.width / 2, rectangularity: 1 }, top, portico.ridge, M.tones[portico.roofColor ?? "teal"], false, true,
    false, 0, M.tones.patio, undefined, portico.gableTone && M.tones[portico.gableTone]);
  if (portico.oculus) {
    const fan = portico.oculus === "fan";
    const span = fan ? k.oculus.fanWidth : k.oculus.radius;
    const low = top + portico.ridge * k.oculus.center;
    const normal: V = [nx, 0, nz];
    const draw = (depth: number, trim: number, tone: readonly number[]): void => {
      const points = Array.from({ length: k.segments + 1 }, (_, i): V => {
        const theta = (fan ? Math.PI : 2 * Math.PI) * i / k.segments;
        const side = (span + trim) * Math.cos(theta);
        return [x + nx * depth + nz * side, low + (k.oculus.radius + trim) * Math.sin(theta), z + nz * depth - nx * side];
      });
      face(mesh, points, normal, tone);
    };
    const surface = portico.depth + M.gable.endOver;
    draw(surface + M.collegiate.window.reveal, k.oculus.trim, M.tones.stone);
    draw(surface + 2 * M.collegiate.window.reveal, 0, M.tones.glass);
  }
}

function addLoggia(mesh: MeshData, grid: number, loggia: Loggia, baseY: number, groundAt: (x: number, z: number) => number, earcut: Earcut): void {
  const k = M.loggia;
  const stations = loggia.points.map(([u, w]) => gridPoint(grid, u, w));
  const ribbon = bufferPolyline(stations, loggia.width);
  if (!ribbon) return;
  const ring = [...ribbon.left, ...[...ribbon.right].reverse()];
  const eave = baseY + loggia.roofY;
  addWalls(mesh, ring, eave - k.fascia, eave, F.bayWidth, k.fascia, false, { color: M.tones.stone });
  addFlatRoof(mesh, ring, [], eave, M.tones.deck, earcut);
  addFlatRoof(mesh, ring, [], eave - k.fascia, M.tones.stone, earcut, undefined, true);
  addGroundPavement(mesh, ring, M.masonry.walkLift, M.tones.patio, groundAt);
  if (loggia.rails) {
    for (const side of [ribbon.left, ribbon.right]) {
      for (let i = 1; i < side.length - 2; i++) {
        const a = side[i]!, b = side[i + 1]!;
        const lift = M.masonry.walkLift;
        addHandrail(mesh, a, b, groundAt(...a) + lift, groundAt(...b) + lift, earcut);
      }
    }
  }
  const supports = bufferPolyline(stations, loggia.width - 2 * k.inset);
  if (!supports) return;
  for (const side of [supports.left, supports.right]) {
    for (const [x, z] of side.slice(1, -1)) {
      const foot = groundAt(x, z) + M.masonry.walkLift;
      addCylinder(mesh, x, foot, z, k.radius, eave - k.fascia - foot, M.portico.segments, M.tones.white);
    }
  }
}

export function addMassing(...args: Parameters<typeof massingSteps>): void {
  for (const _ of massingSteps(...args));
}

export function* massingSteps(walls: MeshData, roofs: MeshData, mass: Massing, baseY: number, floorHeight: number, earcut: Earcut,
  groundAt: (x: number, z: number) => number, facade: { brickWall?: boolean; blankFor?: (wall?: string) => MeshData; groundAt: (x: number, z: number) => number; foundation: readonly number[]; entrances: readonly BuildingEntrance[]; window: PaintedWindow; wallsFor?: (wall: string) => { data: MeshData; textureMeters?: { width: number; height: number }; window: PaintedWindow }; textureMeters?: { width: number; height: number }; solidColumn?: (o: FacadeOpening) => boolean }): Generator<void> {
  const volumes = mass.volumes.map((volume) => ({
    volume, ring: volumeRing(mass.grid, volume), foot: baseY + (volume.y0 ?? -CONFIG.terrain.buildingSkirt),
    top: baseY + volume.eave, slope: volumeWallSlope(mass.grid, volume),
  }));
  const belfryRing = volumes.some(({ volume }) => volume.towerLights)
    ? volumes.find(({ volume }) => volume.openCrown)?.ring : undefined;
  const doorFrames = facade.entrances.map(doorOpening);
  const passageFrames = (mass.passages ?? []).flatMap((p) => p.u.map((u, i): FacadeOpening => {
    const bearing = mass.grid + (p.bearingOffset ?? 0);
    const [x, z] = gridPoint(bearing, u, (p.w[0] + p.w[1]) / 2);
    const [nx, nz] = gridPoint(bearing, i === 0 ? -1 : 1, 0);
    return { x, z, nx, nz, width: p.mouth.width + 2 * M.collegiate.passage.portalTrim[2],
      y: baseY + p.floor[i]!, height: p.top - p.floor[i]! };
  }));
  // Older fits place hand-built glazing and door leaves as thin rectangular slabs.
  const slabFrames = (mass.slabs ?? []).flatMap((slab): FacadeOpening[] => {
    if (slab.y0 === undefined || (slab.tone !== "glass" && slab.tone !== "door")) return [];
    const [x, z] = gridPoint(mass.grid, (slab.u[0] + slab.u[1]) / 2, (slab.w[0] + slab.w[1]) / 2);
    const u = slab.u[1] - slab.u[0], w = slab.w[1] - slab.w[0];
    const [nx, nz] = gridPoint(mass.grid + (slab.turn ?? 0), +(u < w), +(w <= u));
    const trim = slab.tone === "door" ? CONFIG.entrances.door.surround : M.collegiate.window.trim;
    const y = baseY + slab.y0;
    const frame = { x, z, nx, nz, y: slab.tone === "door" ? y : y - trim,
      width: Math.max(u, w) + 2 * trim, height: slab.h + (slab.tone === "door" ? trim : 2 * trim) };
    return [frame, { ...frame, nx: -nx, nz: -nz }];
  });
  const thresholds = [...doorFrames, ...passageFrames];
  const candidates = (mass.featureWindows ?? []).flatMap((window) => {
    const p = featureWindowFace(mass.grid, window, baseY);
    if (!p.profile) return [p];
    const x = p.x + p.nx * F.gradeProbe, z = p.z + p.nz * F.gradeProbe;
    const high = Math.max(...[-p.width / 2, 0, p.width / 2].map((d) => facade.groundAt(x + p.nz * d, z - p.nx * d)));
    const y = Math.max(p.y, high + F.gradeClearance);
    const height = p.y + p.height - y;
    return height >= F.minWindowBand ? [{ ...p, y, height }] : [];
  });
  for (const { volume, ring } of volumes) {
    if (volume.towerLights) candidates.push(...towerWindows(ring, baseY + (volume.y0 ?? 0)));
  }
  candidates.sort((a, b) => b.width * b.height - a.width * a.height);
  const panels: typeof candidates = [];
  for (const p of candidates) {
    const depth = (p.depth ?? M.collegiate.window.depth) + M.collegiate.window.reveal * 3;
    if (thresholds.some((o) => openingsOverlap(p, o)) || panels.some((o) => openingsOverlap(p, o))) continue;
    if (windowBeyondWall(p, volumes) || windowAgainstCorner(p, volumes, depth)) continue;
    panels.push(p);
  }
  const openings = [...thresholds, ...slabFrames, ...panels];
  const cuts = mass.windowCuts?.map(({ u, w, y, width, height }) => ({
    center: gridPoint(mass.grid, u, w), width, low: baseY + y, high: baseY + y + height,
  }));
  const windowObstructions = [...panels, ...slabFrames, ...passageFrames];
  const WM = CONFIG.windowModels, auto = WM.auto, rooms = { shades: mass.windowShades === true, allLit: mass.windowsLit };
  // Slabs as boxes in grid coordinates, turned about their center (modeled windows only).
  const boxes = mass.modeledWindows ? (mass.slabs ?? []).flatMap((s) => {
    if (s.y0 === undefined) return [];
    const [x, z] = gridPoint(mass.grid, (s.u[0] + s.u[1]) / 2, (s.w[0] + s.w[1]) / 2);
    return [{ x, z, bearing: mass.grid + (s.turn ?? 0), hu: (s.u[1] - s.u[0]) / 2, hw: (s.w[1] - s.w[0]) / 2, low: baseY + s.y0, high: baseY + s.y0 + s.h }];
  }) : [];
  const trimBoxes = boxes.filter((b) => b.high - b.low >= auto.slabHeight); // tall enough to stand in front of a window
  const inBox = (o: FacadeOpening, across: number, y: number, out: number, among: typeof boxes): boolean => {
    const px = o.x + o.nx * out + o.nz * across, pz = o.z + o.nz * out - o.nx * across;
    return among.some((b) => {
      const [u, w] = toGrid(b.bearing, px - b.x, pz - b.z);
      return Math.abs(u) <= b.hu && Math.abs(w) <= b.hw && y >= b.low && y <= b.high;
    });
  };
  const behindTrim = (o: FacadeOpening): boolean => [-o.width / 2, 0, o.width / 2].some((across) =>
    [o.y, o.y + o.height / 2, o.y + o.height].some((y) => inBox(o, across, y, WM.sill.over, trimBoxes)));
  /** How far a base course or facing slab stands out in front of most of a fitted window, up to where the painted glass used to be. */
  const facing = (p: (typeof panels)[number]): number => {
    const { depth: usual, reveal } = M.collegiate.window, reach = (p.depth ?? usual) + 2 * reveal, step = WM.auto.probe;
    let clear = 0;
    if (mass.baseTone === "stone" && p.y + p.height / 2 < baseY + (mass.baseH ?? M.baseH)) clear = M.collegiate.ashlar.face;
    for (let out = step; out < reach; out += step) {
      let covered = 0;
      for (const across of [-0.3, 0, 0.3]) for (const up of [0.2, 0.5, 0.8]) if (inBox(p, across * p.width, p.y + up * p.height, out, boxes)) covered++;
      if (covered > 4) clear = Math.max(clear, out + step);
    }
    return clear;
  };
  const paintedSize = (o: FacadeOpening): { w: number; h: number } => (CONFIG.facadeStyles.window as Record<string, { w: number; h: number }>)[o.style ?? "punched"]!;
  const placed: FacadeOpening[] = []; // over all volumes: two that share a wall plane must not both put a window there
  const besidePlaced = (o: FacadeOpening): boolean => placed.some((p) => openingsOverlap({ ...o, width: o.width + auto.clear }, p));
  const nearWindow = (o: FacadeOpening): boolean => besidePlaced(o) || panels.some((p) => openingsOverlap({ ...o, width: o.width + 2 * auto.clear }, p));
  const court = mass.warrenCourt;
  const courtBrick = court ? facade.wallsFor?.("brick_warren").data ?? walls : undefined;
  const collegeFinish = courtBrick && { data: courtBrick, ...CONFIG.warrenCourtyard.brick, originY: 0 };
  const facadeBrick = facade.brickWall && facade.blankFor?.();
  const brick = facadeBrick || facade.blankFor?.("brick_kirkland");
  const brickMeters = (facadeBrick ? facade.textureMeters : undefined) ?? { width: F.bayWidth, height: F.floorHeight };
  const brickFinish = collegeFinish ?? (brick ? { data: brick, ...brickMeters, originY: baseY } : undefined);
  for (const { volume: v, ring, top: eaveY, foot: bottom, slope } of volumes) {
    yield;
    const start = baseY + (v.y0 ?? 0);
    const occupiedHeight = eaveY - start;
    const floors = v.floors ?? Math.max(1, Math.round(occupiedHeight / floorHeight)); // v.floors overrides the spec floor height
    const floorH = occupiedHeight / floors;
    const solid = v.solidWall ? M.tones[v.solidWall] : undefined;
    const crown = v.crown || v.openCrown;
    const plinth = v.y0 === undefined && !solid ? Math.max(0, Math.min(mass.baseH ?? M.baseH, occupiedHeight - F.minWindowBand - F.gradeClearance)) : 0;
    const alt = v.facade ? facade.wallsFor?.(v.facade) : undefined; // per-volume wall kind, drawn into its own mesh
    const textureMeters = alt ? alt.textureMeters : facade.textureMeters;
    if (v.openCrown && ring === belfryRing) addBelfryCrown(roofs, ring, bottom, eaveY, earcut, brickFinish);
    else if (v.openCrown) addOpenLantern(roofs, ring, bottom, eaveY, earcut);
    else if (v.crown) addStoneCrown(roofs, ring, bottom, eaveY, earcut);
    else if (v.towerLights) addBelfryShaft(roofs, ring, belfryRing ?? ring, bottom, start, eaveY, earcut, brickFinish);
    else if (isUniformBrickTone(v.solidWall) && brickFinish) addWalls(brickFinish.data, ring, bottom, eaveY, F.bayWidth, floorH, false, { slope, textureMeters: brickFinish, cuts, earcut });
    else if (solid) addWalls(roofs, ring, bottom, eaveY, mass.bayWidth ?? F.bayWidth, floorH, false, { slope, color: solid, cuts, earcut });
    else if (textureMeters) addWalls(alt?.data ?? walls, ring, bottom, eaveY, F.bayWidth, floorH, false, { slope, textureMeters, cuts, earcut });
    const windows: FacadeOpening[] = [];
    const ground = v.groundFacade ? facade.wallsFor?.(v.groundFacade) : undefined; // per-floor: the lowest storey uses its own wall kind
    const fittedFront = v.fittedGableFront ? gridPoint(mass.grid, +(v.ridgeAlong === "u"), +(v.ridgeAlong === "w")) : undefined;
    const upperBlank = v.blankFacade ? facade.wallsFor?.(v.blankFacade).data
      : !court && !solid && !crown && !textureMeters ? facade.blankFor?.(v.facade) : undefined;
    const lowerBlank = v.blankGroundFacade ? facade.wallsFor?.(v.blankGroundFacade).data
      : v.groundFacade && !v.blankFacade ? facade.blankFor?.(v.groundFacade) : undefined;
    const blank = upperBlank && { upper: upperBlank, ground: lowerBlank ?? upperBlank };
    const modeled = mass.modeledWindows && blank ? [] as FacadeOpening[] : undefined; // every open cell, to get a modeled window
    const own: FacadeOpening[] = []; // spaced by the bays already, so only checked against other volumes
    const banded = !v.unbrokenBands && (v.bands || v.y0 === undefined);
    if (!crown && !solid && !textureMeters) addSitedWalls(modeled ? blank!.upper : alt?.data ?? walls, roofs, ring, {
      fittedWall: court && courtBrick ? (a, b, normal) =>
        addCourtWall(courtBrick, roofs, mass.grid, baseY, court, a, b, normal, bottom, eaveY) : undefined,
      ...facade, window: alt?.window ?? facade.window, groundWindow: modeled ? ground?.window : undefined, groundWindows: modeled ? blank!.ground : ground?.data, blank, panels: windowObstructions, start, bottom, top: eaveY, floors, bayWidth: v.bayWidth ?? mass.bayWidth ?? F.bayWidth, slope,
      blocked: volumes.length > 1 || fittedFront || facade.solidColumn || modeled ? (opening) =>
        (fittedFront !== undefined && opening.nx * fittedFront[0] + opening.nz * fittedFront[1] > 0.99)
        || (volumes.length > 1 && windowAgainstCorner(opening, volumes, modeled ? WM.rim + WM.sill.over : K.bandOut)) || facade.solidColumn?.(opening) === true || (!!court && besidePlaced(opening))
        || (modeled !== undefined && (windowBeyondWall(opening, volumes) || nearWindow(opening) || behindTrim(opening))) : undefined,
      recordWindow: banded || modeled || court ? (opening) => { if (banded) windows.push(opening); if (modeled && paintedSize(opening).w) modeled.push(opening); if (modeled || court) own.push(opening); } : undefined,
      groundAt: (x, z) => Math.max(facade.groundAt(x, z), plinth ? baseY + plinth : -Infinity, v.plainBase === undefined ? -Infinity : baseY + v.plainBase) });
    placed.push(...own);
    for (const o of modeled ?? []) {
      const { trimTone, glassTone: _, ...type } = paintedType(o.style ?? "") ?? WINDOW_TYPES.punched as WindowType;
      const { w, h } = paintedSize(o), fx = F.windowTrimFraction * F.bayWidth, fy = F.windowTrimFraction * F.floorHeight; // the opening has the painted frame all around, half of it is plenty
      const width = type.width ? Math.min(type.width, o.width) : o.width * (w + fx) / (w + 2 * fx);
      const height = type.height ? Math.min(type.height, o.height) : o.height * (h + fy) / (h + 2 * fy);
      addModeledWindow(detailOf(roofs), { ...type, ...rooms, x: o.x, z: o.z, nx: o.nx, nz: o.nz, y: o.y + (o.height - height) / 2, width, height, stone: trimTone && M.tones[trimTone] }, roofs);
    }
    const bandOpenings = [...openings, ...windows];
    if (v.y0 !== undefined && !crown) {
      addFlatRoof(roofs, ring, [], bottom, M.tones.patio, earcut, undefined, true);
    }
    if (plinth && mass.baseTone === "stone") addAshlarPlinth(detailOf(roofs), ring, baseY - 0.3, baseY + plinth, mass.baseWarm);
    else if (plinth) addBand(detailOf(roofs), ring, baseY - 0.3, baseY + plinth, K.bandOut * 1.6, M.baseStone, bandOpenings);
    if (v.quoins) addQuoins(detailOf(roofs), ring, start + plinth, eaveY);
    if (v.bands) for (const y of v.bands) {
      const low = Math.max(bottom, baseY + y), high = Math.min(eaveY, baseY + y + K.bandH);
      if (low < high) addBand(detailOf(roofs), ring, low, high, K.bandOut, K.stone, bandOpenings);
    }
    else if (v.y0 === undefined && !solid) addPlinthAndBands(detailOf(roofs), ring, baseY, eaveY, floorH, K.stone, false, true, bandOpenings);
    if (v.stoneRibs) addStoneRibs(detailOf(roofs), ring, bottom, eaveY);
    const rc = M.tones[v.roofColor ?? "slate"];
    if (v.roof === "gable") {
      const plan = volumePlan(mass.grid, v), ridge = v.ridge ?? 4;
      const finish = (v.gableTone && !isUniformBrickTone(v.gableTone)) || v.gableGlazing ? undefined :
        (isUniformBrickTone(v.gableTone) || isUniformBrickTone(v.solidWall) ? brickFinish : collegeFinish) ??
        (textureMeters ? {data:alt?.data ?? walls,...textureMeters,originY:0} :
          upperBlank ? {data:upperBlank,width:v.bayWidth ?? mass.bayWidth ?? F.bayWidth,height:floorH} : undefined);
      addSeamGableRoof(roofs, plan, eaveY, ridge, rc, !v.smoothRoof && (!v.plainRoof || !!v.vaAnnexRibs), mass.closedEaves, !!facade.textureMeters && !v.plainRoof, // plainRoof: opt-in, no slate tiles on very large roofs

        v.ridgeFlat, v.ridgeColor && M.tones[v.ridgeColor], v.gableGlazing, v.gableTone && M.tones[v.gableTone], v.rakeTone ? M.tones[v.rakeTone] : v.gableRake && M.tones.door, v.vaAnnexRibs ? M.gable.vaAnnex : v.fineSeams, v.gableTrim, v.eaveOver, finish);
      if (v.dormers) addGableDormers(detailOf(roofs), plan, eaveY, ridge, v.dormers, rc, v.dormerRun, facade.textureMeters ? "sash" : undefined, v.ridgeFlat, mass.modeledWindows ? roofs : undefined, rooms);
    }
    else if (v.turretRoof) addTurretRoof(roofs, ring, eaveY, v.turretRoof);
    else if (v.roof === "hip" && v.mansard) { // opt-in mansard (Benson Science Hall)
      const mr = v.mansard;
      addMansardRoof(roofs, volumePlan(mass.grid, v), eaveY, { rise: v.ridge ?? 3, run: mr.run, slope: rc, deck: M.tones[mr.deck ?? "verdigris"],
        ends: mr.ends !== false, end: M.tones[mr.endTone ?? "bensonBrick"], trim: M.tones[mr.trim ?? "bensonTrim"] },
        isUniformBrickTone(mr.endTone ?? "bensonBrick") ? brickFinish : undefined);
    }
    else if (v.roof === "hip") addHipRoof(roofs, volumePlan(mass.grid, v), eaveY, v.ridge ?? 4, rc, v.glazedHip ? 0 : undefined, v.glazedHip,
      v.seamedHip ? (v.uclubSoftSeams ? { ...M.gable, ribDark: M.gable.uclubRibDark } : v.annex24Tiles ? { ...M.gable, ...M.gable.annex24 } : v.fineSeams ? { ...M.gable, seam: M.gable.fineSeam, rib: M.gable.fineRib } : M.gable) : undefined);
    else if (!crown && !v.towerLights) {
      addFlatRoof(roofs, ring, [], eaveY, v.roofColor ? rc : M.flatRoof, earcut, slope);
      if (slope && v.smoothRoof === false) {
        const stations = v.slopeW ? v.u : v.w;
        const seamColor = [rc[0] * M.gable.ribDark, rc[1] * M.gable.ribDark, rc[2] * M.gable.ribDark, 1];
        for (const [, start, end] of seamPanels(stations[1] - stations[0], M.gable.seam, M.gable.rib * 0.45).slice(0, -1)) {
          const seam: [number, number] = [stations[0] + start, stations[0] + end];
          const strip = volumeRing(mass.grid, v.slopeW ? { ...v, u: seam } : { ...v, w: seam });
          addFlatRoof(roofs, strip, [], eaveY + M.checkerH, seamColor, earcut, slope);
        }
      }
    }
    if (v.parapet) addParapet(roofs, ring, eaveY, K.stone);
    if (v.battlement) addBattlement(roofs, ring, eaveY, M.tones.limestone);
    if (v.coping) addRoofCoping(roofs, ring, eaveY, earcut);
  }
  if (mass.dome) {
    const { u, w, base, radius, drum, rise } = mass.dome;
    const [x, z] = gridPoint(mass.grid, u, w), y = baseY + base;
    const d = M.dome;
    addCylinder(roofs, x, y, z, radius, drum, d.segments, M.tones.stone);
    addCylinder(roofs, x, y + drum - d.rim, z, radius + d.rim, d.rim, d.segments, M.tones.white);
    addDome(roofs, x, y + drum, z, radius, rise, M.tones.white, d.segments, d.rings,
      { fraction: d.crownFraction, tone: M.tones.slate });
    const sphere = (radius * radius + rise * rise) / (2 * rise), r = radius * d.crownRadius;
    const edge = y + drum + rise - sphere + Math.sqrt(sphere * sphere - r * r);
    addCylinder(roofs, x, edge - d.rim, z, r, d.crownLip, d.segments, M.tones.slate);
  }
  for (const spiral of mass.spirals ?? []) addSpiralStair(roofs, mass.grid, spiral, baseY, groundAt, M.tones[spiral.tone ?? "towerConcrete"], M.tones[spiral.treadTone ?? "limestone"]);
  for (const loggia of mass.loggias ?? []) addLoggia(roofs, mass.grid, loggia, baseY, groundAt, earcut);
  for (const portico of mass.porticos ?? []) addFittedPortico(roofs, mass.grid, portico, baseY);
  if (mass.wallBands) addWallBands(roofs, mass.grid, mass.wallBands, baseY);
  if (mass.medicalDrive) addMedicalDrive(roofs, mass, baseY, groundAt);
  if (mass.warrenCourt === "warren") addWarrenGarden(detailOf(roofs), mass.grid, groundAt);
  if (mass.warrenCourt) addWarrenCourt(roofs, mass.grid, baseY, mass.warrenCourt);
  if (mass.broadway) addBroadwayTrim(roofs, mass.broadway, baseY);
  if (mass.centennial) addCentennialBuilding(roofs, mass.grid, mass.centennial, baseY, groundAt);
  if (mass.midtown) addMidtownPart(roofs, mass.grid, mass.midtown, baseY, groundAt);
  if (mass.eskind) addEskind(roofs, mass.grid, baseY, groundAt, earcut);
  if (mass.langford) addLangford(roofs, mass.grid, baseY, groundAt, earcut);
  if (mass.westEndTower) addWestEndTower(roofs, mass.grid, baseY, earcut);
  if (mass.stadiumBowl) addStadiumBowl(roofs, mass.grid, baseY, groundAt);
  const passageFinish = court || facadeBrick ? brickFinish : undefined;
  for (const p of mass.passages ?? []) addCoveredVault(passageFinish?.data ?? walls, roofs, mass.grid + (p.bearingOffset ?? 0), p, baseY, passageFinish ?? facade.textureMeters, facade.foundation, court === "warren");
  for (const { u, w, y, top, bays, axis, cover, bearingOffset, trim, stone, segmental } of [mass.arcade ?? []].flat()) {
    const grid = mass.grid + (axis === "w" ? 90 : bearingOffset ?? 0);
    const along = axis === "w" ? w : u;
    const perpendicular = (span: [number, number]): [number, number] => axis === "w" ? [-span[1], -span[0]] : span;
    const depth = perpendicular(axis === "w" ? u : w);
    const width = (along[1] - along[0]) / bays;
    for (let i = 0; i < bays; i++) {
      const bay: [number, number] = [along[0] + width * i, along[0] + width * (i + 1)];
      const cloister = cover !== undefined;
      addPassage(roofs, grid, bay, depth, baseY + y, baseY + top, true, trim, stone ?? cloister, cloister, segmental,
        segmental && !stone && facade.textureMeters ? { data: walls, ...facade.textureMeters } : undefined);
      if (cover) addCloisterBay(roofs, grid, bay, perpendicular(cover), baseY + y, baseY + top);
    }
  }
  if (mass.gate) {
    const { u, w, top, floor = 0 } = mass.gate;
    const d = M.masonry.gateWall;
    const [cx, cz] = gridPoint(mass.grid, (u[0] + u[1]) / 2, (w[0] + w[1]) / 2);
    addBox(roofs, cx, baseY + top, cz, w[1] - w[0], M.capH, u[1] - u[0], mass.grid * RAD, M.tones.stone);
    const threshold = baseY + floor;
    // Separate arch walls let visitors enter from 25th or from the end of the wing.
    addPassage(roofs, mass.grid + 90, w, [-u[0] - d, -u[0]], threshold, baseY + top);
    addPassage(roofs, mass.grid + 90, w, [-u[1], -u[1] + d], threshold, baseY + top);
    addPassage(roofs, mass.grid, [u[0] + d, u[1] - d], [w[1] - d, w[1]], threshold, baseY + top);
  }
  const sidewalkRgb = CONFIG.paths.colors["sidewalk"];
  for (const walk of mass.walks ?? []) {
    yield;
    const points = walk.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    const walkTone = walk.tone === "sidewalk" && sidewalkRgb ? [...sidewalkRgb, 1] : M.tones.paving; // opt-in: campus sidewalk colour
    // Sample the terrain within long paving runs so they follow dips and crests.
    const sampled = points.flatMap((a, i): [number, number][] => {
      const b = points[i + 1];
      if (!b) return [a];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / M.masonry.walkStep));
      return Array.from({ length: steps }, (_, j) => [a[0] + dx * j / steps, a[1] + dz * j / steps]);
    });
    const ribbon = bufferPolyline(sampled, walk.width);
    if (!ribbon) continue;
    const normal: V = [0, 1, 0];
    const across = Math.max(1, Math.ceil(walk.width / M.masonry.walkStep));
    const row = across + 1;
    for (let i = 0; i < ribbon.left.length; i++) {
      const [lx, lz] = ribbon.left[i]!, [rx, rz] = ribbon.right[i]!;
      for (let j = 0; j <= across; j++) {
        const t = j / across, x = lx + (rx - lx) * t, z = lz + (rz - lz) * t;
        const v = vert(roofs, [x, groundAt(x, z) + M.masonry.walkLift, z], normal, [0, 0], walkTone);
        if (i > 0 && j > 0) {
          tri(roofs, v - row - 1, v - row, v, normal);
          tri(roofs, v - row - 1, v, v - 1, normal);
        }
      }
    }
  }
  for (const pavement of mass.pavements ?? []) {
    yield;
    const ring = pavement.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    if (pavement.foundation) {
      const top = baseY + pavement.y;
      const color = pavement.tone === "lawn" ? [...CONFIG.terrain.color, 1] : M.tones[pavement.tone];
      const joint = pavement.finish === "boards" ? M.tones.deck : pavement.finish ? color.map((v, i) => i < 3 ? v * M.cafe.jointTint : v) : color;
      addFlatRoof(roofs, ring, [], top, joint, earcut);
      if (pavement.finish) addCourtFinish(roofs, mass.grid, pavement, top, earcut);
      const boards = pavement.finish === "boards";
      const bottom = boards ? top - M.cafe.boards.thickness : baseY - CONFIG.terrain.buildingSkirt;
      const side = boards ? M.tones.deck : pavement.skirt === "lawn" ? [...CONFIG.terrain.color, 1] : M.baseStone;
      addWalls(roofs, ring, bottom, top, F.bayWidth, F.floorHeight, false, { color: side });
      if (boards) addFlatRoof(roofs, ring, [], bottom, side, earcut, undefined, true);
      continue;
    }
    const elevation = pavement.y;
    const lift = pavementLift(pavement);
    const surface = elevation === undefined ? groundAt : () => baseY + elevation;
    if (elevation === undefined && (pavement.tone === "promenade" || pavement.tone === "promenadeBorder" || pavement.tone === "flagstone")) {
      addPavingBase(roofs, ring, lift, groundAt);
    }
    if (pavement.tone === "promenade" || pavement.tone === "promenadeBorder" || pavement.tone === "terraceBrick" || pavement.tone === "yardBrick" || pavement.tone === "redBrick" || pavement.tone === "whiteBrick") {
      const pavers = M.collegiate[pavement.tone];
      addPaverField(roofs, ring, lift, pavers.color, surface, pavers, mass.grid);
    } else if (pavement.tone === "flagstone") {
      const pavers = M.collegiate.pavers;
      addPaverField(roofs, ring, lift, pavers.color, surface, pavers);
    }
    else if (pavement.tone in M.garden.lift) { // opt-in Garland rock garden ground
      const ground = raisedGround(mass.grid, pavement, baseY, groundAt);
      const [dark, light] = M.garden.patch.range;
      const shade = isBedTone(pavement.tone) ? (x: number, z: number) => dark! + (light! - dark!) * bedPatch(...toGrid(mass.grid, x, z)) : undefined;
      if (pavement.tone === "gardenPaving" && elevation === undefined) addPavingBase(roofs, ring, lift, ground);
      addGroundPavement(roofs, ring, lift, M.tones[pavement.tone], ground, undefined, undefined, shade);
      addBedLitter(levelsOf(roofs).near, mass.grid, pavement, baseY, groundAt);
    }
    else addGroundPavement(roofs, ring, lift, M.tones[pavement.tone], surface);
  }
  for (const course of mass.pavingCourses ?? []) { // opt-in paving blocks (Garland rock garden)
    yield;
    const levels = levelsOf(roofs), nearFrom = levels.near.positions.length / 3, farFrom = levels.far.positions.length / 3;
    addPavingCourse(levels, mass.grid, course, baseY, groundAt);
    markForSnow(levels.near, nearFrom, "rise"); // the blocks rise with their slab under lying snow
    markForSnow(levels.far, farFrom, "rise");
  }
  for (const paint of mass.groundPaint ?? []) { // opt-in field paint (Recreation Center), draped on the terrain in layers
    yield;
    const ring = paint.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    addGroundPavement(roofs, ring, M.groundPaint.lift + paint.layer * M.groundPaint.step, M.tones[paint.tone], groundAt);
  }
  for (const ramp of mass.ramps ?? []) addRamp(roofs, mass.grid, ramp, baseY, earcut);
  for (const ramp of mass.pathRamps ?? []) addPathRamp(roofs, mass.grid, ramp, baseY, M.tones[ramp.tone ?? "patio"], M.tones[ramp.curbTone ?? ramp.tone ?? "patio"], M.tones.iron); // opt-in curved ramps
  const railGround = (p: Pt) => terrainSurfaceAt(groundAt, ...p);
  for (const line of mass.groundRails ?? []) {
    const points = line.map(([u, w]) => gridPoint(mass.grid, u, w));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!, b = points[i]!;
      addHandrail(roofs, a, b, railGround(a), railGround(b), earcut, M.ramp.groundPostSpacing, i === 1, railGround);
    }
  }
  for (const fence of mass.fences ?? []) { // opt-in picket fences and roof railings (Branscomb Quad)
    const points = fence.points.map(([u, w]) => gridPoint(mass.grid, u, w));
    const level = fence.y;
    const foot = level === undefined ? (p: Pt) => terrainSurfaceAt(groundAt, ...p)
      : (_: Pt, i: number) => baseY + (typeof level === "number" ? level : level[Math.min(i, level.length - 1)] ?? 0);
    const pickets = emptyMesh(); // close-up detail to look at, still solid to walk into at any distance
    addPicketFence(roofs, points, foot, fence.height, fence.pitch, M.tones[fence.tone ?? "iron"], fence.ornament, fence.scroll, pickets);
    appendMesh(detailOf(roofs), pickets);
    appendMesh(roofs.solid ??= emptyMesh(), pickets);
  }
  const stairs = [...(mass.stair ? [mass.stair] : []), ...(mass.stairs ?? [])];
  const slabs = [...(mass.slabs ?? [])];
  for (const st of stairs) { // front wall faces the stair front, the wall runs across it
    const sgn = st.flip ? -1 : 1, [cx, cz] = gridPoint(mass.grid, st.u, st.w);
    const g = mass.grid + (st.turn ?? 0);
    const [nx, nz] = st.axis === "w" ? gridPoint(g, 0, sgn) : gridPoint(g, sgn, 0), [ax, az] = st.axis === "w" ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1);
    const plan: GablePlan = { cx, cz, ax, az, half: st.width * 2 /* stair width is a quarter of the wall width */, halfAcross: 0, rectangularity: 1, front: [nx, nz] };
    const rise = st.rise ?? K.plinthH;
    const cheekTone = st.cheekTone ?? "brick";
    const cheek = st.brickCheeks ? { color: M.tones[cheekTone], finish: isUniformBrickTone(cheekTone) ? brickFinish : undefined, cap: M.tones.stone, capH: M.capH, over: st.cheekWidth ? M.capOver / 2 : M.capOver,
      top: st.cheekHeight ?? M.cheekTop, sloped: st.slopedCheeks, width: st.cheekWidth } : undefined;
    const exactRise = st.y0 !== undefined;
    const foot = stairBase(mass.grid, st, baseY, groundAt);
    const color = st.tone ? M.tones[st.tone] : st.light ? M.tones.stone : K.stone;
    addEntranceStair(roofs, plan, foot, rise, color, cheek, st.minW, st.tread, exactRise, st.bare, st.risers, st.landing, isUniformBrickTone(st.tone) ? brickFinish : undefined);
    if (st.rails) {
      const profile = stairProfile(rise, exactRise, st.risers);
      const landing = st.landing ?? S.landing;
      const reach = landing + (profile.n - 1) * (st.tread ?? S.tread);
      const width = Math.min(S.maxWidth, Math.max(st.minW ?? S.minWidth, st.width));
      const at = (d: number, o: number): Pt => [cx + d * nx + o * ax, cz + d * nz + o * az];
      // A sloping rail crosses the level treads at varying heights.
      const treadTop = ([x, z]: Pt) => {
        const d = (x - cx) * nx + (z - cz) * nz;
        const step = d < landing ? 0 : 1 + Math.floor((d - landing) / (st.tread ?? S.tread));
        return foot + profile.top - Math.min(step, profile.n - 1) * profile.rise;
      };
      for (const side of [-width / 2, width / 2]) {
        addHandrail(roofs, at(landing / 2, side), at(reach, side), foot + profile.top, foot + profile.rise, earcut, st.railSpacing, true, treadTop);
      }
    }
    if (st === mass.stair && mass.portal) addPortal(roofs, plan, baseY, stairProfile(rise, exactRise, st.risers).top, K.stone);
    if (st.trim && !st.turn) {
      const trim = stairTrim(st, rise);
      const y0 = st.y0;
      slabs.push(...(y0 === undefined ? trim : trim.map((part) => ({ ...part, y0: y0 + (part.y0 ?? 0) }))));
    }
  }
  for (const finial of mass.finials ?? []) {
    const [x, z] = gridPoint(mass.grid, finial.u, finial.w);
    addDome(roofs, x, baseY + finial.y, z, finial.r, finial.r, M.tones.stone);
  }
  for (const spire of mass.spires ?? []) { // opt-in pyramids (Benton Chapel tower cap and spire)
    const [x, z] = gridPoint(mass.grid, spire.u, spire.w);
    addPyramid(roofs, x, baseY + spire.y, z, spire.half, spire.h, mass.grid * RAD, M.tones[spire.tone ?? "verdigris"]);
  }
  for (const dormer of mass.dormers ?? []) addMansardDormer(roofs, mass.grid, dormer, baseY); // opt-in mansard dormers (Benson)
  for (const door of mass.archDoors ?? []) addArchDoor(roofs, mass.grid, door, baseY);
  for (const hood of mass.hoods ?? []) addArchHood(roofs, mass.grid, hood, baseY, brickFinish);
  for (const g of mass.curtainGables ?? []) addCurtainGable(roofs, mass.grid, g, baseY); // opt-in glazed gable ends (Recreation Center)
  if (mass.waveRoof) addWaveRoof(roofs, mass.grid, baseY, mass.waveRoof);
  if (mass.roofStrips) addRoofStrips(roofs, mass.grid, mass.roofStrips, baseY); // opt-in roof slots (Recreation Center)
  for (const g of mass.parapetGables ?? []) { // opt-in masonry parapet gables (Garland Hall, Neely Auditorium)
    const p = featureWindowFace(mass.grid, { u: g.u, w: g.w, axis: g.axis, flip: g.flip, y: g.eave, width: g.width, height: 0 }, baseY);
    const gTone = g.tone ?? "garlandGableBrick";
    const gSkin = g.facade ? facade.wallsFor?.(g.facade) : isUniformBrickTone(gTone) && brickFinish ? { data: brickFinish.data, textureMeters: { width: brickFinish.width, height: brickFinish.height, originY: brickFinish.originY } } : undefined;
    addParapetGable(roofs, p.x, p.z, p.nx, p.nz, p.y, g, M.tones[gTone], M.tones.limestone, gSkin);
  }
  for (const g of mass.gabledWalls ?? []) { // opt-in brick walls with angular openings (Benton Chapel, Divinity cloister)
    yield;
    addGabledWall(roofs, facade.wallsFor?.(g.facade) ?? { data: walls }, mass.grid, g, baseY, earcut);
  }
  if (mass.chapelFront) addChapelFront(roofs, mass.grid, mass.chapelFront, baseY); // opt-in leaded window, amber screen and doors
  for (const t of mass.bronzeTrees ?? []) addBronzeTree(roofs, mass.grid, t, groundAt); // opt-in cast tree (Central Library)
  for (const win of mass.canted ?? []) addCantedWindow(roofs, mass.grid, win, baseY); // opt-in leaning ribbon windows (Round Wing)
  for (const sail of mass.sails ?? []) addSail(roofs, mass.grid, sail, baseY); // opt-in tensile shade sails (Zerfoss courtyard)
  for (const { from, to, width, depth, tone } of mass.beams ?? []) {
    addBeam(detailOf(roofs), mass.grid, [from[0], from[1], baseY + from[2]],
      [to[0], to[1], baseY + to[2]], width, depth, M.tones[tone]);
  }
  for (const tube of mass.tubes ?? []) addTube(roofs, mass.grid, tube, baseY); // opt-in stacks, tanks and pipes (Power House)
  for (const sculpture of mass.sculptures ?? []) addSculpture(roofs, mass.grid, sculpture, groundAt); // opt-in lawn sculptures
  for (const wall of mass.gardenWalls ?? []) { // opt-in low masonry walls along a line (Garland rock garden)
    yield;
    addGardenWall(roofs, levelsOf(roofs), mass.grid, wall, baseY, groundAt, wall.kind === "brick" || wall.kind === "commons" ? brickFinish : undefined);
  }
  const plantingAt = plantingGround(mass, baseY, groundAt); // soil in raised garden beds carries the rocks and tufts
  for (const b of mass.boulders ?? []) { // opt-in landscape boulders (Garland rock garden); y lifts the base, e.g. onto a plinth
    const [x, z] = gridPoint(mass.grid, b.u, b.w), y = plantingAt(x, z), yaw = (mass.grid + (b.turn ?? 0)) * RAD;
    if (isGardenStone(b)) { // sunk by as much as the ground falls away under its foot
      const r = Math.max(b.size[0], b.size[2]) / 2;
      const low = Math.min(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => plantingAt(x + dx!, z + dz!)));
      const stone = { x, y: y + (b.y ?? 0), z, size: b.size, yaw, kind: b.kind, seed: b.seed, shape: b.shape, drop: Math.max(0, y - low) };
      const { near, far } = levelsOf(roofs);
      const first = near.positions.length / 3, light = emptyMesh();
      addGardenStone(near, stone);
      addGardenStone(light, { ...stone, far: true });
      markForSnow(near, first, "still"); // a rock must not come apart when snow lifts flat faces
      markForSnow(light, 0, "still");
      appendMesh(far, light);
      appendMesh(roofs.solid ??= emptyMesh(), light); // players bump into the light one
    } else {
      const stone = { x, y: y + (b.y ?? 0), z, size: b.size, yaw, kind: b.kind as BoulderKind, seed: b.seed };
      const full = emptyMesh(), core = CONFIG.boulders.core; // a light rock hides in the full one, which is close-up detail
      addBoulder(full, stone);
      appendMesh(detailOf(roofs), full);
      appendMesh(roofs.solid ??= emptyMesh(), full);
      addBoulder(roofs, { ...stone, size: [b.size[0] * core, b.size[1] * core, b.size[2] * core], coarse: true });
    }
  }
  for (const t of mass.tufts ?? []) { // opt-in grass tufts (Garland rock garden)
    const [x, z] = gridPoint(mass.grid, t.u, t.w);
    addGrassTuft(roofs, { x, y: plantingAt(x, z), z, height: t.h, radius: t.r, seed: t.seed, dry: t.dry });
  }
  for (const p of mass.plants ?? []) { // opt-in planted beds: trees, shrubs, grasses and litter (Garland rock garden)
    yield;
    if ("points" in p) addGardenPatch(roofs, mass.grid, p, plantingAt);
    else addGardenPlant(roofs, mass.grid, p, plantingAt);
  }
  for (const panel of panels) {
    if (mass.modeledWindows && canModel(panel)) {
      const oriel = (panel.depth ?? 0) > WM.projects, clear = oriel ? 0 : facing(panel);
      addModeledWindow(oriel ? roofs : detailOf(roofs), { ...panel, ...rooms, ...(clear && { depth: Math.max(panel.depth ?? 0, clear + WM.rim) }) }, roofs); // players bump into an oriel
    } else addFeatureWindow(roofs, panel);
  }
  for (const sl of slabs) {
    yield;
    const [cx, cz] = gridPoint(mass.grid, (sl.u[0] + sl.u[1]) / 2, (sl.w[0] + sl.w[1]) / 2);
    const color = sl.tone ? M.tones[sl.tone] : sl.brick ? M.tones.brick : K.stone;
    const sx = sl.w[1] - sl.w[0], sz = sl.u[1] - sl.u[0];
    const bearing = mass.grid + (sl.turn ?? 0), yaw = bearing * RAD;
    const finish = (isUniformBrickTone(sl.tone) || (!sl.tone && sl.brick)) && !sl.ashlar ? brickFinish : undefined;
    if (sl.only && sl.y0 !== undefined) { // opt-in single side: joint lines, reveals, panes, and reflective glass (Garland Hall)
      const target = sl.mirror ? (roofs.glass ??= emptyMesh()) : roofs;
      addSlabSide(target, cx, baseY + sl.y0, cz, sx, sl.h, sz, bearing, sl.only, sl.mirror ? [color[0]!, color[1]!, color[2]!, sl.mirror.clear] : color, sl.mirror?.calm, sl.mirror ? undefined : finish);
      continue;
    }
    const skin = sl.facade ? facade.wallsFor?.(sl.facade) : undefined;
    if (skin && sl.y0 !== undefined) { // textured pier: the four sides only, at the same texture scale as the walls
      const ring = ([[-sz, -sx], [sz, -sx], [sz, sx], [-sz, sx]] as const).map(([u, w]): Pt => {
        const [x, z] = gridPoint(bearing, u / 2, w / 2);
        return [cx + x, cz + z];
      });
      // A full masonry tile spans many window bays. Squeezing it into one bay makes the bricks tiny.
      const textureMeters = skin.textureMeters ?? { width: mass.bayWidth ?? F.bayWidth, height: F.floorHeight };
      addWalls(skin.data, ring, baseY + sl.y0, baseY + sl.y0 + sl.h, F.bayWidth, F.floorHeight, false, { textureMeters });
      continue;
    }
    if (sl.y0 !== undefined) {
      const bottom = sl.foundation ? Math.min(sl.y0, -CONFIG.terrain.buildingSkirt) : sl.y0;
      const target = sl.tone === "festoon" ? (roofs.lamps ??= emptyMesh()) : roofs;
      const over = sl.tone === "festoon" || sl.tone === "glass" || sl.tone === "door" ? 0 : M.slabOver;
      addBox(target, cx, baseY + bottom, cz, sx + 2 * over, sl.y0 + sl.h - bottom + over, sz + 2 * over, yaw, color, sl.faceW, finish, sl.brickTop);
      continue;
    }
    const { bottom, top } = sl.onGround ? (sl.rise === undefined ? { bottom: groundAt(cx, cz) - 0.3, top: groundAt(cx, cz) + sl.h } : { bottom: groundAt(cx, cz) + sl.rise, top: groundAt(cx, cz) + sl.rise + sl.h }) : slabSpan(baseY, groundAt(cx, cz), sl.h);
    addBox(roofs, cx, bottom, cz, sx, top - bottom, sz, yaw, color, undefined, finish);
    if (sl.ashlar) {
      const u = sz / 2, w = sx / 2;
      const ring = ([[-u, -w], [u, -w], [u, w], [-u, w]] as const).map(([a, b]): Pt => {
        const [x, z] = gridPoint(bearing, a, b);
        return [cx + x, cz + z];
      });
      addAshlarPlinth(detailOf(roofs), ring, bottom, top, true);
    }
    if (sl.cap) addBox(roofs, cx, top, cz, sx + 2 * M.capOver, M.capH, sz + 2 * M.capOver, yaw, sl.capTone ? M.tones[sl.capTone] : M.tones.patio);
    const ck = sl.checker; // alternating lighter paving cells just above the cap
    if (ck && sl.cap) for (let i = 0; i < ck.nu; i++) for (let j = 0; j < ck.nw; j++) {
      if ((i + j) % 2) continue;
      const du = sz / ck.nu, dw = sx / ck.nw;
      const [dx, dz] = gridPoint(bearing, (i + 0.5) * du - sz / 2, (j + 0.5) * dw - sx / 2);
      addBox(roofs, cx + dx, top + M.capH, cz + dz, dw, M.checkerH, du, yaw, M.tones[ck.tone]);
    }
  }
  if (mass.gardenKit) { // opt-in rails, benches, signs and tables (Garland rock garden)
    const first = roofs.positions.length / 3;
    addGardenKit(roofs, mass, baseY, groundAt);
    markForSnow(roofs, first, "still");
  }
  const table = M.patioTable;
  for (const seat of mass.patioTables ?? []) {
    if (seat.cafe || seat.square || seat.shade) {
      addCafeTable(roofs, mass.grid, seat, baseY + seat.y);
      continue;
    }
    const [x, z] = gridPoint(mass.grid, seat.u, seat.w);
    const y = baseY + seat.y, color = M.tones[seat.tone], yaw = mass.grid * RAD;
    addCylinder(roofs, x, y, z, table.legRadius, table.height, 8, M.tones.iron);
    addCylinder(roofs, x, y + table.height, z, table.radius, table.top, 16, color);
    for (const side of [-1, 1]) {
      const offset = side * table.chairOffset;
      const [sx, sz] = gridPoint(mass.grid, seat.u + offset, seat.w);
      const [bx, bz] = gridPoint(mass.grid, seat.u + offset + side * table.seatSize / 2, seat.w);
      addCylinder(roofs, sx, y, sz, table.legRadius, table.seatHeight, 8, M.tones.iron);
      addBox(roofs, sx, y + table.seatHeight, sz, table.seatSize, table.top, table.seatSize, yaw, color);
      addBox(roofs, bx, y + table.seatHeight, bz, table.seatSize, table.backHeight, table.backThickness, yaw, color);
    }
  }
  const U = M.umbrella;
  for (const um of mass.umbrellas ?? []) { // teal pole and cap on the patio slab
    const [cx, cz] = gridPoint(mass.grid, um.u, um.w), y = baseY + (mass.umbrellaY ?? 0.4);
    addCylinder(roofs, cx, y, cz, U.poleR, U.poleH, 6, M.tones.iron);
    const tone = M.tones[mass.umbrellaTone ?? "stone"];
    const top = y + U.poleH;
    addCylinder(roofs, cx, top, cz, U.capR, U.capH, 12, tone);
    if (mass.umbrellaTone) addDome(roofs, cx, top + U.capH, cz, U.capR, U.rise, tone, 12, 3);
  }
  if (mass.arc) {
    const [cx, cz] = gridPoint(mass.grid, mass.arc.u, mass.arc.w), [nx, nz] = gridPoint(mass.grid, mass.arc.flip ? -1 : 1, 0);
    if (mass.arc.fill) { // dark green planting bed inside the wall, a little below its cap
      const r = mass.arc.radius - M.arcWallInset, dp = mass.arc.depth ?? 1, sg = mass.arc.flip ? -1 : 1, y = groundAt(cx, cz) + M.arcFillY;
      const ring = Array.from({ length: M.plazaSegs + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / M.plazaSegs; return gridPoint(mass.grid, mass.arc!.u + sg * r * dp * Math.cos(a), mass.arc!.w + r * Math.sin(a)); });
      addFlatRoof(roofs, sg > 0 ? ring : ring.reverse(), [], y, M.planting, earcut);
    }
    addArcWall(roofs, cx, cz, nx, nz, mass.arc.radius, groundAt, mass.arc.brick ? M.tones.brick : K.stone, mass.arc.capped ? { height: M.arcHeight, cap: M.tones.stone, capH: M.capH, over: M.capOver } : undefined, mass.arc.depth, mass.arc.brick ? brickFinish : undefined);
  }
  if (mass.plaza) { // flat half disc of brick paving, straight edge on the plaza's u line
    const [cx, cz] = gridPoint(mass.grid, mass.plaza.u, mass.plaza.w);
    const y = groundAt(cx, cz) + M.plazaLift, pz = mass.plaza;
    if (pz.border) addFlatRoof(roofs, plazaRing(mass.grid, { ...pz, radius: pz.radius + pz.border }), [], y - 0.01, M.tones.paving, earcut); // tan paving under the red disc
    addFlatRoof(roofs, plazaRing(mass.grid, pz), [], y, M.tones.plaza, earcut);
  }
  const t = mass.tower;
  if (t) {
    const [cx, cz] = gridPoint(mass.grid, t.u, t.w);
    const s = Math.sin(mass.grid * RAD), c = Math.cos(mass.grid * RAD);
    addClockTower(roofs, { cx, cz, ax: s, az: c, half: 0, halfAcross: 0, rectangularity: 1 }, baseY, t.top, M.towerBrick, K.stone, K.white, K.slate, true, brickFinish);
  }
}
