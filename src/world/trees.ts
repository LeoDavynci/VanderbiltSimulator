import { worldJson } from "../core/worldJson";
import { greekWalkTest } from "../props/greekRow";
import { circuitLap } from "../modes/grandPrixDrive";
import { onShopLot } from "../props/shopLot";
import { propLevels } from "./sitePropModels";
import { benchSeats, type FurnitureSeat } from "../props/furnitureSeats";
import type { Road } from "../props/roadMath";
import { roadTest } from "../props/roadSurface";
import { distanceToPeabodyBridge } from "./peabodyBridgeLayout";
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import type { System } from "../core/game";
import { CONFIG, type TreeKind } from "../core/config";
import { isLite } from "../core/gpuMemory";
import { InstanceSet } from "../props/instanceSet";
import { writeMatrix } from "../props/instanceLod";
import { inParkClearing } from "../../shared/centennialPark";
import { inCornerClearing } from "../../shared/midtownCorner";
import { inTreeClearing, plantedBenches, plantedTrees } from "../props/treeClearings";
import { treeHitsBuilding } from "../props/treeClearance";
import { onCommonsPaving } from "../props/commonsClear";
import { fitCrowns, keepOutWalls } from "../props/treeWalls";
import type { Colliders } from "../props/colliders";
import { inPlayZone } from "../../shared/playZone";
import { leafTile } from "./foliageAtlas";
import { createFoliageMaterial } from "./foliageMaterial";
import { leafMaps, leafMaterial, leafShadowMaterial } from "./hyperLeaves";
import { leafColors, treeCaster, treeGeometry, treeMesh, treeModels } from "./hyperTrees";
import { isHyper } from "./hyperMaterial";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { along, makeTrunk, type P3, treeWood, type TreeWood, type Trunk, trunkRings } from "./treeWood";
import { createAlumniFairyLights } from "./alumniFairyLights";
import { pointInPolygon } from "../props/streetProps";

export interface TreesJson {
  trees: { x: number; z: number; height: number; crownRadius: number; genus?: string }[];
  /** Hand plantings after the same wall clearance pass as the surveyed trees. */
  planted?: TreesJson["trees"];
  benches: { x: number; z: number; yaw: number; court?: boolean; lift?: number }[];
}
type HeightAt = (x: number, z: number) => number;

const TRUNK: [number, number, number] = [0.36, 0.28, 0.22];
export const LEAF: [number, number, number][] = [[0.2, 0.5, 0.18], [0.24, 0.55, 0.2], [0.18, 0.45, 0.17], [0.27, 0.55, 0.18]]; // color variants, kept close in red so tinting does not turn trunks red
// Instance color multipliers relative to LEAF[0] (spring light, deep dark) picked by deterministic hash. Autumn colors are separate meshes.
const SPECIAL: [number, number, number][] = [[1.25, 1.2, 1.1], [0.7, 0.75, 0.8]];
type Rgb = [number, number, number];
const AUTUMN: Record<Exclude<Variant, "green">, Rgb> = { yellow: [0.72, 0.64, 0.16], gold: [0.62, 0.5, 0.14], orange: [0.7, 0.36, 0.1], red: [0.6, 0.2, 0.13] }; // baked into separate meshes so trunks stay brown
const WOOD: [number, number, number] = [0.5, 0.36, 0.2];

const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Meshes are built unit sized (tree: height 1, crown radius 1) and scaled per instance.
let uid = 0;
function paint(m: Mesh, [r, g, b]: Rgb, alpha = 1): Mesh {
  const n = m.getTotalVertices();
  const c: number[] = [];
  for (let i = 0; i < n; i++) c.push(r, g, b, alpha);
  m.setVerticesData(VertexBuffer.ColorKind, c);
  return m;
}
function merged(parts: Mesh[], name: string, mat: StandardMaterial, preserveNormalsFor?: Mesh): Mesh {
  if (CONFIG.trees.flat && preserveNormalsFor) {
    for (const part of parts) {
      if (part !== preserveNormalsFor) part.convertToFlatShadedMesh();
    }
  }
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  m.name = name + uid++;
  m.material = mat;
  if (CONFIG.trees.flat && !preserveNormalsFor) m.convertToFlatShadedMesh();
  return m;
}
function levelMaterial(scene: Scene): StandardMaterial {
  const mat = new StandardMaterial("propLod" + uid++, scene);
  mat.specularColor = Color3.Black();
  return mat; // diffuse stays white: vertex color times instance color gives the final tint
}

/** Fallback rounded crown using small, fixed leaf cards. */
function leafCrown(scene: Scene, n: number, per: number, seed: number, leaf: Rgb, volume: CrownVolume): Mesh {
  const K = CONFIG.trees.clumps, Lf = CONFIG.trees.leaves;
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const ny = ((i + 0.5) / n) * 2 - 1, ring = Math.sqrt(1 - ny * ny), phi = i * 2.39996 + seed, f = 0.4 + 0.6 * hash(seed + i * 7.3);
    const cx = Math.cos(phi) * ring * K.rx * f, cz = Math.sin(phi) * ring * K.rx * f, cy = K.cy + ny * K.ry * f;
    const size = Lf.len * (0.6 + 1.1 * hash(seed + i * 3.1) ** 1.4); // different size per cluster
    const normal = crownNormal(cx, cy, cz, volume);
    const m = Math.max(4, per);
    for (let j = 0; j < m; j++) {
      // Leaves radiate over a ball (not a flat fan): directions spiral over the sphere, upper hemisphere weighted, so each cluster reads as a round lump.
      const yy = -0.35 + 1.35 * ((j + 0.5) / m), ring2 = Math.sqrt(Math.max(0, 1 - yy * yy)), th = j * 2.39996 + hash(seed + i * 13 + j) * 0.9 + hash(seed + i * 31.7) * 6.2832; // each clump spins by its own random yaw
      const dx = Math.cos(th) * ring2, dy = yy, dz = Math.sin(th) * ring2;
      const hl = Math.hypot(dx, dz) || 1, w0x = -dz / hl, w0z = dx / hl; // base width axis: horizontal, perpendicular to the leaf direction
      const roll = (hash(seed + i * 41 + j * 17) - 0.5) * 2 * Lf.roll, cr = Math.cos(roll), sr = Math.sin(roll); // random roll about the leaf axis tilts the card out of the horizontal
      const wx = cr * w0x + sr * (-dy * w0z), wy = sr * (dz * w0x - dx * w0z), wz = cr * w0z + sr * (dy * w0x); // w = cr*w0 + sr*(d x w0)
      const s = (0.85 + 0.3 * hash(seed + i * 19 + j * 7)) * size, ys = Lf.squash; // ys: the tree is stretched vertically at draw time, so squash the ball to stay round
      const base = pos.length / 3;
      for (const [u, v] of [[0, 0], [0.28, -0.5], [0.28, 0.5], [0.72, -0.5], [0.72, 0.5], [1, 0]] as const) {
        pos.push(cx + dx * u * s + wx * v * s, cy + (dy * u * s + wy * v * s) * ys, cz + dz * u * s + wz * v * s);
        col.push(...leaf, CONFIG.foliage.staticLeafAlpha);
        nor.push(...normal);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4, base + 3, base + 5, base + 4);
    }
  }
  const mesh = new Mesh("leafCrown", scene), vd = new VertexData();
  vd.positions = pos; vd.colors = col; vd.normals = nor; vd.indices = idx; vd.uvs = new Array((pos.length / 3) * 2).fill(0.5); // same attributes as the trunk cylinders so the parts merge
  vd.applyToMesh(mesh);
  return mesh;
}

