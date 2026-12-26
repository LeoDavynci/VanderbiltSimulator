// Everything past what is streamed in: the city round campus (plain blocks, downtown's towers, roads, trees, hills) and a stand-in
// for campus chunks that are not loaded (ground and blocks). The stand-in for a chunk is dropped from the draw while it is loaded.
import { Color3, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import earcut from "earcut";
import { downtown } from "../../shared/broadway/frame";
import { fromRoad, ROAD_MARGIN } from "../../shared/broadwayRoad";
import { chunkOf } from "../../shared/coords";
import { CHUNK_SIZE } from "../../shared/world";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { MapContextJson } from "../ui/mapContextTypes";
import type { ChunkLayer } from "./chunkManager";
import { lawnDirtNoise, lawnTint } from "./terrainMath";

export interface SkylineJson { towers: { p: number[]; h: number }[] } // p: flat [x, z, ...] in meters, h: meters
export interface SkylineInput {
  context: MapContextJson;
  skyline: SkylineJson;
  buildings: { footprint: number[][]; height: number }[]; // the game's own, for stand-ins
  chunks: { cx: number; cz: number }[]; // the baked terrain
  heightAt: (x: number, z: number) => number;
  campus: { minX: number; maxX: number; minZ: number; maxZ: number }; // where the game already has buildings
}

const K = CONFIG.skyline;
type V3 = [number, number, number];
type Rgb = readonly number[];
/** Geometry whose indices can be picked by chunk: key "" is always drawn, "cx,cz" only while that chunk is not loaded. */
export interface Part { positions: number[]; normals: number[]; colors: number[]; uvs: number[]; indices: Map<string, number[]> }

/** A repeatable 0..1 value for a pair of integers. */
const hash = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export function skylineGeometry({ context, skyline, buildings, chunks, heightAt, campus }: SkylineInput) {
  const part = (): Part => ({ positions: [], normals: [], colors: [], uvs: [], indices: new Map([["", []]]) });
  const grass = part(), solid = part();
  const baked = new Set(chunks.map((c) => `${c.cx},${c.cz}`));
  const chunkKeyAt = (x: number, z: number): string => { const c = chunkOf({ x, z }); return `${c.cx},${c.cz}`; };
  const isBaked = (x: number, z: number): boolean => baked.has(chunkKeyAt(x, z));
  /** One flat shaded triangle. out: which way its lit side faces, roughly. rim: the edge of the ground, lit like the grass beside it. */
  const tri = (to: Part, key: string, a: V3, b: V3, c: V3, rgb: Rgb | ((p: V3) => Rgb), out: V3 = [0, 1, 0], rim = false): void => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as V3;
    let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (rim) n = [0, 1, 0];
    const len = rim ? 1 : Math.hypot(...n) * (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    let list = to.indices.get(key);
    if (!list) to.indices.set(key, (list = []));
    for (const p of [a, b, c]) {
      list.push(to.positions.length / 3);
      to.positions.push(...p); to.normals.push(...n); to.uvs.push(p[0] / CONFIG.ground.grassTile, p[2] / CONFIG.ground.grassTile);
      to.colors.push(...(typeof rgb === "function" ? rgb(p) : rgb), 1);
    }
  };

  // The baked ground, as one box for each unbroken west to east run of chunks: campus, the road, Lower Broadway.
  const areas: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  for (const { cx, cz } of chunks) {
    if (baked.has(`${cx - 1},${cz}`)) continue;
    let end = cx;
    while (baked.has(`${end},${cz}`)) end++;
    areas.push({ minX: cx * CHUNK_SIZE, maxX: end * CHUNK_SIZE, minZ: cz * CHUNK_SIZE, maxZ: (cz + 1) * CHUNK_SIZE });
  }
  type Area = (typeof areas)[number];
  const away = (r: Area, x: number, z: number): number => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
  const nearest = (x: number, z: number): Area => areas.reduce((best, r) => (away(r, x, z) < away(best, x, z) ? r : best));
  /** Ground height: the campus edge carried outward, levelling off to zero over K.levelM. */
  const ground = (x: number, z: number): number => {
    const r = nearest(x, z), cx = Math.min(r.maxX, Math.max(r.minX, x)), cz = Math.min(r.maxZ, Math.max(r.minZ, z));
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) if (isBaked(cx + dx, cz + dz)) return heightAt(cx + dx, cz + dz) * Math.max(0, 1 - away(r, x, z) / K.levelM);
    return 0;
  };
  const lawn = (p: V3): Rgb => lawnTint(p[0], p[2], 1, lawnDirtNoise(p[0], p[2])); // the same tint the terrain's grass gets

  // Ground: fine on and beside campus, one square per chunk far out. A skirt hides any height difference with real terrain.
  const reach = Math.ceil(K.reachM / CHUNK_SIZE);
  for (let cx = -reach; cx < reach; cx++) for (let cz = -reach; cz < reach; cz++) {
    const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE, own = baked.has(`${cx},${cz}`), key = own ? `${cx},${cz}` : "";
    const mx = x0 + CHUNK_SIZE / 2, mz = z0 + CHUNK_SIZE / 2, n = own || away(nearest(mx, mz), mx, mz) < K.levelM + CHUNK_SIZE ? K.cells : 1, s = CHUNK_SIZE / n;
    const at = (i: number, j: number): V3 => [x0 + i * s, ground(x0 + i * s, z0 + j * s), z0 + j * s];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      tri(grass, key, at(i, j), at(i + 1, j), at(i + 1, j + 1), lawn); tri(grass, key, at(i, j), at(i + 1, j + 1), at(i, j + 1), lawn);
    }
    for (const [dx, dz, ax, az, bx, bz] of [[-1, 0, 0, 0, 0, n], [1, 0, n, 0, n, n], [0, -1, 0, 0, n, 0], [0, 1, 0, n, n, n]] as const) {
      if (!own && !baked.has(`${cx + dx},${cz + dz}`)) continue;
      for (let i = 0; i < n; i++) {
        const t = i / n, u = (i + 1) / n, a = at(ax + (bx - ax) * t, az + (bz - az) * t), b = at(ax + (bx - ax) * u, az + (bz - az) * u);
        const low = (p: V3): V3 => [p[0], p[1] - K.skirtM, p[2]];
        for (const [p, q] of [[a, b], [b, a]] as const) { tri(grass, key, p, q, low(q), lawn, undefined, true); tri(grass, key, p, low(q), low(p), lawn, undefined, true); } // seen from both sides, or the sky shows where the real ground lies lower
      }
    }
  }

  const points = (flat: number[]): [number, number][] => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i]!, flat[2 * i + 1]!]);
  // Where the game has its own buildings and roads: downtown, along the road, and the box round campus.
  // That box has corners with no baked chunk, where nothing else draws them.
  const onCampus = (x: number, z: number): boolean => {
    if (!isBaked(x, z)) return false;
    const c = chunkOf({ x, z });
    return downtown(x) || (x > campus.minX && x < campus.maxX && z > campus.minZ && z < campus.maxZ)
      || fromRoad((c.cx + 0.5) * CHUNK_SIZE, (c.cz + 0.5) * CHUNK_SIZE) < ROAD_MARGIN * Math.SQRT2 + CHUNK_SIZE * Math.SQRT1_2; // every chunk the road bake covers: it takes a square of ROAD_MARGIN round the line
  };
  /** A thing on campus stands in for the real one and goes when its chunk loads. Anything else is always drawn. */
  const group = (x: number, z: number): string => (onCampus(x, z) ? chunkKeyAt(x, z) : "");
  const near = (x: number, z: number): boolean => Math.abs(x) < K.reachM && Math.abs(z) < K.reachM;
  for (const w of context.water) {
    const ring = points(w);
    if (w[0] !== w[w.length - 2] || w[1] !== w[w.length - 1] || ring.some(([x, z]) => isBaked(x, z) || !near(x, z))) continue;
    const cut = earcut(w);
    for (let i = 0; i < cut.length; i += 3) tri(solid, "", ...([0, 1, 2].map((k) => { const [x, z] = ring[cut[i + k]!]!; return [x, ground(x, z) + 0.3, z] as V3; }) as [V3, V3, V3]), K.water);
  }
  for (const road of context.roads) {
    const half = K.roadM[road.k]! / 2, line = points(road.p).flatMap(([x, z], i, all): [number, number][] => { // short pieces where it meets the baked ground, or one long flat piece lies across the real road
      const next = all[i + 1], n = next && (isBaked(x, z) || isBaked(...next)) ? Math.ceil(Math.hypot(next[0] - x, next[1] - z) / K.roadPieceM) : 1;
      return Array.from({ length: Math.max(1, n) }, (_, k) => (k ? [x + ((next![0] - x) * k) / n, z + ((next![1] - z) * k) / n] : [x, z]));
    });
    const fine = line.flatMap(([x, z], i): [number, number][] => { // finer still across the edge, since a piece half on campus goes with it
      const next = line[i + 1], n = next && isBaked(x, z) !== isBaked(...next) ? Math.ceil(Math.hypot(next[0] - x, next[1] - z) / K.roadEdgeM) : 1;
      return Array.from({ length: Math.max(1, n) }, (_, k) => [x + (((next?.[0] ?? x) - x) * k) / n, z + (((next?.[1] ?? z) - z) * k) / n]);
    });
    for (let i = 1; i < fine.length; i++) {
      const [ax, az] = fine[i - 1]!, [bx, bz] = fine[i]!;
      if (!near(ax, az)) continue;
      const len = Math.hypot(bx - ax, bz - az) || 1, ox = (-(bz - az) / len) * half, oz = ((bx - ax) / len) * half;
      const c = (x: number, z: number): V3 => [x, ground(x, z) + 0.4, z], key = group((ax + bx) / 2, (az + bz) / 2);
      tri(solid, key, c(ax + ox, az + oz), c(bx + ox, bz + oz), c(bx - ox, bz - oz), K.road); tri(solid, key, c(ax + ox, az + oz), c(bx - ox, bz - oz), c(ax - ox, az - oz), K.road);
    }
  }

  const taken = new Set<string>(); // 16 m squares with a building, kept clear of trees
  const block = (ring: [number, number][], h: number, palette: readonly Rgb[], ours = false): void => {
    const last = ring[ring.length - 1]!;
    if (ring.length > 1 && last[0] === ring[0]![0] && last[1] === ring[0]![1]) ring = ring.slice(0, -1);
    const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    if (ring.length < 3 || !near(cx, cz) || (!ours && onCampus(cx, cz))) return;
    for (const [x, z] of [...ring, [cx, cz] as [number, number]]) taken.add(`${Math.floor(x / 16)},${Math.floor(z / 16)}`);
    const key = group(cx, cz), base = ground(cx, cz), top = base + h, rgb = palette[Math.floor(hash(Math.round(cx), Math.round(cz)) * palette.length)]!;
    const turn = Math.sign(ring.reduce((a, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]!; return a + x * nz - nx * z; }, 0)) || 1;
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length]!, out: V3 = [(bz - az) * turn, 0, (ax - bx) * turn];
      tri(solid, key, [ax, base - 1, az], [bx, base - 1, bz], [bx, top, bz], rgb, out); tri(solid, key, [ax, base - 1, az], [bx, top, bz], [ax, top, az], rgb, out);
    });
    const cut = earcut(ring.flat()), roof = rgb.map((v) => v * 0.75);
    for (let i = 0; i < cut.length; i += 3) tri(solid, key, ...([0, 1, 2].map((k) => { const [x, z] = ring[cut[i + k]!]!; return [x, top, z] as V3; }) as [V3, V3, V3]), roof);
  };
  // A mapped building or tower the game has modelled itself is left to the stand-in of the real one.
  const inside = (x: number, z: number, ring: number[][]): boolean => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[i] as [number, number], [bx, bz] = ring[j] as [number, number];
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) hit = !hit;
    }
    return hit;
  };
  const middle = (ring: number[][]): [number, number] => [ring.reduce((a, p) => a + p[0]!, 0) / ring.length, ring.reduce((a, p) => a + p[1]!, 0) / ring.length];
  const ours = new Map<string, number[][][]>(); // game footprints by the chunk of their middle
  for (const b of buildings) {
    const key = chunkKeyAt(...middle(b.footprint));
    const list = ours.get(key);
    if (list) list.push(b.footprint); else ours.set(key, [b.footprint]);
    block(b.footprint as [number, number][], b.height, K.walls, true);
  }
  const modelled = (ring: [number, number][]): boolean => {
    const [x, z] = middle(ring), c = chunkOf({ x, z });
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const f of ours.get(`${c.cx + dx},${c.cz + dz}`) ?? []) if (inside(x, z, f) || inside(...middle(f), ring)) return true;
    return false;
  };
  for (const b of context.buildings) { // no heights in the map data: a repeatable guess, taller for big footprints
    const r = hash(b[0]!, b[1]!), w = Math.max(...b.filter((_, i) => i % 2 === 0)) - Math.min(...b.filter((_, i) => i % 2 === 0));
    if (w < K.smallM && Math.hypot(b[0]!, b[1]!) > K.smallBeyondM) continue; // a distant house is under a pixel or two, the trees cover it
    const ring = points(b);
    if (!modelled(ring)) block(ring, w > 45 ? 9 + r * 10 : 4.5 + r * 6, K.walls);
  }
  for (const t of skyline.towers) if (!modelled(points(t.p))) block(points(t.p), t.h, K.glass);

  // Hills all round, rising from the edge of the ground.
  const N = 180;
  const ridge = (i: number, radius: number, high: number): V3 => {
    const a = ((i % N) / N) * Math.PI * 2, wave = 0.55 + 0.25 * Math.sin(a * 5 + 1.3) + 0.2 * Math.sin(a * 13 + 4);
    return [Math.sin(a) * radius, high * wave, Math.cos(a) * radius];
  };
  for (let i = 0; i < N; i++) for (const [r0, h0, r1, h1] of [[K.reachM, 0, K.reachM + 250, K.hillM], [K.reachM + 250, K.hillM, K.reachM + 500, 0]] as const) {
    const a = ridge(i, r0, h0), b = ridge(i + 1, r0, h0), c = ridge(i + 1, r1, h1), d = ridge(i, r1, h1);
    tri(solid, "", a, b, c, K.hill); tri(solid, "", a, c, d, K.hill);
  }

  // Trees: one per K.treeM square, jittered, off buildings and off the baked ground (campus has its own).
  const trees: { x: number; y: number; z: number; size: number }[] = [];
  for (let x = -K.reachM; x < K.reachM; x += K.treeM) for (let z = -K.reachM; z < K.reachM; z += K.treeM) {
    const i = Math.round(x), j = Math.round(z), px = x + hash(i, j) * K.treeM, pz = z + hash(j, i) * K.treeM;
    if (isBaked(px, pz) || taken.has(`${Math.floor(px / 16)},${Math.floor(pz / 16)}`)) continue;
    trees.push({ x: px, y: ground(px, pz), z: pz, size: 3 + hash(i + 7, j + 3) * 4 });
  }
  return { grass, solid, trees };
}

