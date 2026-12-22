// Lawn sculptures (opt-in Massing.sculptures): round bars leaving one joint, wrapped there by a moulded collar.
// Tubes (opt-in Massing.tubes) reuse the same bar for stacks, tanks and pipes.
import type { Sculpture, Tube } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { icosphere } from "./boulderGeometry";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";

const M = CONFIG.massing;
const S = M.sculpture;
const RAD = Math.PI / 180;

const add = (a: V, b: V, t: number): V => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Bar { dir: V; end: V }

/** Pure: each bar's direction and far end. A bar with no length is cut so the rim of its end rests on the ground. */
export function sculptureBars(grid: number, s: Sculpture, groundAt: (x: number, z: number) => number): { joint: V; bars: Bar[] } {
  const [x, z] = gridPoint(grid, ...s.at);
  const joint: V = [x, groundAt(x, z) + s.joint, z];
  const bars = s.bars.map(({ az, pitch, length }): Bar => {
    const [hx, hz] = gridPoint(grid, Math.cos(az * RAD), Math.sin(az * RAD));
    const c = Math.cos(pitch * RAD), rise = Math.sin(pitch * RAD);
    const dir: V = [hx * c, rise, hz * c];
    let l = length ?? 0;
    if (length === undefined) {
      // Repeat: the ground under the end depends on how far the bar reaches.
      for (let pass = 0; pass < 3; pass++) {
        const tip = add(joint, dir, l);
        l = (groundAt(tip[0], tip[2]) - S.sink + s.radius * c - joint[1]) / rise;
      }
    }
    return { dir, end: add(joint, dir, l) };
  });
  return { joint, bars };
}

/** Pure: how far the collar reaches from the joint toward `dir`: a tapered sleeve up each arm, blended where they meet. */
export function collarRadius(dir: V, arms: readonly V[], collar: { radius: number; endRadius: number; length: number }): number {
  const { radius, endRadius, length } = collar;
  const taper = (radius - endRadius) / length;
  const reach = arms.map((arm) => {
    const along = Math.min(1, dot(dir, arm));
    if (along <= 0) return radius;
    return Math.min(radius / (Math.sqrt(1 - along * along) + taper * along), length / along);
  });
  return reach.reduce((sum, t) => sum + t ** S.blend, 0) ** (1 / S.blend);
}

function addBar(mesh: MeshData, from: V, to: V, radius: number, color: readonly number[], end = radius): void {
  const axis = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const side = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const up = cross(side, axis);
  const out = Array.from({ length: S.segments }, (_, i): V => {
    const a = (i / S.segments) * Math.PI * 2;
    return add(add([0, 0, 0], side, Math.cos(a)), up, Math.sin(a));
  });
  const cap = vert(mesh, to, axis, [0, 0], color);
  const rim = out.map((n) => vert(mesh, add(to, n, end), axis, [0, 0], color));
  for (let i = 0; i < out.length; i++) {
    const j = (i + 1) % out.length, n = unit(add(out[i]!, out[j]!, 1));
    tri(mesh, cap, rim[i]!, rim[j]!, axis);
    const [a, b, c, d] = [add(from, out[i]!, radius), add(from, out[j]!, radius), add(to, out[j]!, end), add(to, out[i]!, end)]
      .map((p, k) => vert(mesh, p, k === 0 || k === 3 ? out[i]! : out[j]!, [0, 0], color));
    tri(mesh, a!, b!, c!, n);
    tri(mesh, a!, c!, d!, n);
  }
}

function addCollar(mesh: MeshData, joint: V, arms: readonly V[], collar: Sculpture["collar"]): void {
  const { points, faces } = icosphere(S.collarLevel);
  const placed = points.map((p): V => add(joint, p, collarRadius(p, arms, collar)));
  const normals = placed.map((): V => [0, 0, 0]);
  const flat = faces.map((f) => {
    const [a, b, c] = f.map((i) => placed[i]!) as [V, V, V];
    let n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    if (dot(n, points[f[0]]!) < 0) n = [-n[0], -n[1], -n[2]];
    for (const i of f) normals[i] = add(normals[i]!, n, 1);
    return unit(n);
  });
  const color = M.tones[collar.tone];
  const ids = placed.map((p, i) => vert(mesh, p, unit(normals[i]!), [0, 0], color));
  faces.forEach((f, i) => tri(mesh, ids[f[0]]!, ids[f[1]]!, ids[f[2]]!, flat[i]!));
}

export function addSculpture(mesh: MeshData, grid: number, s: Sculpture, groundAt: (x: number, z: number) => number): void {
  const { joint, bars } = sculptureBars(grid, s, groundAt);
  for (const bar of bars) addBar(mesh, joint, bar.end, s.radius, M.tones[s.tone]);
  addCollar(mesh, joint, bars.map((b) => b.dir), s.collar);
}