type ClumpPoint = [number, number];

/** The card of one leaf clump. Up close a fan round its middle, which the shader domes toward the camera. From the middle distance a flat
 * square: the leaves are in the picture, so there is nothing to see in more triangles. */
function bundleCard(domed: boolean): { vertices: ClumpPoint[]; indices: number[] } {
  if (!domed) return { vertices: [[-1, -1], [1, -1], [1, 1], [-1, 1]], indices: [0, 1, 2, 0, 2, 3] };
  const { rim } = CONFIG.trees.clumps.atlas, vertices: ClumpPoint[] = [[0, 0]], indices: number[] = [];
  for (let i = 0; i < rim; i++) {
    const angle = i * 2 * Math.PI / rim;
    vertices.push([Math.cos(angle), Math.sin(angle)]);
    indices.push(0, 1 + i, 1 + (i + 1) % rim);
  }
  return { vertices, indices };
}

/** Even directions for the groups within a lobe and the clumps around each group. */
function crownDirection(i: number, count: number, spin: number): [number, number, number] {
  const y = ((i + 0.5) / count) * 2 - 1;
  const ring = Math.sqrt(1 - y * y), angle = i * 2.39996 + spin;
  return [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
}

function mainLimbTip(x: number, y: number, z: number): Vector3 {
  const reach = CONFIG.trees.trunk.lobeReach;
  return new Vector3(x * reach, y, z * reach);
}

/** Enlarge the bundles beside their supporting limb and trunk. */
export function barkClumpScale(x: number, y: number, z: number, trunkHeight: number, tip: { x: number; y: number; z: number }): number {
  const K = CONFIG.trees.clumps;
  const branchY = tip.y - trunkHeight, heightFromFork = y - trunkHeight;
  const lengthSquared = tip.x ** 2 + branchY ** 2 + tip.z ** 2;
  const fraction = lengthSquared > 0 ? (x * tip.x + heightFromFork * branchY + z * tip.z) / lengthSquared : 0;
  const along = Math.min(1, Math.max(0, fraction));
  const limbDistance = Math.hypot(x - along * tip.x, heightFromFork - along * branchY, z - along * tip.z);
  const trunkDistance = Math.hypot(x, y - Math.min(trunkHeight, Math.max(0, y)), z);
  const fill = Math.max(0, 1 - Math.min(limbDistance, trunkDistance) / K.barkFillRadius);
  return 1 + K.barkFillBoost * fill * fill * (3 - 2 * fill);
}

/** A crown is a set of camera-facing clumps, with the radius in color alpha and offsets in UV. */
function billboardCrown(scene: Scene, seed: number, leaf: Rgb, shape: TreeShape, volume: CrownVolume, detailed: boolean, clumps?: number, style?: string): Mesh {
  const K = CONFIG.trees.clumps;
  const n = clumps ?? (detailed ? K.near : K.mid);
  const { uvTilePadding } = K.atlas;
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], uv: number[] = [];
  const { vertices, indices } = bundleCard(detailed || clumps !== undefined); // a bush, with its own number of clumps, is seen from close by
  const total = shape.lobes.reduce((a, l) => a + l[3] * l[3] * l[4], 0);
  shape.lobes.forEach(([lx, ly, lz, rx, ry], j) => {
    const share = rx * rx * ry / total, lobeSeed = seed + j * 101;
    const tip = mainLimbTip(lx, ly, lz);
    const count = Math.max(10, Math.round(n * share));
    const groupCount = Math.max(K.minGroups, Math.round(K.groups * share));
    const [minReach, maxReach] = K.groupReach;
    const groups = Array.from({ length: groupCount }, (_, group) => {
      const key = lobeSeed + group * 71;
      const [x, y, z] = crownDirection(group, groupCount, lobeSeed);
      const reach = group === 0 ? 0 : minReach + (maxReach - minReach) * hash(key + 5);
      return { x: x * reach, y: y * reach, z: z * reach };
    });
    for (let i = 0; i < count; i++) {
      const groupIndex = i % groupCount, group = groups[groupIndex]!;
      const member = Math.floor(i / groupCount), key = lobeSeed + i * 31.7;
      const members = Math.ceil((count - groupIndex) / groupCount);
      const [dx, dy, dz] = crownDirection(member, members, lobeSeed + groupIndex * 7);
      const spread = K.groupSpread * Math.cbrt(hash(key + 7));
      const ny = group.y + dy * spread;
      const cx = lx + (group.x + dx * spread) * rx;
      const cy = ly + ny * ry;
      const cz = lz + (group.z + dz * spread) * rx;
      const [minSize, maxSize] = K.sizeRange;
      const barkScale = barkClumpScale(cx, cy, cz, shape.trunkH, tip);
      const size = (minSize + (maxSize - minSize) * hash(key + 3)) * barkScale * (detailed ? 1 : K.midSizeMul);
      const normal = crownNormal(cx, cy, cz, volume);
      const tile = leafTile(style, hash(key + 41));
      const base = pos.length / 3;
      for (const [ox, oy] of vertices) {
        pos.push(cx + ox * size, cy + oy * size, cz);
        nor.push(...normal);
        // The integer part selects the atlas tile while the fraction locates the vertex in the bundle.
        const u = uvTilePadding + (0.5 + ox * 0.5) * (1 - 2 * uvTilePadding);
        uv.push(tile + u, 0.5 + oy * 0.5);
        col.push(...leaf, size);
      }
      for (const offset of indices) idx.push(base + offset);
    }
  });
  const mesh = new Mesh("leafCrown", scene), vd = new VertexData();
  vd.positions = pos; vd.colors = col; vd.normals = nor; vd.indices = idx; vd.uvs = uv;
  vd.applyToMesh(mesh);
  return mesh;
}

