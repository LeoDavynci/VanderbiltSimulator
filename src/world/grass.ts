import { worldJson } from "../core/worldJson";
import { fetchSpecSummary } from "./specRegionStore";
import { inGreekRow } from "../props/greekRow";
import { Color3, Mesh, Scene, StandardMaterial, Texture, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { isHyper } from "./hyperMaterial";
import { inArea, isRemovedGroundArea, parkGround, type GroundArea } from "./groundCover";
import { massingKeepOuts } from "../props/massingKeepOut";
import { grassCell } from "../props/grassField";
import { writeMatrix } from "../props/instanceLod";
import { onCommonsPaving } from "../props/commonsClear";
import { clearance, makeGroundTest, pointInPolygon, type PropPoint } from "../props/streetProps";
import { inPlayZone } from "../../shared/playZone";
import { tileNoise } from "./foliageMaterial";
import { dirtAmount, lawnDirtNoise, lawnTint } from "./terrainMath";
import { fittedTerracePaths, type PathJson } from "./paths";
import { NO_WALKS, strips, type Walks } from "./walkShapes";

type Fine = typeof CONFIG.hyper.grass;
let G: typeof CONFIG.grass | (Omit<typeof CONFIG.grass, keyof Fine> & Fine) = CONFIG.grass; // loadGrass swaps in finer, denser turf for the Hyper style
type HeightAt = (x: number, z: number) => number;
type GrassPoint = PropPoint & { edgeDry: number };

const hash = (i: number): number => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** One tuft variant: blades with their own angle, spread, length, lean and width, ground-colored at the root with subtle variation at each tip. Normals point up so tufts light like the ground. */
function tuftMesh(scene: Scene, variant: number): Mesh {
  const V = G.variants[variant]!, pos: number[] = [], col: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], columns = CONFIG.hyper.foliage.blades.columns;
  for (let b = 0; b < V.blades; b++) {
    const k = variant * 50 + b * 7, a = hash(k) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), rr = V.spread * Math.sqrt(hash(k + 1)), ar = hash(k + 5) * Math.PI * 2, rx = Math.cos(ar) * rr, rz = Math.sin(ar) * rr, lean = G.lean * V.lean * (0.5 + hash(k + 2));
    const h = G.height * V.height * (0.55 + 0.6 * hash(k + 3)), w = G.width * (0.7 + 0.7 * hash(k + 4)), tx = -sa * w / 2, tz = ca * w / 2, n = pos.length / 3;
    const column = Math.floor(hash(k + 6) * columns); // which photographed blade
    const tip = G.tipShades[(b + variant) % G.tipShades.length]!;
    G.profile.forEach(([width, height], ring) => {
      const t = ring / (G.profile.length - 1), out = lean * G.bend * t * t;
      const x = rx + ca * out, y = h * height, z = rz + sa * out;
      const shade = G.rootShade + (tip - G.rootShade) * t;
      pos.push(x - tx * width, y, z - tz * width);
      col.push(shade, shade, shade, 1); nor.push(0, 1, 0); uv.push((column + (width ? 0.06 : 0.5)) / columns, t);
      const q = n + (ring - 1) * 2;
      if (width === 0) {
        idx.push(q, q + 1, q + 2); // one shared point at the tip
      } else {
        pos.push(x + tx * width, y, z + tz * width);
        col.push(shade, shade, shade, 1); nor.push(0, 1, 0); uv.push((column + 0.94) / columns, t);
        if (ring) idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    });
  }
  const m = new Mesh("grassTuft" + variant, scene), vd = new VertexData();
  vd.positions = pos; vd.colors = col; vd.normals = nor; vd.uvs = uv; vd.indices = idx;
  vd.applyToMesh(m);
  return m;
}

/** A faint round shadow under each tuft: a flat fan, darkest at the middle and transparent at the rim. */
function spotMesh(scene: Scene): Mesh {
  const pos = [0, 0, 0], col: number[] = [...G.spotColor, G.spotAlpha], nor = [0, 1, 0], idx: number[] = [], N = 8;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    pos.push(Math.cos(a), 0, Math.sin(a)); col.push(...G.spotColor, 0); nor.push(0, 1, 0);
    idx.push(0, 1 + ((k + 1) % N), 1 + k); // wound so the face points up
  }
  const m = new Mesh("grassSpot", scene), vd = new VertexData();
  vd.positions = pos; vd.colors = col; vd.normals = nor; vd.indices = idx;
  vd.applyToMesh(m);
  m.hasVertexAlpha = true;
  return m;
}