/** Opt-in Massing.tubes: a round stack, fan, tank or pipe between two points, with an optional dark open end. */
export function addTube(mesh: MeshData, grid: number, t: Tube, baseY: number): void {
  const at = ([u, w, y]: Tube["from"]): V => { const [x, z] = gridPoint(grid, u, w); return [x, baseY + y, z]; };
  const from = at(t.from), to = at(t.to), end = t.endRadius ?? t.radius;
  addBar(mesh, from, to, t.radius, M.tones[t.tone], end);
  if (t.mouth) addBar(mesh, to, add(to, unit(add(to, from, -1)), M.tube.lip), end * M.tube.mouth, M.tones[t.mouth]);
}

// Local coordinates are right, up and forward in the artwork's own frame.
// Overlapping ellipsoids give the small bronzes a continuous, faceted silhouette.
export function addStevensonBronze(mesh: MeshData, origin: V, bearing: number, kind: "ascension" | "bust"): void {
  const { bronze, patina: shade } = CONFIG.stevenson;
  const { points, faces } = icosphere(1);
  const rotate = ([x, y, z]: V): V => {
    const [dx, dz] = gridPoint(bearing, z, x);
    return [dx, y, dz];
  };
  const world = (v: V) => add(origin, rotate(v), 1);
  function form(center: V, [x, y, z]: V, color: readonly number[] = bronze) {
    const ids = points.map(([a, b, c]) => vert(mesh, world(add(center, [a*x, b*y, c*z], 1)),
      rotate(unit([a/x, b/y, c/z])), [0, 0], color));
    for (const [a, b, c] of faces) tri(mesh, ids[a]!, ids[b]!, ids[c]!, rotate(points[a]!));
  }
  if (kind === "bust") {
    form([0, 0.09, 0], [0.38, 0.16, 0.17], shade);
    form([0, 0.23, 0], [0.13, 0.17, 0.12]);
    form([0, 0.43, 0.02], [0.167, 0.215, 0.165]);
    form([0, 0.54, -0.02], [0.18, 0.13, 0.18], shade);
    form([0, 0.347, 0.116], [0.07, 0.013, 0.042], shade);
    form([0, 0.41, 0.18], [0.032, 0.06, 0.035]);
    for (const side of [-1, 1]) {
      form([0.16*side, 0.41, 0], [0.031, 0.06, 0.035]);
      form([0.064*side, 0.46, 0.17], [0.039, 0.013, 0.011], shade);
    }
    return;
  }
  // Ascension, reference 02. The arch openings face the stair landing.
  const { radius, height, thickness, highlight } = CONFIG.stevenson.ascension;
  const sectors = 72;
  const shell = (i: number, f: number, inset: number): V => {
    const a = i * 2 * Math.PI / sectors;
    const span = Math.max(0, 1 - Math.abs(i % 12 - 6) / 5);
    const t = f * (Math.PI / 2 - 0.81 * Math.sqrt(span));
    const r = (radius - inset) * Math.sin(t);
    return [r*Math.cos(a), (height - inset)*Math.cos(t), r*Math.sin(a)];
  };
  function facet(p: V[], outward: V, color: readonly number[]) {
    let n = unit(cross(add(p[1]!, p[0]!, -1), add(p[2]!, p[0]!, -1)));
    if (dot(n, outward) < 0) n = [-n[0], -n[1], -n[2]];
    const normal = rotate(n);
    const ids = p.map(v => vert(mesh, world(v), normal, [0, 0], color));
    for (let k = 2; k < ids.length; k++) tri(mesh, ids[0]!, ids[k-1]!, ids[k]!, normal);
  }
  for (let i = 0; i < sectors; i++) {
    for (const inset of [0, thickness]) for (let j = 0; j < 7; j++) {
      const a = shell(i, j/7, inset), b = shell(i+1, (j+1)/7, inset), c = shell(i, (j+1)/7, inset);
      facet(j ? [a, shell(i+1, j/7, inset), b, c] : [a, b, c],
        inset ? [-b[0], -b[1], -b[2]] : b, inset ? shade : bronze);
    }
    facet([shell(i, 1, 0), shell(i+1, 1, 0), shell(i+1, 1, thickness), shell(i, 1, thickness)],
      [0,-1,0], highlight);
  }

  // Sweep elliptical sections along each anatomical axis. Neighbouring
  // sections define the surface slope, including at the wrists and ankles.
  type Section = [x: number, y: number, z: number, width: number, depth: number];
  function sweep(rows: Section[], across: V = [1,0,0]) {
    const center = ([x,y,z]: Section): V => [x,y,z];
    const sides = 10;
    const rings = rows.map((row, i) => {
      const axis = unit(add(center(rows[i+1] ?? row), center(rows[i-1] ?? row), -1));
      const v = unit(cross(axis, across)), u = cross(v, axis);
      return Array.from({length: sides}, (_, k) => {
        const a = k * 2 * Math.PI / sides;
        return add(add(center(row), u, row[3]*Math.cos(a)), v, row[4]*Math.sin(a));
      });
    });
    const ids = rings.map((ring, i) => ring.map((p,k) => {
      const tangent = add(ring[(k+1)%sides]!, ring[(k+sides-1)%sides]!, -1);
      const along = add(rings[i+1]?.[k] ?? p, rings[i-1]?.[k] ?? p, -1);
      const n = unit(cross(tangent, along));
      return vert(mesh, world(p), rotate(n), [0,0], bronze);
    }));
    for (let i = 1; i < rings.length; i++) {
      const a = ids[i-1]!, b = ids[i]!;
      for (let k = 0; k < sides; k++) {
        const l = (k+1)%sides;
        const n = rotate(add(rings[i]![k]!, center(rows[i]!), -1));
        tri(mesh, a[k]!, a[l]!, b[k]!, n);
        tri(mesh, b[k]!, a[l]!, b[l]!, n);
      }
    }
    for (const i of [0, rows.length-1]) {
      facet(rings[i]!, add(center(rows[i]!), center(rows[i ? i-1 : 1]!), -1), bronze);
    }
  }

  // Pelvis forward, spine arched back, chin lifted towards the sky.
  sweep([[0,.78,0,.065,.06],[0,.84,.015,.121,.097],[0,.92,.01,.109,.092],
    [.01,.99,-.018,.097,.079],[.016,1.03,-.03,.119,.092],[.021,1.07,-.045,.13,.097],
    [.033,1.16,-.09,.163,.113],[.04,1.22,-.13,.145,.09],
    [.045,1.25,-.16,.072,.068],[.05,1.28,-.215,.058,.059]]);
  sweep([[.05,1.28,-.16,.046,.044],[.05,1.301,-.204,.07,.081],
    [.05,1.31,-.266,.082,.097],[.05,1.307,-.32,.073,.081],[.05,1.3,-.36,.036,.04]]);
  form([.05,1.394,-.223],[.018,.023,.035], highlight);
  for (const s of [-1,1]) {
    form([.05+s*.078,1.30,-.237],[.015,.026,.019]);
    form([.2*s,.65,.165],[.061,.063,.063]);
    form([.151*s,.07,.062],[.059,.065,.061]);
    sweep([[.067*s,.9,.006,.06,.069],[.1*s,.82,.045,.088,.086],
      [.156*s,.73,.104,.079,.074],[.195*s,.657,.157,.061,.062],
      [.2*s,.634,.168,.043,.043]]);
    sweep([[.2*s,.65,.2,.039,.04],[.196*s,.651,.151,.06,.056],
      [.17*s,.664,.025,.053,.052],[.135*s,.65,-.155,.034,.033],
      [.13*s,.652,-.205,.039,.043],[.14*s,.598,-.296,.045,.026]]);
    sweep([[.16*s+.04,1.228,-.122,.026,.026],[.173*s+.04,1.18,-.122,.064,.068],
      [.204*s+.04,1.101,-.15,.051,.05],[.239*s+.04,.995,-.194,.036,.039],
      [.263*s+.04,.926,-.216,.045,.044],[.305*s+.04,.796,-.25,.026,.026],
      [.326*s+.04,.747,-.26,.046,.022],[.331*s+.04,.688,-.25,.035,.016],[.33*s+.04,.679,-.246,.021,.009]]);
    form([.304*s+.04,.74,-.234],[.015,.035,.015]);
  }

  // Bowed figure braced under the vault.
  sweep([[0,.215,-.22,.087,.072],[0,.29,-.12,.148,.114],[0,.365,.075,.126,.112],
    [0,.388,.214,.18,.114],[0,.345,.31,.107,.079],[0,.311,.36,.057,.052]]);
  form([0,.261,.397],[.078,.107,.084]);
  for (const s of [-1,1]) {
    sweep([[.115*s,.41,.224,.055,.06],[.182*s,.354,.252,.069,.062],
      [.25*s,.237,.278,.047,.047],[.243*s,.166,.321,.052,.046],[.218*s,.034,.414,.031,.031]]);
    form([.218*s,.028,.433],[.049,.032,.07]);
    sweep([[.081*s,.278,-.175,.075,.071],[.141*s,.171,-.067,.08,.078],
      [.155*s,.064,.065,.057,.06]]);
    sweep([[.155*s,.065,.082,.05,.05],[.144*s,.065,-.079,.061,.057],
      [.118*s,.041,-.28,.042,.042],[.12*s,.03,-.355,.041,.03]]);
  }
}