/** Bark color and its vertex alpha, a mark that keeps the crown's tint off it. */
interface Bark { color: Rgb; alpha: number }

/** A tapered cylinder from point a to point b, painted bark, ready to merge. */
function limb(scene: Scene, a: Vector3, b: Vector3, d0: number, d1: number, tess: number, bark: Bark): Mesh {
  const d = b.subtract(a), len = d.length(), c = MeshBuilder.CreateCylinder("b", { height: len, diameterTop: d1, diameterBottom: d0, tessellation: tess }, scene);
  c.rotation.set(Math.acos(Math.min(1, Math.max(-1, d.y / len))), Math.atan2(d.x, d.z), 0); // tilt from vertical, then yaw toward the target
  c.position.copyFrom(a.add(b).scale(0.5)); c.bakeCurrentTransformIntoVertices();
  return paint(c, bark.color, bark.alpha);
}

/** A tube along path with diameter d[k] at path[k], painted bark (ridged on a detailed trunk). */
function tube(scene: Scene, path: readonly P3[], d: readonly number[], tess: number, ridged: boolean, bark: Bark): Mesh {
  const m = MeshBuilder.CreateTube("w", { path: path.map((p) => new Vector3(...p)), radiusFunction: (i) => d[i]! / 2, tessellation: tess, cap: Mesh.NO_CAP }, scene);
  return ridged ? paintBark(m, bark) : paint(m, bark.color, bark.alpha);
}

/** Pure: a level of detail of the wood: boughs up to order sides.length - 1, each thinned to points[order] path points, and every
 * bough re-seated on its thinned parent so nothing floats free of what it grows from. */
export function woodPaths(wood: TreeWood, points: readonly number[]): { path: P3[]; d: number[]; order: number }[] {
  const out: ({ path: P3[]; d: number[]; order: number } | null)[] = [];
  wood.boughs.forEach((b) => {
    if (b.order >= points.length) { out.push(null); return; }
    const n = Math.max(2, Math.min(points[b.order]!, b.path.length)), pick = (k: number) => Math.round((k * (b.path.length - 1)) / (n - 1));
    const path = Array.from({ length: n }, (_, k) => [...b.path[pick(k)]!] as P3), d = Array.from({ length: n }, (_, k) => b.d[pick(k)]!);
    const parent = b.parent === undefined ? null : out[b.parent];
    if (parent) path[0] = along(parent.path, b.at ?? 0);
    out.push({ path, d, order: b.order });
  });
  return out.filter((b) => b !== null);
}

/** The wood of one tree form at a level of detail: sides per bough order and path points per order. */
function woodMeshes(scene: Scene, wood: TreeWood, sides: readonly number[], points: readonly number[], bark: Bark): Mesh[] {
  return woodPaths(wood, points.slice(0, sides.length)).map((b) => tube(scene, b.path, b.d, sides[b.order]!, b.order === 0 && sides[0]! >= 6, bark));
}

/** Bark: vertical ridge stripes in bands along the trunk, darker toward the root. */
function paintBark(m: Mesh, { color, alpha }: Bark): Mesh {
  const pos = m.getVerticesData(VertexBuffer.PositionKind)!, col: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const ridge = Math.round((Math.atan2(pos[i + 2]!, pos[i]!) + Math.PI) * 2), band = Math.floor(pos[i + 1]! * 14);
    const k = (0.88 + 0.12 * hash(ridge * 13 + band * 7)) * (0.8 + 0.3 * Math.min(1, pos[i + 1]! / 0.3));
    col.push(color[0] * k, color[1] * k, color[2] * k, alpha);
  }
  m.setVerticesData(VertexBuffer.ColorKind, col);
  return m;
}

interface CrownVolume {
  center: Rgb;
  radii: Rgb;
}

function crownVolume(shape: TreeShape): CrownVolume {
  const { reach, radiusPad, heightPad } = CONFIG.trees.proxy;
  const { lobes } = shape;
  const xs = lobes.map(([x, , , radius]) => [x - radius * reach, x + radius * reach] as const);
  const ys = lobes.map(([, y, , , radius]) => [y - radius * reach, y + radius * reach] as const);
  const zs = lobes.map(([, , z, radius]) => [z - radius * reach, z + radius * reach] as const);
  const fit = (intervals: readonly (readonly [number, number])[], padding: number) => {
    const lo = Math.min(...intervals.map(([min]) => min)), hi = Math.max(...intervals.map(([, max]) => max));
    return [(lo + hi) / 2, (hi - lo) / 2 + padding] as const;
  };
  const [x, rx] = fit(xs, radiusPad), [y, ry] = fit(ys, heightPad), [z, rz] = fit(zs, radiusPad);
  return { center: [x, y, z], radii: [rx, ry, rz] };
}

/** Sample the same ellipsoid normal for close bundles and the solid canopy. */
function crownNormal(x: number, y: number, z: number, volume: CrownVolume): Rgb {
  const [cx, cy, cz] = volume.center, [rx, ry, rz] = volume.radii;
  return [(x - cx) / (rx * rx), (y - cy) / (ry * ry) + CONFIG.trees.proxy.lightLift / ry, (z - cz) / (rz * rz)];
}

