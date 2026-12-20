import type { SpecJson } from "./buildings";
import { inGreekRow } from "../props/greekRow";
import type { Terrain } from "./terrain";
import { pavementMesh } from "./pavementMesh";
import { indexSurfaces, surfaceClearance, surfaceLayout } from "./surfaceLayout";
import { buildSegIndex, clearance } from "../props/streetProps";
import { offRoad, roadTest } from "../props/roadSurface";
import { drapeOnTerrain } from "./drape";
import { isPeabodyBridgeWay } from "./peabodyBridgeLayout";
import { brickWalkTexture, speckleTexture } from "./groundTextures";
import { isRemovedGroundArea, type GroundArea } from "./groundCover";
import { lawnDirtNoise, lawnTint } from "./terrainMath";
import { Color3, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CARMICHAEL_PROMENADE_END, CARMICHAEL_PROMENADE_SIDEWALK } from "../../shared/carmichaelFit";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { CHUNK_SIZE } from "../../shared/world";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { ChunkLayer } from "./chunkManager";
import { chunkKey } from "./chunkStreamer";
import { appendMesh, bufferPolyline, clipPolylineToChunks, densify, ribbonMesh, type MeshData, type Pt } from "./pathsGeometry";
import { findCrossings, roadMarkings, styledStrip, zebraMesh, type Strip } from "./pathsStyle";

export interface PathJson { id: string; kind: string; width: number; points: Pt[]; holes?: Pt[][]; area?: true; brick?: true; pavers?: true }
type HeightAt = (x: number, z: number) => number;

const C = CONFIG.paths;
const S = CONFIG.pathStyle;

interface Item { kind: string; width: number; points: Pt[] }