function flowerMesh(scene: Scene): Mesh {
  const mesh = new Mesh("grassFlower", scene), data = new VertexData();
  data.positions = [-0.5, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 0, -0.5];
  data.normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  data.indices = [0, 1, 2, 0, 2, 3];
  data.applyToMesh(mesh);
  return mesh;
}

/** Instanced grass tufts on free ground near the camera, rebuilt a few cells at a time as the camera moves. */
export async function loadGrass(scene: Scene, heightAt: HeightAt = () => 0, pavementClearance?: HeightAt, loading: () => boolean = () => false): Promise<(System & { readonly ready: boolean; setPaused(value: boolean): void }) | null> {
  G = isHyper(scene) ? { ...CONFIG.grass, ...CONFIG.hyper.grass } : CONFIG.grass;
  let paths: PathJson[], buildings: { footprint: [number, number][] }[];
  try {
    [paths, buildings] = await Promise.all([worldJson<PathJson[]>("paths.json"), worldJson<typeof buildings>("buildings.json")]);
  } catch { return null; } // optional data, no grass tufts without it
  const walks = await worldJson<Walks>("walks.json").catch(() => NO_WALKS); // their outlines come with pavementClearance
  const specs = await fetchSpecSummary();
  let ground: GroundArea[] = [];
  try { ground = (await worldJson<GroundArea[]>("ground.json")).filter((a) => !a.rings[0] || !isRemovedGroundArea(a.rings[0], CONFIG.ground.cover.removed)).concat(parkGround()); } catch { /* optional, tufts then grow over the beds */ }
  const areaBoxes = ground.map((a) => { const xs = a.rings[0]!.map((q) => q[0]), zs = a.rings[0]!.map((q) => q[1]); return { a, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
  const { all, boxes, plazas } = makeGroundTest(buildings.map((b) => b.footprint), [...strips(paths.flatMap(fittedTerracePaths), walks), ...specs.flatMap((sp) => massingKeepOuts(sp.massing))], G.dryEdge.inset);
  // The whole-campus test scans every building and plaza per point, so a cell first narrows both lists to the ones near it.
  const plazaBoxes = plazas.map((p) => { const xs = p.points.map((q) => q[0]), zs = p.points.map((q) => q[1]); return { p, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
  const cellFree = (cx: number, cz: number): ((x: number, z: number) => boolean) => {
    const x0 = cx * G.cell, x1 = x0 + G.cell, z0 = cz * G.cell, z1 = z0 + G.cell;
    const near = <T extends { x0: number; x1: number; z0: number; z1: number }>(l: readonly T[]): T[] => l.filter((b) => b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1);
    const bs = near(boxes), ps = near(plazaBoxes), as = near(areaBoxes);
    return (x, z) => inPlayZone(x, z) && !inGreekRow(x, z) && !onCommonsPaving(x, z) && !bs.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pointInPolygon(x, z, b.f))
      && clearance(all, x, z) >= G.dryEdge.inset && !ps.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pointInPolygon(x, z, b.p.points))
      && !as.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inArea(x, z, b.a));
  };
  const cellFrees = new Map<string, ReturnType<typeof cellFree>>();
  const cellFreeAt = (cx: number, cz: number): ReturnType<typeof cellFree> => {
    const k = `${cx},${cz}`;
    let f = cellFrees.get(k);
    if (!f) cellFrees.set(k, (f = cellFree(cx, cz)));
    return f;
  };
  const edgeDryAt = (x: number, z: number): number =>
    Math.min(1, Math.max(0, (G.pathMargin + G.dryEdge.feather - clearance(all, x, z)) / G.dryEdge.feather));
  const mat = new StandardMaterial("grassMat", scene), spotMat = new StandardMaterial("grassSpotMat", scene);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false;
  if (isHyper(scene)) {
    const blades = new Texture("/assets/leaves/blades_c.webp", scene);
    blades.level = 2; // the photo is stored over its average, 0.5
    blades.anisotropicFilteringLevel = 4;
    mat.diffuseTexture = blades;
  }
  spotMat.specularColor = Color3.Black();
  spotMat.disableLighting = true;
  spotMat.emissiveColor = Color3.White(); // vertex color is the whole look, not lit
  spotMat.zOffset = -2; // wins the depth test against the ground it lies on
  spotMat.disableDepthWrite = true;
  spotMat.alphaMode = 2;
  spotMat.needDepthPrePass = false;
  const flowerMat = new StandardMaterial("grassFlowerMat", scene);
  flowerMat.specularColor = Color3.Black();
  flowerMat.disableLighting = true;
  flowerMat.emissiveColor = Color3.White();
  const tuftCap = Math.ceil((G.max / G.variants.length) * 1.6); // uniform variants share G.max total tufts; 1.6x leaves ample headroom
  const tufts = G.variants.map((_, v) => ({ mesh: tuftMesh(scene, v), m: new Float32Array(tuftCap * 16), c: new Float32Array(tuftCap * 4), n: 0, mat }));
  const tuftRadii = tufts.map(({ mesh }) => {
    const { minimum, maximum } = mesh.getBoundingInfo().boundingBox;
    return Math.hypot(Math.max(-minimum.x, maximum.x), Math.max(-minimum.z, maximum.z));
  });
  const spots = { mesh: spotMesh(scene), m: new Float32Array(G.max * 16), c: new Float32Array(G.max * 4).fill(1), n: 0, mat: spotMat };
  const flowers = { mesh: flowerMesh(scene), m: new Float32Array(G.flower.max * 16), c: new Float32Array(G.flower.max * 4), n: 0, mat: flowerMat };
  for (const { mesh } of tufts) mesh.receiveShadows = true;
  const layers = [...tufts, spots, flowers];
  for (const L of layers) {
    L.mesh.material = L.mat;
    L.mesh.isPickable = false;
    L.mesh.alwaysSelectAsActiveMesh = true;
    L.mesh.freezeWorldMatrix();
    L.mesh.isVisible = false;
    L.mesh.thinInstanceSetBuffer("matrix", L.m, 16, false);
    L.mesh.thinInstanceSetBuffer("color", L.c, 4, L === spots); // spots color is constant white
    L.mesh.thinInstanceCount = 0;
  }
  const cache = new Map<string, GrassPoint[]>(), cfg = { cell: G.cell, spacing: G.spacing, keep: G.keep, seed: G.seed, minGap: G.minGap };
  let paused = false;
  let lastKey = "", ready = false, cellsMissing = true, lastRebuild = 0, lastCx = Number.NaN, lastCz = Number.NaN;

  let total = 0;
  // Everything about a tuft except the camera taper is fixed, so it is computed once per point and only copied on rebuild.
  interface Baked { vi: number; m: Float32Array; c: Float32Array; sm: Float32Array; flower: { m: Float32Array; c: [number, number, number, number] } | null; extra?: GrassPoint | null }
  const baked = new WeakMap<GrassPoint, Baked | null>();
  const bake = ({ x, z, t, yaw, edgeDry }: GrassPoint): Baked | null => {
    // Dry straw grows in big coherent patches (low-frequency noise, wrapped every 240 m), taller than the green lawn, like the Stanford fields.
    const u = ((x / 240) % 1 + 1) % 1, v = ((z / 240) % 1 + 1) % 1;
    const nz = 0.65 * tileNoise(u, v, 6, G.seed) + 0.35 * tileNoise(u, v, 24, G.seed + 1);
    // Use the terrain's bare-dirt noise for straw patches and feather straw into the edges of paths.
    const L = CONFIG.terrainLook, dirt = lawnDirtNoise(x, z);
    const bare = Math.min(1, dirtAmount(dirt, L.dirtThreshold, L.dirtMax) / L.dirtMax * G.bareGain);
    const dry = Math.max(edgeDry * G.dryEdge.tint, Math.min(1, Math.max(0, (nz - G.dryAt) / 0.08)) * bare);
    const straw = G.dryColors[Math.floor(((t * 13) % 1) * G.dryColors.length)]!;
    const turf = lawnTint(x, z, 1, dirt);
    const shade = 1 + G.tuftJitter * (hash(t * 977) * 2 - 1);
    // Every tuft gets its own variant, width, depth, height and a little lean-free yaw, so no two clusters match.
    const t1 = hash(t * 313 + 1), t2 = hash(t * 313 + 2), t3 = hash(t * 313 + 3), vi = Math.floor(hash(t * 313 + 4) * G.variants.length);
    const base = (0.7 + 0.8 * t1) * (1 + dry * G.dryTall);
    const spread = base * (1 - edgeDry * (1 - G.dryEdge.scale));
    const sx = spread * (0.7 + 0.6 * t2), sz = spread * (0.7 + 0.6 * t3), sy = base * (0.65 + 0.7 * hash(t * 313 + 5));
    const r = G.spotRadius * (0.8 + 0.5 * hash(t * 313 + 6)) * Math.max(sx, sz);
    const reach = Math.max(r, tuftRadii[vi]! * Math.max(sx, sz), G.flower.maxSize / 2);
    if (pavementClearance && pavementClearance(x, z) <= reach) return null;
    const y = heightAt(x, z);
    const m = new Float32Array(16), c = new Float32Array(4), sm = new Float32Array(16);
    writeMatrix(m, 0, x, y - G.rootDepth, z, yaw, sx, sy, sz);
    for (let k = 0; k < turf.length; k++) {
      const green = CONFIG.terrain.color[k]! * turf[k]! * shade;
      c[k] = green + (straw[k]! - green) * dry;
    }
    c[3] = 1;
    writeMatrix(sm, 0, x, y + 0.02, z, 0, r, 1, r);
    let flower: Baked["flower"] = null;
    if (hash(t * 313 + 7) < G.flower.chance) {
      const size = G.flower.minSize + (G.flower.maxSize - G.flower.minSize) * t2, fm = new Float32Array(16);
      writeMatrix(fm, 0, x, y + G.flower.height * sy, z, yaw, size, 1, size);
      flower = { m: fm, c: [...G.flower.colors[t3 < 0.5 ? 0 : 1]!, 1] as [number, number, number, number] };
    }
    return { vi, m, c, sm, flower };
  };
  const budgetMs = (): number => (loading() ? CONFIG.streaming.loadingBudgetMs : G.frameBudgetMs);
  let bakeDeadline = Infinity, pending = false; // tufts not yet baked when the frame budget ran out show up on the next rebuild
  const place = (p: GrassPoint, near: boolean): Baked | null => {
    let B = baked.get(p);
    if (B === undefined) {
      if (performance.now() > bakeDeadline) { pending = true; return null; }
      baked.set(p, (B = bake(p)));
    }
    if (!B) return null;
    const T = tufts[B.vi]!;
    if (T.n >= tuftCap) return null;
    T.m.set(B.m, T.n * 16);
    T.c.set(B.c, T.n * 4);
    T.n++;
    spots.m.set(B.sm, spots.n++ * 16);
    if (near && p.edgeDry === 0 && flowers.n < G.flower.max && B.flower) {
      flowers.m.set(B.flower.m, flowers.n * 16);
      flowers.c.set(B.flower.c, flowers.n++ * 4);
    }
    total++;
    return B;
  };

  const rebuild = (cx: number, cz: number, camX: number, camZ: number): void => {
    total = 0;
    pending = false;
    bakeDeadline = performance.now() + budgetMs();
    for (const L of layers) L.n = 0;
    for (let i = -G.radiusCells; i <= G.radiusCells && total < G.max; i++) for (let j = -G.radiusCells; j <= G.radiusCells && total < G.max; j++) {
      if (i * i + j * j > G.radiusCells * G.radiusCells + 1) continue; // round, not square
      for (const p of cache.get(`${cx + i},${cz + j}`) ?? []) {
        if (total >= G.max) break;
        // Density tapers with distance from the camera: each tuft has a fixed random rank and survives while its rank is under the falloff, so far lawns thin out smoothly instead of popping.
        const dist = Math.hypot(p.x - camX, p.z - camZ), keepFrac = Math.min(1, Math.max(0, (G.taperFar - dist) / (G.taperFar - G.taperNear))) ** G.taperPow;
        if (hash(p.t * 211 + 9) >= keepFrac) continue;
        const B = place(p, dist < G.denseDist);
        if (B && dist < G.denseDist && total < G.max) { // extra bunches close to the camera, at an offset with their own random look
          if (B.extra === undefined && performance.now() > bakeDeadline) pending = true; // the ground test below is part of the frame budget too
          else if (B.extra === undefined) {
            const t2 = (p.t * 7.31 + 0.37) % 1, a2 = hash(p.t * 53 + 1) * Math.PI * 2, o = G.denseOffset * (0.5 + hash(p.t * 53 + 2));
            const x = p.x + Math.cos(a2) * o, z = p.z + Math.sin(a2) * o;
            B.extra = cellFreeAt(Math.floor(x / G.cell), Math.floor(z / G.cell))(x, z) ? { x, z, t: t2, yaw: p.yaw + 2.1, edgeDry: edgeDryAt(x, z) } : null;
          }
          if (B.extra) place(B.extra, Math.hypot(B.extra.x - camX, B.extra.z - camZ) < G.denseDist);
        }
      }
    }
    for (const T of layers) {
      T.mesh.thinInstanceCount = T.n;
      T.mesh.isVisible = T.n > 0; // a mesh with no instances must not render: Babylon compiles an instance-color shader without INSTANCES and fails
      if (!T.n) continue;
      T.mesh.thinInstancePartialBufferUpdate("matrix", T.m.subarray(0, T.n * 16), 0);
      if (T !== spots) T.mesh.thinInstancePartialBufferUpdate("color", T.c.subarray(0, T.n * 4), 0);
    }
  };

  return {
    runWhilePreparing: true,
    get ready() { return ready; },
    setPaused(value) {
      paused = value;
      lastKey = "";
      for (const layer of layers) layer.mesh.setEnabled(!paused);
    },
    update() {
      if (paused) return;
      const cam = scene.activeCamera;
      if (!cam) return;
      const gx = cam.globalPosition.x, gz = cam.globalPosition.z;
      const cx = Math.floor(gx / G.cell), cz = Math.floor(gz / G.cell);
      const cellChanged = cx !== lastCx || cz !== lastCz;
      let built = 0;
      let needCount = 0;
      if (cellsMissing || cellChanged) {
        const need: [number, number, number][] = [];
        lastCx = cx; lastCz = cz;
        for (let i = -G.radiusCells; i <= G.radiusCells; i++) for (let j = -G.radiusCells; j <= G.radiusCells; j++)
          if (i * i + j * j <= G.radiusCells * G.radiusCells + 1 && !cache.has(`${cx + i},${cz + j}`)) need.push([cx + i, cz + j, i * i + j * j]);
        need.sort((a, b) => a[2] - b[2]);
        needCount = need.length;
        const t0 = performance.now(), hurry = loading();
        for (const [x, z] of hurry ? need : need.slice(0, G.cellsPerFrame)) {
          if (performance.now() - t0 > budgetMs()) break; // at least one cell per frame, more only while the budget lasts
          const points = grassCell(x, z, cfg, cellFreeAt(x, z));
          cache.set(`${x},${z}`, points.map((p) => ({ ...p, edgeDry: edgeDryAt(p.x, p.z) })));
          built++;
        }
        cellsMissing = built < needCount;
      }
      ready = !cellsMissing && !pending;
      const key = `${Math.floor(gx / G.refreshStep)},${Math.floor(gz / G.refreshStep)},${ready ? "d" : "p"}`; // the taper follows the camera, so refresh every few meters
      const now = performance.now();
      if (key !== lastKey || ((built > 0 || pending) && (loading() || now - lastRebuild >= G.fillRebuildMs))) { rebuild(cx, cz, gx, gz); lastKey = key; lastRebuild = now; ready = !cellsMissing && !pending; } // while filling, rebuild a few times a second, not every frame
      if (cache.size > 400) for (const k of cache.keys()) { const [x, z] = k.split(",").map(Number) as [number, number]; if (Math.abs(x - cx) > G.radiusCells + 3 || Math.abs(z - cz) > G.radiusCells + 3) { cache.delete(k); cellFrees.delete(k); } }
    },
    dispose() { layers.forEach((L) => L.mesh.dispose()); mat.dispose(); spotMat.dispose(); flowerMat.dispose(); },
  };
}