function solidCrown(scene: Scene, shape: TreeShape, volume: CrownVolume, subdivisions: number, seed: number, leaf: Rgb, fuzzy = false): Mesh {
  const mesh = MeshBuilder.CreateIcoSphere("crown", { radius: 1, subdivisions, flat: false }, scene);
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const nor = mesh.getVerticesData(VertexBuffer.NormalKind)!;
  const [cx, cy, cz] = volume.center, [rx, ry, rz] = volume.radii;
  const P = CONFIG.trees.proxy;
  const lobes = shape.lobes.map(([lx, ly, lz, width, height]) => {
    const horizontal = width * P.reach + P.radiusPad, vertical = height * P.reach + P.heightPad;
    const tx = (cx - lx) / horizontal, ty = (cy - ly) / vertical, tz = (cz - lz) / horizontal;
    return { horizontal, vertical, tx, ty, tz, c: tx * tx + ty * ty + tz * tz - 1 };
  });
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!;
    const vx = x * rx, vy = y * ry, vz = z * rz;
    // A single connected shell follows the outer reach of the overlapping lobes.
    let reach: number = P.coreRadius;
    for (const { horizontal, vertical, tx, ty, tz, c } of lobes) {
      const u = vx / horizontal, v = vy / vertical, w = vz / horizontal;
      const a = u * u + v * v + w * w, b = u * tx + v * ty + w * tz;
      const discriminant = b * b - a * c;
      if (discriminant >= 0) reach = Math.max(reach, (-b + Math.sqrt(discriminant)) / a);
    }
    const wave = Math.sin(4 * x + 3 * z + seed) * Math.sin(5 * y - 2 * z);
    const scale = 1 + (reach - 1) * P.lobeBlend + P.roughness * wave;
    pos[i] = cx + vx * scale;
    pos[i + 1] = cy + vy * scale * P.heightScale;
    pos[i + 2] = cz + vz * scale;
    const [nx, ny, nz] = crownNormal(pos[i]!, cy + vy * scale, pos[i + 2]!, volume);
    nor[i] = nx;
    nor[i + 1] = ny;
    nor[i + 2] = nz;
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, pos);
  mesh.setVerticesData(VertexBuffer.NormalKind, nor);
  return paint(mesh, leaf, fuzzy ? CONFIG.foliage.proxyLeafAlpha : CONFIG.foliage.staticLeafAlpha);
}

/** A flat jagged disc standing where the crown is, turned to the camera each refill. Normals point up so it is lit like a canopy top. */
function blobMesh(scene: Scene, name: string, mat: StandardMaterial, volume: CrownVolume, radius: number, leaf: Rgb, seed: number): Mesh {
  const n = CONFIG.props.treeBlobSides, cy = volume.center[1];
  const positions = [0, cy, 0], indices: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 0.8 + 0.3 * hash(seed + i * 7);
    positions.push(Math.cos(a) * radius * r, cy + Math.sin(a) * (1 - cy) * r, 0);
    const j = 1 + ((i + 1) % n);
    indices.push(0, i + 1, j, 0, j, i + 1); // both windings, so culling never hides it
  }
  const mesh = new Mesh(name, scene);
  Object.assign(new VertexData(), { positions, indices, normals: Array.from({ length: n + 1 }, () => [0, 1, 0]).flat(), uvs: new Array((n + 1) * 2).fill(0.5) }).applyToMesh(mesh); // the foliage shader reads uv
  paint(mesh, leaf, CONFIG.foliage.staticLeafAlpha);
  mesh.material = mat;
  return mesh;
}

const DETAIL_WOOD_POINTS = [8, 5, 3, 2] as const;
const DETAIL_WOOD_SIDES = [7, 5, 4, 3] as const;

export function treeLevels(scene: Scene, mat: StandardMaterial, variant: Variant = "green", tag = "", shapeIdx = 0, kind?: TreeKind): Mesh[] {
  return buildTreeLevels(scene, mat, variant, tag, shapeIdx, true, kind).levels;
}

const treeSeed = (tag: string, shapeIdx: number): number => tag.length * 5 + 1 + shapeIdx * 17;

/** Pure: the wood of one tree mesh, by its name tag and crown shape. */
function treeForm(tag: string, shapeIdx: number) {
  const T = CONFIG.trees, raw = T.shapes[shapeIdx]!, W = T.crownWide, H = T.crownTall;
  // Wider and taller crowns only: lobes spread out in x and z, grow in half height, and keep their bottom edge so the trunk and its first branches stay as they were.
  const seed = treeSeed(tag, shapeIdx);
  const lobes = raw.lobes.map(([x, y, z, r, hh]) => [x * W, y + hh * (H - 1), z * W, r * W, hh * H] as const);
  const wood = treeWood(raw.trunkH, lobes, seed, false, raw.w ? Infinity : Math.max(...lobes.map(([, y]) => y))); // low forks grow long limbs, which would stick out of the top
  return { raw, seed, wood };
}

/** Pure: the baked green of a tree of unknown genus, some of them a little dry. */
function plainGreen(seed: number): Rgb {
  const K = CONFIG.trees.clumps, dry = K.brownFrac * K.brownMix * hash(seed + 28);
  return LEAF[0]!.map((channel, i) => channel + (K.brown[i]! - channel) * dry) as Rgb;
}

function buildTreeLevels(scene: Scene, mat: StandardMaterial, variant: Variant, tag: string, shapeIdx: number, close = true, kind?: TreeKind) {
  const T = CONFIG.trees, K = T.clumps;
  const { raw, seed, wood } = treeForm(tag, shapeIdx);
  const shape: TreeShape = { ...raw, lobes: wood.lobes }; // the crown sits over the trunk's leaning top
  const volume = crownVolume(shape);
  const leaf = kind ? [...kind.green] as Rgb : variant === "green" ? plainGreen(seed) : AUTUMN[variant];
  const bark: Bark = { color: kind ? [...kind.bark] : TRUNK, alpha: CONFIG.foliage.ownBarkAlpha };
  const crown = (detailed: boolean) => {
    const subdivisions = detailed ? T.proxy.closeSubdivisions : T.proxy.midSubdivisions;
    if (!T.flat) return solidCrown(scene, shape, volume, subdivisions, seed, leaf);
    if (T.billboard) return billboardCrown(scene, seed, leaf, shape, volume, detailed, undefined, kind?.leaf);
    return leafCrown(scene, detailed ? K.near : K.mid, T.leaves.perNear, seed, leaf, volume);
  };
  const near = close ? crown(true) : null, mid = crown(false);
  const far = solidCrown(scene, shape, volume, T.proxy.farSubdivisions, seed, leaf, true);
  const trunkHeight = Math.max(shape.trunkH, volume.center[1]);
  const levels = [
    ...(near ? [merged([...woodMeshes(scene, wood, DETAIL_WOOD_SIDES, DETAIL_WOOD_POINTS, bark), near], "treeL0_" + tag, mat, near)] : []), // phones go without
    merged([...woodMeshes(scene, wood, [T.proxy.midTrunkSides, 4], [5, 3], bark), mid], "treeL1_" + tag, mat, mid),
    merged([limb(scene, new Vector3(0, wood.boughs[0]!.path[0]![1], 0), new Vector3(wood.top[0], trunkHeight, wood.top[2]), T.trunk.bottom * (1 + T.wood.flare * 0.5), T.trunk.top, T.proxy.farTrunkSides, bark), far], "treeL2_" + tag, mat, far),
    blobMesh(scene, "treeL3_" + tag, mat, volume, Math.max(...shape.lobes.map(([x, , z, r]) => Math.hypot(x, z) + r)), leaf, seed),
  ];
  return { levels, wood };
}