export function fittedTerracePaths(path: PathJson): PathJson[] {
  if (path.points.length < 2) return [path];
  const at = (u: number, w: number): Pt => gridPoint(59, u, w);
  if (path.id === "way/766471510" && path.kind === "sidewalk" && path.points.length === 4) {
    // On Alumni Lawn this footway connects through the raised terrace's two side stairs.
    const [north, bend, , south] = path.points;
    return [
      { ...path, id: path.id + "#north", points: [north!, bend!, at(-68.9, -18.2), at(-66.85, -13.45)] },
      { ...path, id: path.id + "#south", points: [at(-69.1, 10), at(-70, 15), south!] },
    ];
  }
  if (path.id === "way/766471505" && path.kind === "sidewalk" && path.points.length === 3) {
    return [{ ...path, points: [at(-72.8, -1.4), ...path.points.slice(1)] }];
  }
  // Rand’s fitted service court supplies the surface for its short loading spur.
  if (path.id === "way/1120485797" && path.kind === "road") return [];
  const kissam = (u: number, w: number): Pt => gridPoint(KISSAM_GRID, u, w);
  switch (path.id) {
    // Pi Beta Phi's raised terrace replaces the bend and front spur. End the east walk at its steps.
    case "way/1053160448":
      return path.kind === "sidewalk" && path.points.length === 11
        ? [{ ...path, points: [...path.points.slice(0, 3), gridPoint(59.3, -372.69, -18.95), gridPoint(59.3, -372.76, -16.49), gridPoint(59.3, -373.42, -16.49)] }] : [path];
    // ZBT-001 and IMG_6112 show a continuous stone wall. The west stairs connect to the crosswalk.
    case "way/1053160451":
      return path.kind === "sidewalk" && path.points.length === 3 ? [] : [path];
    // The elevated MRB gallery supplies the remaining paved surface through the building.
    case "way/203006128":
      return path.kind === "sidewalk" && path.points.length === 9
        ? [{ ...path, points: path.points.slice(0, 6) }] : [path];
    // The center spur is paved by Cole's brick forecourt. Its two diagonal walks meet the side edges.
    case "way/1053160433":
      return path.kind === "sidewalk" ? [] : [path];
    case "way/1053160431":
    case "way/1053160432": {
      if (path.kind !== "sidewalk" || path.points.length !== 2) return [path];
      const edge = path.id === "way/1053160431" ? gridPoint(58.4, -205.95, 92.75) : gridPoint(58.4, -206.8, 87.95);
      return [{ ...path, points: [path.points[0]!, edge] }];
    }
    // End the mapped Kissam walk strokes at the fitted paving so they do not cut across the stairs or beds.
    case "way/351759892":
      return [
        { ...path, id: path.id + "#campus", points: path.points.slice(0, 2) },
        { ...path, id: path.id + "#moore", points: path.points.slice(6) },
      ];
    case "way/351759893":
      return [{ ...path, points: path.points.slice(3) }];
    case "way/1050096511":
      return [{ ...path, points: [...path.points.slice(0, 11), kissam(146.1, -49.58)] }];
    case "way/1050096512":
      return [];
    case "way/1050096514":
      return [{ ...path, points: [...path.points.slice(0, 7), kissam(108.26, -44.64)] }];
    // Garland Hall's fitted rain garden walk (shared/fitGarlandGarden.ts) and north apron replace the mapped stroke along the
    // east face and its diagonal across the north-east bed.
    case "way/259997583":
      return path.points.length === 7
        ? [{ ...path, id: path.id + "#north", points: path.points.slice(0, 3) }, { ...path, id: path.id + "#south", points: path.points.slice(4) }]
        : [path];
    // The fitted curved walk past Garland's north-east corner replaces these two short strokes through the rock garden.
    case "way/259997619":
    case "way/285022968":
      return [];
    // End the other fitted approaches at their aprons.
    case "way/1120485749":
      // Carmichael's fitted site supplies the paved greenway up to West End.
      if (path.points.length !== 4) return [path];
      // The two grids meet at an angle. Carry the lower brick surface
      // under the stone threshold far enough to cover both corners.
      return [{ ...path, points: [path.points[0]!, CARMICHAEL_PROMENADE_END] }];
    case "way/1456064658":
      // The continuous entrance paving spans the center of the sidewalk junction.
      return path.kind === "sidewalk" && path.points.length === 3
        ? [{ ...path, points: [path.points[0]!, CARMICHAEL_PROMENADE_SIDEWALK] }] : [path];
    case "way/711248725":
      return path.points.length === 8 ? [{ ...path, points: [...path.points.slice(0, 6), at(-30.64, -11.28)] }] : [path];
    case "way/722827989":
      return [{ ...path, points: [path.points[0]!, at(-31.08, 14.64)] }];
    case "way/722827990":
      return path.points.length === 6 ? [{ ...path, points: [...path.points.slice(0, 5), at(-36.04, -18.11)] }] : [path];
    case "way/722827991":
      return [{ ...path, points: [at(-43.60, 23.68), path.points.at(-1)!] }];
    // Brick paths wrap the Mayfield lawn and connect the lodge approaches.
    case "way/544413663":
    case "way/544413668":
      return path.kind === "sidewalk" ? [{ ...path, brick: true, width: CONFIG.ground.brickWalk.courtWidth }] : [path];
    case "way/544413664":
    case "way/544413669":
    case "way/544413670":
    case "way/544413671":
    case "way/544413672":
    case "way/544413673":
    case "way/544413674":
      return path.kind === "sidewalk" ? [{ ...path, brick: true }] : [path];
    case "way/544413695":
      // Morgan's fitted ramp supplies the last section of this sidewalk.
      return path.kind === "sidewalk" && path.points.length === 5
        ? [{ ...path, points: [...path.points.slice(0, 3), gridPoint(7.34, -851.45, -223.28)] }] : [path];
    // The Recreation Center's fitted fields (shared/fitRecFields.ts) replace these pitches' plaza fill: track infield, practice
    // fields, soccer field, the two fields south of the street, and the old Purdy Field (now the east lawn and plant yard).
    case "way/647890100":
    case "way/544597211":
    case "way/544658955":
    case "way/544658954":
    case "way/544658952":
    case "way/544658953":
    case "way/544597214":
      return [];
    // FirstBank Stadium's fitted turf deck replaces the overlapping Dudley Field plaza and lawn layers.
    case "way/185562957":
    case "way/1119505699":
      return [];
    default:
      return [path];
  }
}

// Clips every way into per-chunk items once at load (about 1500 ways, cheap).
function indexByChunk(data: PathJson[]): Map<string, Item[]> {
  const map = new Map<string, Item[]>();
  const put = (cx: number, cz: number, it: Item) => { const k = chunkKey(cx, cz); (map.get(k) ?? map.set(k, []).get(k)!).push(it); };
  for (const p of data) {
    if (!p.area && p.kind !== "lawn" && p.kind !== "plaza") for (const s of clipPolylineToChunks(p.points, CHUNK_SIZE)) put(s.cx, s.cz, { kind: p.kind, width: p.width, points: s.points });
  }
  return map;
}