/** The indices to draw: the far city, then every chunk that is not loaded. */
export function shownIndices(part: Part, loaded: ReadonlySet<string>): Uint32Array {
  const lists = [...part.indices].filter(([key]) => !loaded.has(key)).map(([, list]) => list);
  const out = new Uint32Array(lists.reduce((n, l) => n + l.length, 0));
  let at = 0;
  for (const l of lists) { out.set(l, at); at += l.length; }
  return out;
}

/** Loads the map data and builds the far city. The terrain must already be loaded: its grass material is shared. */
export async function loadSkyline(scene: Scene, heightAt: (x: number, z: number) => number, available: ReadonlySet<string>, away: () => boolean): Promise<ChunkLayer & System> {
  const load = async <T>(name: string): Promise<T> => (await fetch(`/world/${name}.json`)).json() as Promise<T>;
  const [context, skyline, buildings] = await Promise.all([load<MapContextJson>("map-context"), load<SkylineJson>("skyline"), load<SkylineInput["buildings"]>("buildings")]);
  const chunks = [...available].map((k) => { const [cx, cz] = k.split(",").map(Number); return { cx: cx!, cz: cz! }; });
  const g = skylineGeometry({ context, skyline, buildings, chunks, heightAt, campus: K.campus });
  const loaded = new Set<string>();
  const flat = (name: string, color: Color3): StandardMaterial => {
    const mat = new StandardMaterial(name, scene);
    mat.diffuseColor = color; mat.specularColor = Color3.Black(); mat.backFaceCulling = false;
    return mat;
  };
  const make = (name: string, data: Partial<VertexData>, mat: StandardMaterial): Mesh => {
    const mesh = new Mesh(name, scene);
    Object.assign(new VertexData(), data).applyToMesh(mesh);
    mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
    mesh.freezeWorldMatrix();
    return mesh;
  };
  const parts = [
    { part: g.grass, mesh: make("skylineGrass", { positions: g.grass.positions, normals: g.grass.normals, uvs: g.grass.uvs, colors: g.grass.colors, indices: shownIndices(g.grass, loaded) }, (scene.getMaterialByName("terrainMat") as StandardMaterial | null) ?? flat("skylineGrass", Color3.Green())) },
    { part: g.solid, mesh: make("skylineCity", { positions: g.solid.positions, normals: g.solid.normals, colors: g.solid.colors, indices: shownIndices(g.solid, loaded) }, flat("skylineCity", Color3.White())) },
  ];
  // A tree this far off is a lumpy eight sided crown.
  const corners = [[1, 0, 0], [-1, 0, 0], [0, 1.3, 0], [0, -0.3, 0], [0, 0, 1], [0, 0, -1]];
  const faces = [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0, 3];
  const crown = make("skylineTrees", { positions: corners.flat(), normals: corners.flat(), indices: faces }, flat("skylineTrees", new Color3(...K.tree)));
  const matrices = new Float32Array(g.trees.length * 16);
  g.trees.forEach((t, i) => matrices.set([t.size, 0, 0, 0, 0, t.size, 0, 0, 0, 0, t.size, 0, t.x, t.y + t.size * 0.6, t.z, 1], i * 16));
  crown.thinInstanceSetBuffer("matrix", matrices, 16, true);
  const shown = (on: boolean): void => { scene.metadata = { ...(scene.metadata as object | null), skyline: on }; }; // Lighting moves the haze out to match
  shown(true);

  let dirty = false, hidden = false;
  const set = (cx: number, cz: number, on: boolean): void => { if (on) loaded.add(`${cx},${cz}`); else loaded.delete(`${cx},${cz}`); dirty = true; };
  return {
    name: "skyline",
    load: (cx, cz) => set(cx, cz, true),
    unload: (cx, cz) => set(cx, cz, false),
    update: () => {
      if (dirty) { dirty = false; for (const p of parts) p.mesh.setIndices(shownIndices(p.part, loaded)); }
      if (away() !== hidden) { hidden = away(); shown(!hidden); for (const m of [crown, ...parts.map((p) => p.mesh)]) m.setEnabled(!hidden); }
    },
  };
}