/** Pure: how much of its crown a tree wears, minLeaf to 1 full, picked by position. A half normal: most trees are full, fewer and fewer are thinner, none bare. Evergreens stay full. */
export function treeLeafiness(t: { x: number; z: number; genus?: string }): number {
  if ([...CONFIG.trees.evergreenGenera, ...CONFIG.trees.coniferGenera].includes(t.genus ?? "")) return 1;
  const u = Math.max(1e-6, hash(t.x * 2.171 + t.z * 0.913 + 17)), v = hash(t.x * 0.613 + t.z * 1.877 + 29);
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); // Box-Muller
  const m = CONFIG.trees.minLeaf;
  return m + (1 - m) * Math.max(0, 1 - Math.abs(z) * CONFIG.trees.leafSpread);
}

/** Shrubs wear the tree foliage: leaf clump cards around a solid core (the cards shrink away right beside the camera), unit sized and white so instance color tints them. */
export function shrubLevels(scene: Scene, mat: StandardMaterial): Mesh[] {
  const S = CONFIG.ground.cover.shrubs;
  const shape: TreeShape = { w: 1, trunkH: 0, lobes: [[0, 0.4, 0, 0.5, 0.38]] };
  const volume = crownVolume(shape), white: Rgb = [1, 1, 1];
  const core = () => {
    const m = solidCrown(scene, shape, volume, CONFIG.trees.proxy.farSubdivisions, S.seed, white);
    m.scaling.setAll(S.coreScale); m.position.y = volume.center[1] * (1 - S.coreScale); m.bakeCurrentTransformIntoVertices();
    return m;
  };
  const near = [core(), billboardCrown(scene, S.seed, white, shape, volume, false, S.clumps)];
  const far = solidCrown(scene, shape, volume, CONFIG.trees.proxy.farSubdivisions, S.seed, [...S.solidTint], true);
  far.scaling.y = S.farTall; far.bakeCurrentTransformIntoVertices(); // as tall as the leaves of the near level stand
  return [merged(near, "street_shrub_0_", mat, near[1]), merged([far], "street_shrub_1_", mat, far)];
}

// Warren court, 0:33 to 0:40. The bolted cast ends wrap around both the
// curved back and the seat. One pair of LOD meshes serves all four benches.
function courtBenchLevels(scene: Scene, mat: StandardMaterial): Mesh[] {
  const iron: Rgb = [0.115,0.127,0.14];
  const parts: Mesh[] = [];
  const block = (x:number,y:number,z:number,w:number,h:number,d:number,color:Rgb,tilt=0) => {
    const b=MeshBuilder.CreateBox("rail",{width:w,height:h,depth:d},scene);
    b.rotation.x=tilt;
    b.position.set(x,y,z);
    b.bakeCurrentTransformIntoVertices();
    parts.push(paint(b,color));
  };
  const seat=CONFIG.furniture.streetBenchHeight;
  const metal=(x:number, from:[number,number], to:[number,number], width:number) => {
    const [y,z]=from, dy=to[0]-y, dz=to[1]-z;
    block(x,y+dy/2,z+dz/2,width,Math.hypot(dy,dz)+0.012,width,iron,Math.atan2(dz,dy));
  };
  for(let i=0;i<6;i++){
    const d=(i-2.5)*0.079;
    const t=0.43+0.07*hash(11*i);
    const wood: Rgb=[t,t*0.715,t*0.474];
    block(0,seat-0.019+d*d*0.5,d,1.86,0.037,0.071,wood,-d);
    block(0,seat+0.267+d*0.84,-0.235-d*0.18,1.86,0.059,0.037,wood,-0.21);
  }
  for(const x of [-0.88,0.88]){
    for(const dir of [-1,1]){
      metal(x,[-0.09,dir*0.29],[seat-0.04,dir*0.16],0.057);
      block(x,-0.022,dir*0.27,0.093,0.105,0.136,iron);
    }
    metal(x,[seat,-0.19],[seat+0.2,-0.17],0.04);
    metal(x,[seat+0.2,-0.17],[seat+0.245,0.09],0.048);
    metal(x,[seat+0.245,0.09],[seat+0.21,0.23],0.048);
    metal(x,[seat+0.21,0.23],[seat,0.145],0.04);
  }
  for(const x of [-0.87,-0.31,0.31,0.87]){
    metal(x,[seat-0.045,0.23],[seat-0.06,-0.201],0.047);
    metal(x,[seat-0.06,-0.201],[seat+0.464,-0.314],0.045);
  }
  block(0,seat-0.116,0,1.79,0.06,0.067,iron);
  const near=merged(parts,"benchL0_court",mat);
  parts.length=0;
  block(0,seat,0,1.86,0.06,0.46,WOOD);
  block(0,seat+0.25,-0.24,1.86,0.39,0.06,WOOD,-0.2);
  for(const x of [-0.86,0.86]) block(x,seat/2,0,0.074,seat+0.09,0.33,iron);
  return [near,merged(parts,"benchL1_court",mat)];
}


export interface TreeShape { w: number; trunkH: number; lobes: readonly (readonly [number, number, number, number, number])[] } // lobes: x, y, z, radius, half height, in unit-tree space
const KIND_OF = new Map(Object.entries(CONFIG.trees.kinds).flatMap(([name, k]) => k.genera.map((g) => [g, name] as const)));
/** Pure: which of CONFIG.trees.kinds a surveyed tree is. Undefined when nobody recorded its genus. */
export const treeKind = (t: { genus?: string }): string | undefined => KIND_OF.get(t.genus ?? "");

/** Pure: crown shape index, by kind when the genus is known, else by position weighted by each shape's w, so the choice does not depend on list order. */
export function treeShape(t: { x: number; z: number; genus?: string }, hyper = false): number {
  const kind = hyper ? undefined : treeKind(t);
  if (kind) return CONFIG.trees.kinds[kind]!.shape;
  const known = CONFIG.trees.genusShape[t.genus ?? ""];
  if (known !== undefined) return known;
  const S = CONFIG.trees.shapes, tot = S.reduce((a, x) => a + x.w, 0);
  let q = hash(t.x * 1.913 + t.z * 0.577 + 3) * tot;
  for (let i = 0; i < S.length; i++) if ((q -= S[i]!.w) < 0) return i;
  return 0;
}