// One mesh per chunk with per-vertex colors, plus a brick mesh where present. Curbs run along road edges.
// shortcut: flat y offsets, curbs are raised flat strips with no vertical face; heightAt drapes on terrain.
function buildChunkMeshes(scene: Scene, items: Item[], ground: GroundArea[], cx: number, cz: number, pathMat: StandardMaterial, brickMat: StandardMaterial, paverMat: StandardMaterial, onRoad: ReturnType<typeof roadTest>, terrain?: Terrain): Mesh[] {
  // Tiers (ground cover, road, footway, steps/curbs, markings) are merged into one draw call per chunk with tiny vertical lifts so they stack cleanly.
  const d: MeshData[] = TIERS.map(() => ({ positions: [], indices: [] }));
  const pavers: MeshData = { positions: [], indices: [] };
  const brick: MeshData = { positions: [], indices: [] };
  const colorsT: number[][] = TIERS.map(() => []);
  let tier = 0;
  const add = (kind: string, m: MeshData) => {
    const [r, g, b] = C.colors[kind] ?? [1, 0, 1];
    for (let i = 0; i < m.positions.length / 3; i++) colorsT[tier]!.push(r, g, b, 1);
    appendMesh(d[tier]!, m);
  };
  const addColors = (m: MeshData, c: number[]) => { appendMesh(d[tier]!, m); for (const v of c) colorsT[tier]!.push(v); };
  const flat = (m: MeshData, [r, g, b]: readonly [number, number, number]) => { for (let i = 0; i < m.positions.length / 3; i++) colorsT[tier]!.push(r, g, b, 1); appendMesh(d[tier]!, m); };
  const heightAt = terrain?.heightAt;
  const strip = (p: Item, y: number, s: Strip): boolean => {
    const st = styledStrip(p.points, p.width, C.maxMitre, s, C.colors[p.kind] ?? [1, 0, 1], y, heightAt);
    if (st) addColors(st.mesh, st.colors);
    return !!st;
  };
  const cover = CONFIG.ground.cover;
  const lawn = (x: number, z: number): [number, number, number] => {
    const tint = lawnTint(x, z, 1, lawnDirtNoise(x, z));
    return [0, 1, 2].map((i) => CONFIG.terrain.color[i]! * tint[i]!) as [number, number, number];
  };
  const { result, boundaries } = surfaceLayout(ground, cx, cz);
  const edge = C.grassEdge;
  const borders = Array.from(boundaries, ([kind, rings]) => ({
    color: kind === "pavers" ? C.colors.edging! : cover.colors[kind] ?? C.colors[kind] ?? C.colors.sidewalk!,
    index: buildSegIndex(rings.map(points => ({ points, half: 0 })), edge.width),
  }));
  for (const a of result) {
    const m = pavementMesh(a.rings, C.heights.road, terrain?.meshHeightAt ?? (() => 0));
    if (a.kind === "pavers") appendMesh(pavers, m);
    else if (a.kind === "brick") appendMesh(brick, m);
    else if (a.kind === "edge") {
      const colors: number[] = [];
      for (let i = 0; i < m.positions.length; i += 3) {
        const x = m.positions[i]!, z = m.positions[i+2]!;
        const wave = Math.sin(x * edge.frequency) * Math.cos(z * edge.frequency);
        let distance: number = edge.width, color = C.colors.sidewalk!;
        for (const border of borders) {
          const d = clearance(border.index, x, z);
          if (d < distance) { distance = d; color = border.color; }
        }
        const fraction = distance / edge.width;
        const t = fraction + edge.wave * wave * fraction * (1 - fraction);
        m.positions[i+1]! -= C.heights.road * (distance / edge.width);
        const grass = lawn(x, z);
        for (let j = 0; j < 3; j++) colors.push(color[j]! * (1 - t) + grass[j]! * t);
        colors.push(1);
      }
      addColors(m, colors);
    } else flat(m, cover.colors[a.kind] ?? C.colors[a.kind]!);
  }
  const roads = items.filter(p => p.kind === "road");
  const foot = items.filter(p => p.kind === "sidewalk").map(p => p.points);
  const cross = findCrossings(foot, roads, S.cross);
  const atCrossing = (x: number, z: number) => cross.some(c =>
    Math.abs((x-c.x)*c.dx + (z-c.z)*c.dz) <= S.zebra.depth / 2 &&
    Math.hypot(x-c.x,z-c.z) <= c.width / 2 + S.zebra.depth / 2);
  for (const p of items) {
    tier = TIER_OF[p.kind] ?? 0;
    const y = C.heights[p.kind as keyof typeof C.heights] ?? 0;
    if (p.kind === "sidewalk") continue;
    const r = bufferPolyline(p.points, p.width, C.maxMitre);
    if (!r) continue;
    if (p.kind === "steps") {
      const T = S.steps;
      const done = strip(p, y, { step: 0, tint: 0, joint: T.joint, jointHalf: T.jointHalf, jointMul: T.jointMul, cols: [{ t: -1, mul: 1 }, { t: 1, mul: 1 }] });
      if (!done) add(p.kind, ribbonMesh(r, y, heightAt));
      continue;
    }
    for (const edge of [r.left, r.right]) {
      for (const run of offRoad(edge, (x, z) => onRoad(x, z, -0.3) || atCrossing(x, z))) { // no curb across a junction or crosswalk
        const c = bufferPolyline(run, C.curbWidth, C.maxMitre);
        if (c) { tier = TIER_OF.curb!; add("curb", ribbonMesh(c, C.heights.curb, heightAt)); tier = TIER_OF.road!; }
      }
    }
  }
  // Markings and crosswalks (flat quads above the road layer, same mesh).
  tier = TIER_OF.marks!;
  for (const c of cross) flat(zebraMesh(c, S.zebra, S.crosswalkY, heightAt), S.white);
  for (const road of roads) {
    const m = roadMarkings(road, roads, cross, S.marks);
    for (const [pieces, col] of [[m.white, S.white], [m.yellow, S.yellow]] as const)
      for (const seg of pieces) { const b = bufferPolyline(seg, S.lineWidth, C.maxMitre); if (b) flat(ribbonMesh(b, S.markY, heightAt), col); }
  }
  const merged: MeshData = { positions: [], indices: [] };
  const mergedColors: number[] = [];
  for (const t of TIERS) {
    const part = d[t]!;
    if (!part.indices.length) continue;
    const lift = t * C.tierLift;
    if (lift) for (let i = 1; i < part.positions.length; i += 3) part.positions[i]! += lift;
    // Area meshes already match the terrain grid. Draping is still needed for raised details.
    const painted = t > 0 && heightAt
      ? drapeOnTerrain(part.positions, part.indices, colorsT[t]!, heightAt, C.drapeMargin)
      : { ...part, colors: colorsT[t]! };
    appendMesh(merged, painted);
    for (const c of painted.colors) mergedColors.push(c);
  }
  const name = `paths_${cx}_${cz}`;
  const meshes: Mesh[] = [];
  if (merged.indices.length) meshes.push(pathMesh(scene, `${name}_t`, merged, pathMat, mergedColors));
  if (pavers.indices.length) meshes.push(pathMesh(scene, `${name}_pavers`, pavers, paverMat));
  if (brick.indices.length) meshes.push(pathMesh(scene, `${name}_brick`, brick, brickMat));
  return meshes;
}