export type Species = "broad" | "conifer";
export type Variant = "green" | "yellow" | "gold" | "orange" | "red";
/** Pure: autumn trees are picked by position, so the choice does not depend on list order. */
export function treeVariant(t: { x: number; z: number; genus?: string }): Variant {
  const always = CONFIG.trees.genusAutumn[t.genus ?? ""];
  if (always) return always;
  if (CONFIG.trees.evergreenGenera.includes(t.genus ?? "")) return "green";
  const q = hash(t.x * 0.731 + t.z * 1.377), A = CONFIG.trees.autumnFrac;
  return q >= A ? "green" : q < A / 4 ? "yellow" : q < A / 2 ? "gold" : q < (3 * A) / 4 ? "orange" : "red";
}
/** Pure: the crown color of a broadleaf tree, for its falling leaves. */
export function leafColor(t: { x: number; z: number; genus?: string }, hyper = false): Rgb {
  const v = treeVariant(t), kind = hyper ? undefined : CONFIG.trees.kinds[treeKind(t) ?? ""];
  if (kind) return [...(v === "green" ? kind.green : kind.autumn[Math.floor(hash(t.x * 1.31 + t.z * 0.47) * kind.autumn.length)] ?? kind.green)];
  if (v !== "green") return AUTUMN[v];
  const dark = CONFIG.trees.evergreenGenera.includes(t.genus ?? "") ? SPECIAL[1]! : [1, 1, 1];
  return [LEAF[0]![0] * dark[0]!, LEAF[0]![1] * dark[1]!, LEAF[0]![2] * dark[2]!];
}
/** Pure: tall narrow crowns are conifers (aspect = height over crown radius). */
export function treeSpecies(t: TreesJson["trees"][number]): Species {
  const T = CONFIG.trees;
  if (t.genus) return T.coniferGenera.includes(t.genus) ? "conifer" : "broad";
  return t.height >= T.coniferMinHeight && t.height / Math.max(t.crownRadius, 0.5) >= T.coniferAspect ? "conifer" : "broad";
}

/** Pure: scaled tree height capped so the crown's top (unit crown top plus leaf clump overhang) stays under maxHeight. */
export function cappedTreeHeight(rawHeight: number): number {
  const T = CONFIG.trees;
  const unitTop = Math.max(1, ...T.shapes.flatMap((s) => s.lobes.map((l) => l[1] + l[4] * T.crownTall + T.clumps.sizeRange[1])));
  return Math.min(Math.max(rawHeight, 1) * T.sizeMul, T.maxHeight / unitTop);
}

/** Pure: instance matrices and colors for a tree list of one species (ground via heightAt, default flat). */
export function treeInstances(trees: TreesJson["trees"], heightAt: HeightAt = () => 0, species: Species = "broad", variant: Variant = "green", kind?: TreeKind, green?: Readonly<Rgb>) {
  const m = new Float32Array(trees.length * 16), c = new Float32Array(trees.length * 4);
  const T = CONFIG.trees;
  trees.forEach((t, i) => {
    const h = cappedTreeHeight(t.height), r = Math.max(t.crownRadius, 0.5) * T.sizeMul;
    writeMatrix(m, i, t.x, heightAt(t.x, t.z), t.z, hash(i) * Math.PI * 2, r, h, r, (hash(i + 11) - 0.5) * 2 * T.wood.tilt); // each tree tips a little its own way
    const k = 0.85 + 0.3 * hash(i + 7); // brightness variant
    const leaves = species === "broad" ? treeLeafiness(t) : 1; // alpha: the shader keeps this share of the leaf clumps
    const worn = kind?.green ?? (green && treeVariant(t) !== "green" ? green : undefined);
    if (worn) { // the mesh wears a green, so the tint is what turns that into this tree's color
      const to = leafColor(t), warm = kind ? 0.94 + 0.12 * hash(i + 3) : 1;
      c.set([k * warm * to[0] / worn[0], k * to[1] / worn[1], k * to[2] / worn[2], leaves], i * 4);
      return;
    }
    if (species === "conifer") { c.set([k * (0.9 + 0.2 * hash(i + 3)), k, k * (0.9 + 0.2 * hash(i + 5)), 1], i * 4); return; }
    const [lr, lg, lb] = LEAF[i % LEAF.length]!, q = hash(i * 3 + 1);
    if (variant !== "green") { c.set([k, k, k, leaves], i * 4); return; } // autumn color is baked into the mesh
    let mult: [number, number, number] = [lr / LEAF[0]![0]!, lg / LEAF[0]![1]!, lb / LEAF[0]![2]!];
    if (T.evergreenGenera.includes(trees[i]!.genus ?? "")) mult = SPECIAL[1]!;
    else if (q < T.lightFrac) mult = SPECIAL[0]!;
    else if (q < T.lightFrac + T.darkFrac) mult = SPECIAL[1]!;
    c.set([mult[0] * k, mult[1] * k, mult[2] * k, leaves], i * 4);
  });
  return { matrices: m, colors: c };
}

type TreeRecord = TreesJson["trees"][number];
type Buildings = readonly { id: string; footprint: [number, number][] }[];
type TreeRoads = readonly (Road & { kind: string; area?: boolean })[];
const carRoads = (roads: TreeRoads) => roadTest(roads.filter((q) => q.kind === "road" && !q.area));
let cachedGrandPrixTrack: ((x: number, z: number, margin?: number) => boolean) | undefined;
const onGrandPrixTrack = (x: number, z: number, margin: number): boolean => {
  cachedGrandPrixTrack ??= roadTest([{
    points: [...circuitLap.samples, circuitLap.samples[0]!].map(({ x: px, z: pz }) => [px, pz] as const),
    width: 2 * CONFIG.grandPrix.halfM,
  }]);
  return cachedGrandPrixTrack(x, z, margin);
};

/** Pure: whether the game draws a surveyed or lidar tree at its spot. Conifers are omitted unless their genus is known, and always in Hyper. The tree build checks crown clearance against the fitted walls. */
export function treeTest(buildings: Buildings, roads: TreeRoads, hyper = false): (t: TreeRecord) => boolean {
  const footprints = buildings.map((b) => b.footprint), onWalk = greekWalkTest(roads), onRoad = carRoads(roads), planted = plantedTrees(), gap = CONFIG.trees.replantGap;
  const drawn = (t: TreeRecord): boolean => treeSpecies(t) === "broad" || (!hyper && !!treeKind(t) && !planted.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < gap));
  return (t) => inPlayZone(t.x, t.z) && drawn(t) && !onWalk(t.x, t.z, CONFIG.colliders.trunkMax) && !inTreeClearing(t.x, t.z) && !inParkClearing(t.x, t.z) && !inCornerClearing(t.x, t.z) && !onCommonsPaving(t.x, t.z) && !onRoad(t.x, t.z, CONFIG.colliders.trunkMax)
    && !onGrandPrixTrack(t.x, t.z, CONFIG.colliders.trunkMax)
    && distanceToPeabodyBridge(t.x, t.z) > CONFIG.peabodyBridge.vegetationClearance
    && !treeHitsBuilding(t.x, t.z, t.crownRadius, footprints, t.genus ? 0 : CONFIG.trees.buildingClearFrac);
}

/** Pure: the trees that get planted, sized to stay out of the walls. */
export function drawnTrees({ trees, planted }: Pick<TreesJson, "trees" | "planted">, buildings: Buildings, roads: TreeRoads, hyper = false): TreeRecord[] {
  const kept = trees.filter(treeTest(buildings, roads, hyper));
  if (planted) return kept.concat(planted);
  // Older world files only applied the medical center exclusions at load time.
  kept.push(...plantedTrees());
  return fitCrowns(kept, keepOutWalls([...buildings]), (t) => treeShape(t, hyper), (t) => cappedTreeHeight(t.height) / CONFIG.trees.sizeMul);
}

/** Pure: the street and park benches that get drawn, with their seats and colliders. Benches of a building's own fit are drawn with it. */
export function drawnBenches(benches: TreesJson["benches"], roads: TreeRoads): TreesJson["benches"] {
  const onWalk = greekWalkTest(roads), onRoad = carRoads(roads), R = CONFIG.colliders.benchR;
  return benches.filter((b) => inPlayZone(b.x, b.z) && !inParkClearing(b.x, b.z) && !inCornerClearing(b.x, b.z) && !onShopLot(b.x, b.z) && !onRoad(b.x, b.z, R)).concat(plantedBenches()).filter((b) => !onWalk(b.x, b.z, R) && !onCommonsPaving(b.x, b.z));
}

/** Pure: trees by the mesh that draws them: one per kind for surveyed trees and one per crown shape for the rest, whose green the instances tint. Hyper groups by shape and puts autumn color in each instance. A tree's place in its list picks its turn, tilt and tint. */
export function treeGroups<T extends TreeRecord>(trees: readonly T[], hyper = false): { list: T[]; variant: Variant; shape: number; tag: string; kind?: TreeKind; green?: Rgb }[] {
  const kindOf = (t: T): string | undefined => (hyper ? undefined : treeKind(t));
  const kinds = Object.entries(CONFIG.trees.kinds).map(([tag, kind]) => ({ list: trees.filter((t) => kindOf(t) === tag), variant: "green" as const, shape: kind.shape, tag, kind }));
  const broad = trees.filter((t) => !kindOf(t) && treeSpecies(t) === "broad");
  if (!hyper) return [...kinds, ...CONFIG.trees.shapes.map((_, shape) => (
    { list: broad.filter((t) => treeShape(t) === shape), variant: "green" as const, shape, tag: "g" + shape, green: plainGreen(treeSeed("g" + shape, shape)) }))].filter((g) => g.list.length > 0);
  // Hyper geometry depends only on shape; autumn color travels per instance, avoiding 5x duplicate buffers and draw calls.
  return CONFIG.trees.shapes.map((_, shape) => ({
    list: broad.filter((t) => treeShape(t, true) === shape),
    variant: "green" as const,
    shape,
    tag: "h" + shape,
  })).filter((g) => g.list.length > 0);
}

/** Pure: the bark of every tree of a drawnTrees list as its detailed mesh draws it, for things that climb. */
export function treeTrunks<T extends TreeRecord>(trees: readonly T[], heightAt?: HeightAt, models?: Awaited<ReturnType<typeof treeModels>>): Map<T, Trunk> {
  const out = new Map<T, Trunk>();
  for (const { list, variant, shape, tag } of treeGroups(trees, !!models)) {
    const { wood, raw } = treeForm(tag, shape), { path, d } = models ? modelTrunk(models, shape) : woodPaths(wood, DETAIL_WOOD_POINTS)[0]!;
    const rings = trunkRings(path, d, DETAIL_WOOD_SIDES[0]), { matrices } = treeInstances(list, heightAt, "broad", variant);
    const leafy = wood.lobes.some(([x, y, z, r, hh]) => Math.hypot(x - wood.top[0], z - wood.top[2]) < r && y - hh < raw.trunkH * 0.9);
    list.forEach((t, i) => out.set(t, makeTrunk(matrices.subarray(i * 16, i * 16 + 16), path, rings, leafy)));
  }
  return out;
}

/** Pure: how wide and high a crown shape reaches in unit-tree space, so a real tree fills the same place. */
export function shapeSize(shape: number): { wide: number; high: number } {
  const T = CONFIG.trees, { lobes } = T.shapes[shape]!;
  return { wide: Math.max(...lobes.map(([x, , z, r]) => Math.hypot(x, z) + r)) * T.crownWide, high: Math.max(...lobes.map(([, y, , , hh]) => y + hh * (2 * T.crownTall - 1))) };
}

/** The trunk of a Hyper tree up to its fork, in the same form as the drawn ones. */
function modelTrunk(models: Awaited<ReturnType<typeof treeModels>>, shape: number): { path: P3[]; d: number[]; order: number } {
  const { wide, high } = shapeSize(shape), rings = models[CONFIG.hyper.trees.forShape[shape]!].trunk, foot = rings[0]!;
  const all = [[foot[0], -CONFIG.trees.wood.sink, foot[2], foot[3]] as const, ...rings];
  return { path: all.map(([x, y, z]) => [x * wide, y * high, -z * wide]), d: all.map(([, , , r]) => r * 2 * wide), order: 0 };
}

/** Quality scales all three distances together so the levels stay in order on every tier. */
export function treeLodDistances(lodMul: number, hyper = false): [number, number, number] {
  const [detail, singleCrown, limit] = hyper ? CONFIG.hyper.trees.lodFar : CONFIG.props.treeLodFar;
  return [detail * lodMul, singleCrown * lodMul, limit * lodMul];
}