const TIERS = [0, 1, 2, 3, 4] as const;
// Draw layer of each kind, higher wins: ground cover and plazas, roads, footways, steps and curbs, markings.
const TIER_OF: Record<string, number> = { lawn: 0, plaza: 0, road: 1, sidewalk: 2, steps: 3, curb: 3, marks: 4 };

function pathMesh(scene: Scene, name: string, d: MeshData, mat: StandardMaterial, colors?: number[]): Mesh {
  const mesh = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = d.positions;
  vd.indices = d.indices;
  if (colors) vd.colors = colors;
  vd.uvs = [];
  const tile = colors ? CONFIG.ground.speckleTile : CONFIG.ground.brickWalk.tile;
  for (let i = 0; i < d.positions.length; i += 3) {
    const x = d.positions[i]! / tile, z = d.positions[i + 2]! / tile;
    if (colors) vd.uvs.push(x, z);
    else if (mat.name === "promenadePaths") vd.uvs.push(...toGrid(CONFIG.ground.promenade.grid, x, z));
    else vd.uvs.push((x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2);
  }
  vd.normals = [];
  VertexData.ComputeNormals(d.positions, d.indices, vd.normals);
  vd.applyToMesh(mesh);
  mesh.material = mat;
  mesh.layerMask |= CONFIG.render.windowSpillGroundMask;
  mesh.checkCollisions = false;
  mesh.freezeWorldMatrix();
  mesh.isPickable = false;
  return mesh;
}

export function rowApproaches(specs: Iterable<SpecJson>): PathJson[] {
  const walks: PathJson[] = [];
  for (const { id, recipe, massing } of specs) {
    if (!recipe?.startsWith("greek-") || !massing?.walks) continue;
    for (const walk of massing.walks) {
      walks.push({ id: id + "#walk" + walks.length, kind: "concrete", width: walk.width,
        points: walk.points.map(([u,w]) => gridPoint(massing.grid, u, w)) });
    }
  }
  return walks;
}

export async function loadPathChunks(scene: Scene, terrain?: Terrain, sharedSpecs?: Promise<Map<string, SpecJson>>):
  Promise<(ChunkLayer & { grassClearance: HeightAt }) | null> {
  let fitted: PathJson[];
  let byChunk: Map<string, Item[]>;
  let onRoad: ReturnType<typeof roadTest>;
  try {
    const res = await fetch("/world/paths.json");
    if (!res.ok) throw new Error(String(res.status));
    const paths = (await res.json()) as PathJson[];
    // The bridge supplies its own elevated deck and does not create a street-level crosswalk.
    const visible = terrain ? paths.filter(path => !isPeabodyBridgeWay(path.id)) : paths;
    fitted = visible.flatMap(fittedTerracePaths);
    const lines = fitted.map((p) => terrain && !p.area ? { ...p, points: densify(p.points, C.maxSegment) } : p);
    onRoad = roadTest(fitted.filter((q) => q.kind === "road" && !q.area), S.cross.minRoad);
    byChunk = indexByChunk(lines);
  } catch (e) {
    console.warn("paths.json missing, run npx tsx tools/build/paths.ts", e); // missing data must never blank the screen
    return null;
  }
  const beds: GroundArea[] = [];
  try {
    const res = await fetch("/world/ground.json");
    if (!res.ok) throw new Error(String(res.status));
    for (const a of (await res.json()) as GroundArea[]) {
      if (!a.rings[0] || isRemovedGroundArea(a.rings[0], CONFIG.ground.cover.removed)) continue;
      beds.push(a);
    }
  } catch (e) {
    console.warn("ground.json missing, run npm run build:ground", e);
  }
  const grassReach = CONFIG.grass.pavingSearchRadius;
  // Keep routing and crosswalk detection on the original centerlines.
  const surfaces = fitted.map(p => p.kind === "sidewalk" && !p.pavers && !p.brick &&
    (p.id === "way/764482822" || p.points.some(([x,z]) => inGreekRow(x,z)))
    ? { ...p, kind: "concrete" } : p);
  if (sharedSpecs) surfaces.push(...rowApproaches((await sharedSpecs).values()));
  const ground = indexSurfaces(surfaces, beds, grassReach);
  // Distant terrain in these chunks must use the same triangles as the pavement.
  for (const key of ground.keys()) terrain?.keepFullDetail(key);
  const grassClearance = surfaceClearance(ground, grassReach);
  const pathMaterial = (name: string, texture: StandardMaterial["diffuseTexture"]): StandardMaterial => {
    const material = new StandardMaterial(name, scene);
    material.maxSimultaneousLights = 2 + CONFIG.night.windows.count;
    material.diffuseTexture = texture;
    material.diffuseColor = Color3.White();
    material.specularColor = Color3.Black();
    // Polygon offset keeps thin pavement layers visible over the terrain at distance.
    material.zOffset = -1;
    material.zOffsetUnits = -C.zOffsetUnits;
    material.backFaceCulling = false;
    return material;
  };
  const pathMat = pathMaterial("paths", speckleTexture(scene));
  const paverMat = pathMaterial("promenadePaths", brickWalkTexture(scene, true));
  const brickMat = pathMaterial("brickPaths", brickWalkTexture(scene));
  const meshes = new Map<string, Mesh[]>();
  return {
    name: "paths",
    grassClearance,
    load: (cx, cz) => {
      const k = chunkKey(cx, cz), items = byChunk.get(k) ?? [], areas = ground.get(k) ?? [];
      if ((!items.length && !areas.length) || meshes.has(k)) return;
      meshes.set(k, buildChunkMeshes(scene, items, areas, cx, cz, pathMat, brickMat, paverMat, onRoad, terrain));
    },
    unload: (cx, cz) => {
      const k = chunkKey(cx, cz);
      meshes.get(k)?.forEach((m) => m.dispose());
      meshes.delete(k);
    },
  };
}