export async function loadTrees(scene: Scene, heightAt?: HeightAt, lodMul = 1, colliders?: Colliders, shadowsOn = true, simpleFoliage = false): Promise<(System & { seats: FurnitureSeat[]; sets: InstanceSet[] }) | null> {
  let data: TreesJson;
  try {
    data = await worldJson("trees.json");
  } catch (e) {
    console.warn("trees.json missing, run npm run build:trees", e); // missing data must never blank the screen
    return null;
  }
  let buildings: { id: string; footprint: [number, number][] }[] = [];
  try { buildings = await worldJson("buildings.json"); } catch { /* optional, trees then ignore buildings */ }
  let roads: (Road & { kind: string; area?: boolean })[] = [];
  try { roads = await worldJson("paths.json"); } catch { /* optional, trees then ignore roads */ }
  data = { trees: drawnTrees(data, buildings, roads, isHyper(scene)), benches: drawnBenches(data.benches, roads) };
  const CC = CONFIG.colliders;
  const benchGround = ({ x, z, lift }: TreesJson["benches"][number]): number =>
    heightAt && lift !== undefined ? terrainSurfaceAt(heightAt, x, z) + lift : heightAt?.(x, z) ?? 0;
  for (const t of data.trees) { // trunks block the player, crowns do not
    const y0 = heightAt?.(t.x, t.z) ?? 0;
    colliders?.add({ x: t.x, z: t.z, r: Math.min(CC.trunkMax, Math.max(CC.trunkMin, t.crownRadius * CONFIG.trees.sizeMul * CC.trunkFrac)), y0, h: Math.max(cappedTreeHeight(t.height), 2), tree: true });
  }
  for (const b of data.benches) colliders?.add({ x: b.x, z: b.z, r: CC.benchR, y0: benchGround(b), h: CC.benchH });
  const real = isHyper(scene) ? await Promise.all([leafMaps(scene), treeModels()]) : null, casterMat = real && leafShadowMaterial(scene, real[0]);
  const p = CONFIG.props, { mat, setTime } = real ? leafMaterial(scene, "foliage", real[0]) : createFoliageMaterial(scene, "foliage", true, simpleFoliage), benchMat = levelMaterial(scene);
  let clock = 0;
  const sets: InstanceSet[] = [];
  const litTrees: Parameters<typeof createAlumniFairyLights>[1][number][] = [];
  const lite = isLite(scene), treeFar = lite ? CONFIG.lite.treeFar : [...treeLodDistances(lodMul, !!real), p.treeBlobFar * lodMul];
  const opts = { nearRadius: p.nearRadius, cosHalf: p.cosHalf, refillSec: p.refillSec };
  for (const { list, variant, shape, tag, kind, green } of treeGroups(data.trees, !!real)) {
    const { matrices, colors } = treeInstances(list, heightAt, "broad", variant, kind, green);
    if (real && casterMat) {
      const { wide, high } = shapeSize(shape), model = real[1][CONFIG.hyper.trees.forShape[shape]!], shapes = model.wood.map((_, k) => treeGeometry(model, k, wide, high, CONFIG.hyper.trees.bark));
      const trunk = [modelTrunk(real[1], shape)], F = CONFIG.alumniFairyLights.realBunch;
      const bunches = model.leaves[2]!.map(({ at: [x, y, z] }) => [x * wide, y * high, -z * wide, F, F] as const); // about one bulb each, the same number as on a drawn crown
      list.forEach(({ x, z }, index) => { if (pointInPolygon(x, z, CONFIG.alumniFairyLights.perimeter)) litTrees.push({ matrices, index, boughs: trunk, lobes: bunches }); });
      sets.push(new InstanceSet(scene, shapes.map((g, k) => treeMesh(scene, `treeL${k}_${tag}_${uid++}`, mat, g)), matrices, leafColors(list, (t) => treeVariant(t), treeLeafiness),
        { ...opts, farDist: treeFar.slice(0, shapes.length), breakup: { level: 2, span: CONFIG.meteor.treeBreakSpan, material: benchMat } },
        shadowsOn ? shapes.slice(0, 2).map((g, k) => treeCaster(scene, `treeShadow_treeL${k}_${tag}_${uid++}`, casterMat, g)) : []));
      continue;
    }
    const { levels, wood } = buildTreeLevels(scene, mat, variant, tag, shape, !lite, kind);
    const boughs = woodPaths(wood, DETAIL_WOOD_POINTS.slice(0, 3));
    list.forEach(({ x, z }, index) => {
      if (pointInPolygon(x, z, CONFIG.alumniFairyLights.perimeter)) litTrees.push({ matrices, index, boughs, lobes: wood.lobes });
    });
    const shadowLevels = shadowsOn ? levels.slice(0, 1).map((level) => {
      const name = `treeShadow_${level.name}`, proxy = levels[2]!.clone(name);
      proxy.makeGeometryUnique(); // Thin-instance buffers belong to the geometry and each LOD has its own instances.
      proxy.material = benchMat;
      proxy.layerMask = 0; // Only the explicit shadow render list can see this mesh.
      return proxy;
    }) : [];
    sets.push(new InstanceSet(scene, levels, matrices, colors,
      { ...opts, farDist: treeFar.slice(0, levels.length), billboardLast: true, breakup: { level: lite ? 1 : 2, span: CONFIG.meteor.treeBreakSpan, material: benchMat } }, shadowLevels));
  }
  for (const court of [false,true]) {
    const benches = data.benches.filter(b => !!b.court === court);
    if (!benches.length) continue;
    const m = new Float32Array(benches.length * 16), c = new Float32Array(benches.length * 4).fill(1);
    benches.forEach((b, i) => writeMatrix(m, i, b.x, benchGround(b), b.z, b.yaw, 1, 1, 1));
    sets.push(new InstanceSet(scene, court ? courtBenchLevels(scene, benchMat) : propLevels(scene, "bench", benchMat), m, c, { farDist: p.benchLodFar.map((d) => d * lodMul), nearRadius: p.nearRadius, cosHalf: p.cosHalf, refillSec: p.refillSec }));
  }
  const seats = data.benches.flatMap((b) => benchSeats({ ...b, y: benchGround(b) }, CONFIG.furniture.streetBenchHeight));
  const lights = createAlumniFairyLights(scene, litTrees);
  return {
    seats, sets,
    update: (dt) => { clock += dt; setTime(clock); sets.forEach((s) => s.update(dt)); lights?.update(); },
    dispose: () => { sets.forEach((s) => s.dispose()); lights?.dispose(); },
  };
}
