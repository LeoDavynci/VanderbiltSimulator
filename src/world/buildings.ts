import { setPoolDecks } from "./lake";
import { buildingPools } from "./buildingPools";
import { tagSurface } from "./hyperMaterial";
import { dropCpuCopy, isLite, uploadOnce } from "../core/gpuMemory";
import { worldJson } from "../core/worldJson";
import { appendBuildingGeometry, entranceObstacles, generateBuildingChunk, type BuildingJson, type NeighborAt, type SpecJson } from "./buildingChunkGeometry";
export { appendBuildingGeometry, appendBuildingShadow, entranceObstacles, type BuildingJson, type SpecJson } from "./buildingChunkGeometry";
import { buildingFragments } from "./buildingFragments";
import { architecturalGlass } from "./architecturalGlass";
import { windowMaterial } from "./windowAtlas";
import { collisionTwin } from "./collisionTwin";
import { Color3, DynamicTexture, Material, Mesh, Scene, StandardMaterial, Texture, VertexData } from "@babylonjs/core";
import { chunkOf } from "../../shared/coords";
import { WINDOW_TYPES } from "../../shared/windowTypes";
import { CONFIG } from "../core/config";
import { buildingBase, type HeightAt } from "./buildingBase";
import { buildChunkSignsMesh, buildChunkSignsSteps } from "./buildingSigns";
import { centroid, footprintNear, groupByChunk } from "./buildingChunks";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { joinPlain } from "./farFields";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { massingSeats } from "./outdoorSeats";
import type { BuildingEntrance } from "./buildingEntrances";
import { buildingWalkSurfaces } from "./buildingWalkSurfaces";
import type { ChunkLayer } from "./chunkManager";
import { chunkKey, parseChunkKey } from "./chunkStreamer";
import { applyPacked } from "./packedMesh";
import { BuildingChunkCache, fnv1a, type PackedMesh } from "./chunkCache";
import { FacadeMaterials, facadeId, facadeKey, type FacadeKey } from "./facade";
import { buildingVisibility, type BuildingVisibility, type SiteTile } from "./buildingVisibility";
import { createBuildingWorkers } from "./buildingWorkerClient";
import { fetchSpecSummary, loadSpecManifest, SpecRegionStore } from "./specRegionStore";
import type { System } from "../core/game";

export async function fetchSpecs(): Promise<Map<string, SpecJson>> {
  try {
    return new Map((await worldJson<SpecJson[]>("building-specs.json")).map((x) => [x.id, x]));
  } catch {
    return new Map(); // no specs yet: every building falls back to red brick with a flat roof
  }
}

export async function fetchSpecSummaryMap(): Promise<Map<string, SpecJson>> {
  return new Map((await fetchSpecSummary()).map((x) => [x.id, x]));
}

/** One window pane that repeats across the glass: a light border all round a dark middle, so a window reads as a grid of panes with no mullion geometry. The corner texel stays white because every other roof-mesh face has uv (0, 0). */
function paneTexture(scene: Scene, glow = false): DynamicTexture {
  const N = 64, EDGE = 3, tex = new DynamicTexture(glow ? "panesGlow" : "panes", { width: N, height: N }, scene, true), g = tex.getContext();
  // Solid trim samples the corner, so the glow map leaves its border black.
  g.fillStyle = glow ? "#000" : "#fff"; g.fillRect(0, 0, N, N);
  const tone = Math.round(255 * CONFIG.massing.collegiate.rothschildWindow.paneTone);
  g.fillStyle = glow ? "rgb(225,169,103)" : `rgb(${tone},${tone},${tone})`;
  g.fillRect(EDGE, EDGE, N - 2 * EDGE, N - 2 * EDGE);
  uploadOnce(tex);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

const isPacked = (d: MeshData | PackedMesh): d is PackedMesh => d.normals instanceof Int8Array;

function toMesh(name: string, d: MeshData | PackedMesh, scene: Scene): Mesh {
  const m = new Mesh(name, scene);
  if (isPacked(d)) applyPacked(m, d);
  else {
    const v = new VertexData();
    v.positions = d.positions; v.normals = d.normals; v.uvs = d.uvs; v.indices = d.indices;
    if (d.colors.length) v.colors = d.colors;
    v.applyToMesh(m);
  }
  tagSurface(m, d.colors);
  m.checkCollisions = true;
  return m;
}

/** All of a chunk's shadow casting geometry as one draw call. Normals stay for the shadow normal bias. */
export function mergeShadowData(parts: readonly Pick<MeshData, "positions" | "normals" | "indices">[]): { positions: number[]; normals: number[]; indices: number[] } {
  const out = { positions: [] as number[], normals: [] as number[], indices: [] as number[] };
  for (const p of parts) {
    const base = out.positions.length / 3;
    // Plain loops: spreading a whole chunk into push() overflows the call stack.
    for (const v of p.positions) out.positions.push(v);
    for (const v of p.normals) out.normals.push(v);
    for (const i of p.indices) out.indices.push(base + i);
  }
  return out;
}

// One mesh per chunk per facade kind, plus one roof mesh. Walls carry a tiled window texture, roofs use vertex colors.
// Fetches buildings.json once, hands the full list to onData, and returns a streamed layer. Null if the file is missing.
export interface BlastedBuilding { fragments: Mesh[]; footprint: BuildingJson["footprint"] }
export interface RisingBuildings {
  move(progress: number): void;
  obstructs(x: number, z: number, y: number): boolean;
  finish(): boolean;
}
export interface DestructibleBuildings extends ChunkLayer {
  visibility: System;
  /** Optional progressive background prefetcher for streamed building-spec regions. */
  prefetch?: System;
  deferSigns: boolean;
  destroy(x: number, z: number, radius: number): BlastedBuilding[];
  beginRestore(animate: boolean): RisingBuildings | null;
  openGround(x: number, z: number): boolean;
}

export async function loadBuildingChunks(scene: Scene, heightAt: HeightAt, onData?: (b: BuildingJson[]) => void,
  onEntrances?: (chunk: string, entrances: BuildingEntrance[]) => void,
  onWalkability?: (blocked: NeighborAt, surfaces: HeightAt, seats: FurnitureSeat[]) => void, sharedSpecs?: Promise<Map<string, SpecJson>>, simpleGlass = false, grids?: Map<string, Float32Array>, loadingWorkers = 1, cacheChunks = 8, chunksPerWorker = Infinity,
  options?: { spawnAt?: { x: number; z: number }; playerPos?: () => { x: number; z: number }; spawnRadiusM?: number }): Promise<DestructibleBuildings | null> {
  let data: BuildingJson[];
  try {
    data = await worldJson("buildings.json");
  } catch (e) {
    console.warn("buildings.json missing, run npm run build:world", e); // missing data must never blank the screen
    return null;
  }
  onData?.(data);
  const groups = groupByChunk(data);
  const lite = isLite(scene);
  const manifest = sharedSpecs ? null : await loadSpecManifest();
  const specStore = manifest ? new SpecRegionStore(manifest) : null;
  let specs: Map<string, SpecJson>;
  let ver: string;
  const dataText = JSON.stringify(data);
  let workerData: { version: string; grids?: Map<string, Float32Array>; lite: boolean; stored: boolean; buildings: Blob; specs?: Blob; specRegions?: { key: string; blob: Blob }[] };
  if (specStore && manifest) {
    const spawn = options?.spawnAt ?? { x: 0, z: 0 };
    await specStore.ensureRadius(spawn.x, spawn.z, options?.spawnRadiusM ?? CONFIG.streaming.specSpawnRadiusM);
    specs = specStore.specs;
    ver = `${manifest.globalHash}-${fnv1a(JSON.stringify([WINDOW_TYPES, CONFIG.windowModels]))}-${heightAt(0, 0).toFixed(2)}-${heightAt(-200, 200).toFixed(2)}-${CONFIG.facade.flat ? 1 : 0}${lite ? "-lite" : ""}-s31`;
    workerData = { version: ver, grids, lite, stored: true, buildings: new Blob([dataText]), specRegions: specStore.loadedBlobs() };
  } else {
    specs = await (sharedSpecs ?? fetchSpecs());
    const specsText = JSON.stringify([...specs.values()]);
    ver = `${fnv1a(dataText)}-${fnv1a(specsText + JSON.stringify([WINDOW_TYPES, CONFIG.windowModels]))}-${heightAt(0, 0).toFixed(2)}-${heightAt(-200, 200).toFixed(2)}-${CONFIG.facade.flat ? 1 : 0}${lite ? "-lite" : ""}-s31`;
    workerData = { version: ver, grids, lite, stored: true, buildings: new Blob([dataText]), specs: new Blob([specsText]) };
  }
  const chunkCache = new BuildingChunkCache(ver, Infinity); // the whole starting area is prepared at once, settle() sets the limit for play
  const worker = grids && createBuildingWorkers(
    scene,
    { ...workerData, grids },
    loadingWorkers,
    chunksPerWorker,
    specStore ? (key) => { const { cx, cz } = parseChunkKey(key); return specStore.ensureChunk(cx, cz); } : undefined,
  );
  const destroyed = new Set<string>();
  let allShells = entranceObstacles(data, specs, heightAt);
  let neighborAt = allShells;
  function refreshWalkability(): void {
    const remaining = destroyed.size ? data.filter((b) => !destroyed.has(b.id)) : data;
    neighborAt = destroyed.size ? entranceObstacles(remaining, specs, heightAt) : allShells;
    setPoolDecks(remaining.flatMap(b => buildingPools(specs.get(b.id)?.massing, () => buildingBase(b.footprint, heightAt).baseY)));
    onWalkability?.(neighborAt, buildingWalkSurfaces(remaining, specs, heightAt), remaining.flatMap((b) => {
      const mass = specs.get(b.id)?.massing;
      return mass ? massingSeats(mass, buildingBase(b.footprint, heightAt).baseY, heightAt) : [];
    }));
  }
  let walkabilityReady = false;
  let walkabilityDirty = false;
  let cancelWalkability: (() => void) | null = null;
  function flushWalkability(): void {
    if (!walkabilityDirty) return;
    walkabilityDirty = false;
    cancelWalkability?.();
    cancelWalkability = null;
    allShells = entranceObstacles(data, specs, heightAt);
    refreshWalkability();
  }
  if (specStore) {
    scene.onDisposeObservable.addOnce(() => {
      cancelWalkability?.();
      cancelWalkability = null;
      specStore.dispose();
    });
    specStore.onLoaded((key, blob, loadedList) => {
      worker?.addSpecRegion(key, blob);
      if (!walkabilityReady || !loadedList.some((s) => s.massing)) return;
      walkabilityDirty = true;
      if (cancelWalkability) return;
      const run = (): void => {
        cancelWalkability = null;
        flushWalkability();
      };
      const g = globalThis as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (g.requestIdleCallback) {
        const id = g.requestIdleCallback(run, { timeout: CONFIG.streaming.specIdleTimeoutMs });
        cancelWalkability = () => { g.cancelIdleCallback?.(id); };
      } else {
        const id = setTimeout(run, CONFIG.streaming.specFallbackDelayMs);
        cancelWalkability = () => { clearTimeout(id); };
      }
    });
  }
  refreshWalkability();
  walkabilityReady = true;
  const facades = new FacadeMaterials(scene);
  const glassMat = architecturalGlass(scene, simpleGlass);
  const windowMat = windowMaterial(scene);
  const midGlass = simpleGlass ? glassMat : architecturalGlass(scene, true);
  const roofMat = new StandardMaterial("roofs", scene);
  roofMat.specularColor = new Color3(0, 0, 0);
  const detailMat = new StandardMaterial("roofDetail", scene); // window glass, tiles and trim: the pane texture repeats over the glass, everything else samples its white corner
  const siteMat = new StandardMaterial("siteDetail", scene); // planted sites: plain vertex colours, so no texture to read
  siteMat.specularColor = new Color3(0, 0, 0);
  detailMat.specularColor = new Color3(0, 0, 0);
  detailMat.diffuseTexture = paneTexture(scene);
  detailMat.emissiveTexture = paneTexture(scene, true);
  detailMat.useEmissiveAsIllumination = true;
  detailMat.emissiveTexture.level = 0;
  detailMat.metadata = { glow: [1, 1, 1], glowTextureLevel: CONFIG.night.windows.fittedGlow };
  const lampMat = new StandardMaterial("exteriorLamps", scene);
  lampMat.specularColor = Color3.Black();
  lampMat.metadata = { glow: CONFIG.exteriorLamps.glow, nightOnly: true };
  const towerAccentMat = new StandardMaterial("westEndTowerStone", scene);
  towerAccentMat.specularColor = Color3.Black();
  towerAccentMat.metadata = { glow: CONFIG.westEndTower.glow };
  const meshes = new Map<string, Mesh[]>();
  const visibility = new Map<string, BuildingVisibility>();
  /** Chunks whose name signs are not painted yet: their textures are big, and drawn only from close by. */
  const unsigned = new Map<string, Iterator<unknown>>();
  let revision = 0;
  function replaceAffected(hit: BuildingJson[]): void {
    revision++;
    flushWalkability();
    refreshWalkability();
    const keys = groupByChunk(hit).keys();
    for (const k of keys) {
      if (!meshes.has(k)) continue;
      const { cx, cz } = parseChunkKey(k);
      for (const _ of steps(cx, cz, true));
    }
  }
  function buildingParts(b: BuildingJson): { geometry: MeshData; material: Material }[] {
    const spec = specs.get(b.id), roofs = emptyMesh();
    const walls = new Map<string, { key: FacadeKey; data: MeshData }>();
    const wallFor = (key: FacadeKey): MeshData => {
      const id = facadeId(key);
      let part = walls.get(id);
      if (!part) walls.set(id, (part = { key, data: emptyMesh() }));
      return part.data;
    };
    const key = facadeKey(spec?.wall ?? "brick_red", spec?.trim ?? "limestone", spec?.family);
    appendBuildingGeometry(wallFor(key), roofs, b, spec, heightAt, neighborAt, wallFor);
    const parts: { geometry: MeshData; material: Material }[] = [{ geometry: roofs, material: roofMat }];
    for (const wall of walls.values()) parts.push({ geometry: wall.data, material: facades.get(wall.key) });
    if (roofs.detail) parts.push({ geometry: roofs.detail, material: detailMat });
    if (roofs.near) parts.push({ geometry: roofs.near, material: detailMat });
    if (roofs.accent) parts.push({ geometry: roofs.accent, material: towerAccentMat });
    if (roofs.glass) parts.push({ geometry: roofs.glass, material: glassMat });
    if (roofs.windows) parts.push({ geometry: roofs.windows, material: windowMat });
    return parts.filter(({ geometry }) => geometry.indices.length > 0);
  }

  function restoreBuildings(buildings: BuildingJson[]): boolean {
    const restored = buildings.filter((b) => destroyed.delete(b.id));
    if (restored.length) replaceAffected(restored);
    return restored.length > 0;
  }

  let deferSigns = false;
  return {
    name: "buildings",
    get deferSigns() { return deferSigns; },
    set deferSigns(value) { deferSigns = value; },
    visibility: { update: () => {
      const camera = scene.activeCamera;
      if (!camera) return;
      const fogEnd = scene.fogEnabled && scene.fogMode === Scene.FOGMODE_LINEAR ? scene.fogEnd : Infinity;
      for (const chunk of visibility.values()) chunk.update(camera.globalPosition, fogEnd);
      if (!deferSigns) {
        for (const [k, painting] of unsigned) { // one sheet a frame
          if (!visibility.get(k)?.full) continue;
          try {
            if (painting.next().done) unsigned.delete(k);
          } catch (error) {
            unsigned.delete(k);
            console.warn(`Could not finish signs for chunk ${k}`, error);
          }
          break;
        }
      }
    } },
    openGround: (x, z) => { flushWalkability(); return !allShells(x, z, heightAt(x, z) + CONFIG.student.height / 2); },
    destroy: (x, z, radius) => {
      const hit = data.filter((b) => !destroyed.has(b.id) && footprintNear(b.footprint, x, z, radius));
      const blasted = hit.map((b) => {
        const fragments: Mesh[] = [];
        const add = (part: MeshData, material: Material): void => {
          for (const fragment of buildingFragments(part, CONFIG.meteor.fragmentSpan)) {
            const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
            const positions = fragment.positions;
            for (let i = 0; i < positions.length; i++) {
              const axis = i % 3;
              min[axis] = Math.min(min[axis]!, positions[i]!);
              max[axis] = Math.max(max[axis]!, positions[i]!);
            }
            const pivot = min.map((value, axis) => (value + max[axis]!) / 2);
            for (let i = 0; i < positions.length; i++) positions[i] = positions[i]! - pivot[i % 3]!;
            const mesh = toMesh("meteorFragment", fragment, scene);
            mesh.position.set(pivot[0]!, pivot[1]!, pivot[2]!);
            mesh.material = material; mesh.checkCollisions = false; mesh.isPickable = false;
            mesh.hasVertexAlpha = material === glassMat;
            fragments.push(mesh);
          }
        };
        for (const { geometry, material } of buildingParts(b)) add(geometry, material);
        return { fragments, footprint: b.footprint };
      });
      for (const b of hit) destroyed.add(b.id);
      if (hit.length) replaceAffected(hit);
      return blasted;
    },
    beginRestore: (animate) => {
      if (!destroyed.size) return null;
      const hit = data.filter((b) => destroyed.has(b.id));
      const risingShells = entranceObstacles(hit, specs, heightAt);
      const rising = (animate ? hit : []).filter((b) => {
        const { cx, cz } = chunkOf(centroid(b.footprint));
        return meshes.has(chunkKey(cx, cz));
      }).map((b) => {
        const { baseY } = buildingBase(b.footprint, heightAt);
        const shells = buildingParts(b).map(({ geometry, material }) => {
          const mesh = toMesh("meteorRisingBuilding", geometry, scene);
          mesh.material = material;
          mesh.receiveShadows = true;
          mesh.hasVertexAlpha = material === glassMat;
          return mesh;
        });
        const massing = specs.get(b.id)?.massing;
        const signs = massing?.signs?.map((sign) => ({ grid: massing.grid, baseY, sign }));
        if (signs?.length) {
          const mesh = buildChunkSignsMesh(scene, "meteorRisingSigns", signs);
          if (mesh) shells.push(mesh);
        }
        let depth = 0;
        for (const mesh of shells) {
          depth = Math.max(depth, mesh.getBoundingInfo().boundingBox.maximum.y - baseY);
          mesh.checkCollisions = false;
          mesh.isPickable = false;
        }
        return { shells, depth };
      });
      const move = (progress: number): void => {
        for (const { shells, depth } of rising) for (const mesh of shells) mesh.position.y = -depth * (1 - progress);
      };
      move(0);
      return {
        move,
        obstructs: risingShells,
        finish: () => {
          for (const { shells } of rising) for (const mesh of shells) mesh.dispose();
          return restoreBuildings(hit);
        },
      };
    },
    settle: () => { worker?.settle(); chunkCache.resize(cacheChunks); },
    prefetch: specStore && options?.playerPos
      ? {
          update() {
            if (specStore.done) return;
            const p = options.playerPos!();
            specStore.prefetchStep(p.x, p.z, lite ? CONFIG.streaming.specLiteRing : Infinity);
          },
        }
      : undefined,
    async prepare(cx, cz) {
      const key = chunkKey(cx, cz);
      if (!groups.has(key) || destroyed.size) return;
      const started = revision;
      if (chunkCache.get(key)) return;
      if (specStore) await specStore.ensureChunk(cx, cz);
      const chunk = await worker?.generate(key);
      const hasSpecs = specStore ? specStore.hasChunk(cx, cz) : true;
      if (!chunk) {
        if (hasSpecs) await chunkCache.prepare(key);
      } else if (started === revision && hasSpecs) chunkCache.remember(key, chunk);
    },
    load: (cx, cz) => { for (const _ of steps(cx, cz)); },
    loadSteps: (cx, cz) => steps(cx, cz),
    unload: (cx, cz) => {
      const k = chunkKey(cx, cz);
      meshes.get(k)?.forEach((m) => m.dispose()); // geometry only, shared materials stay
      meshes.delete(k);
      visibility.delete(k);
      unsigned.delete(k);
      onEntrances?.(k, []);
    },
  };
  // The streamer can pause between volumes, packing and uploads. Meteor replacements drain the same steps synchronously.
  function* steps(cx: number, cz: number, replace = false): Generator<void> {
      const k = chunkKey(cx, cz);
      const list = groups.get(k);
      if (!list || (!replace && meshes.has(k))) return;
      const started = revision;
      // A destroyed neighbor can change entrance siting even when this chunk is intact.
      const altered = destroyed.size > 0;
      let built = altered ? undefined : chunkCache.get(k);
      if (!built) {
        flushWalkability();
        const hasSpecs = specStore ? specStore.hasChunk(cx, cz) : true;
        const source = altered ? list.filter(b => !destroyed.has(b.id)) : list;
        const generation = generateBuildingChunk(source, specs, heightAt, neighborAt, lite);
        for (;;) {
          const next = generation.next();
          if (next.done) { built = next.value; break; }
          if (!replace) yield;
          if (started !== revision) { yield* steps(cx, cz, replace); return; }
        }
        if (!altered && hasSpecs) void chunkCache.put(k, built);
        if (!replace) yield;
      }
      const made: Mesh[] = [];
      const main: Mesh[] = [], detail: Mesh[] = [], tiles: SiteTile[] = [], plain: [Mesh, Mesh][] = [];
      const distant = (mesh: Mesh, data: PackedMesh | undefined): void => {
        if (!data) return;
        const light = toMesh(`${mesh.name}_far`, data, scene);
        light.material = mesh.material;
        light.checkCollisions = light.isPickable = false;
        dropCpuCopy(light);
        made.push(light);
        plain.push([mesh, light]);
      };
      let glass: Mesh | undefined, shell: Mesh | undefined, solid: Mesh | undefined;
      let complete = false;
      try {
        for (const w of built.walls) {
          const m = toMesh(`buildings_${cx}_${cz}_${w.id}`, w.mesh, scene);
          m.material = facades.get(w.key);
          main.push(m);
          made.push(m, collisionTwin(m, cx, cz));
          if (!replace) yield;
        }
        const r = toMesh(`buildings_${cx}_${cz}_roof`, built.roofs, scene);
        r.material = roofMat;
        made.push(r);
        if (built.cuts) r.isVisible = false;
        else main.push(r);
        made.push(collisionTwin(r, cx, cz));
        for (const kind of ["roofs", "roofDetail"] as const) for (const [i, { near, far }] of (built.cuts?.[kind] ?? []).entries()) {
          const [tile, ...lighter] = [near, ...far.map(({ mesh }) => mesh)].map((data, level) => {
            if (!data) return null;
            const mesh = toMesh(`buildings_${cx}_${cz}_${kind.toLowerCase()}${i}_${level}`, data, scene);
            mesh.material = kind === "roofs" ? roofMat : detailMat;
            mesh.checkCollisions = mesh.isPickable = false;
            dropCpuCopy(mesh);
            made.push(mesh);
            return mesh;
          }) as [Mesh, ...(Mesh | null)[]];
          lighter.forEach((mesh, level) => tile.addLODLevel(tile.getBoundingInfo().boundingSphere.radiusWorld + far[level]!.fromM, mesh));
          (kind === "roofs" ? main : detail).push(tile);
        }
        distant(r, built.distant?.roofs);
        if (!replace) yield;
        if (built.roofDetail) { // roof tiles are drawn only: ray tests and collisions use the plain roof planes under them
          const t = toMesh(`buildings_${cx}_${cz}_roofdetail`, built.roofDetail, scene);
          t.material = detailMat;
          t.checkCollisions = false;
          t.isPickable = false;
          dropCpuCopy(t);
          detail.push(t);
          made.push(t);
          distant(t, built.distant?.roofDetail);
          if (!replace) yield;
        }
        if (built.solid) {
          solid = toMesh(`buildings_${cx}_${cz}_solid`, built.solid, scene);
          solid.material = roofMat;
          solid.isVisible = false;
          made.push(solid, collisionTwin(solid, cx, cz));
          distant(solid, built.distant?.solid);
          if (!replace) yield;
        }
        for (const [i, tile] of (built.tiles ?? []).entries()) {
          const site: SiteTile = {};
          for (const level of lite ? (["far"] as const) : (["near", "far"] as const)) {
            const data = tile[level];
            if (!data) continue;
            const mesh = toMesh(`buildings_${cx}_${cz}_site${i}_${level}`, data, scene);
            mesh.material = siteMat;
            mesh.checkCollisions = false;
            mesh.isPickable = false;
            dropCpuCopy(mesh);
            if (lite) detail.push(mesh); // the light version is all a phone gets
            else site[level] = mesh;
            made.push(mesh);
          }
          if (!lite) tiles.push(site);
          if (!replace) yield;
        }
        if (built.glass) {
          const panes = toMesh(`buildings_${cx}_${cz}_glass`, built.glass, scene);
          panes.material = glassMat;
          panes.hasVertexAlpha = true;
          glass = panes;
          main.push(panes);
          made.push(panes, collisionTwin(panes, cx, cz));
          if (!replace) yield;
        }
        if (built.windows) {
          const panes = toMesh(`buildings_${cx}_${cz}_windows`, built.windows, scene);
          panes.material = windowMat;
          panes.checkCollisions = false;
          panes.isPickable = false;
          dropCpuCopy(panes);
          made.push(panes);
          main.push(panes);
        }
        if (built.lamps) {
          const lamps = toMesh(`buildings_${cx}_${cz}_lamps`, built.lamps, scene);
          lamps.material = lampMat;
          lamps.isPickable = false;
          lamps.checkCollisions = false;
          made.push(lamps);
          detail.push(lamps);
        }
        if (built.roofAccent) {
          const accent = toMesh(`buildings_${cx}_${cz}_towerStone`, built.roofAccent, scene);
          accent.material = towerAccentMat;
          accent.checkCollisions = false;
          accent.isPickable = false;
          made.push(accent);
          main.push(accent);
        }
        if (!replace) yield;
        if (built.casters) {
          const proxy = new Mesh(`buildingShadow_${cx}_${cz}`, scene);
          Object.assign(new VertexData(), built.casters).applyToMesh(proxy);
          proxy.layerMask = 0; // Only the explicit shadow render list can see this mesh.
          proxy.isPickable = false;
          made.push(proxy);
          shell = proxy.clone(`buildings_${cx}_${cz}_shell`, null, true);
          if (built.fields) { // painted fields join the shell, so a ballpark does not turn into lawn past the shell distance
            shell.makeGeometryUnique();
            Object.assign(new VertexData(), joinPlain(built.casters, built.fields)).applyToMesh(shell);
          }
          shell.layerMask = r.layerMask;
          shell.material = roofMat;
          shell.isVisible = false;
          shell.isPickable = false;
          made.push(shell);
        }
        complete = started === revision;
      } finally {
        // Cancellation or a meteor during upload must not leave half a chunk in the scene.
        if (!complete) for (const m of made) m.dispose();
      }
      if (!complete) { yield* steps(cx, cz, replace); return; }
      const settle = (m: Mesh): void => {
        m.freezeWorldMatrix(); // static: skip the per-frame transform update
        m.cullingStrategy = Mesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY;
        m.doNotSyncBoundingInfo = true;
      };
      made.forEach(settle);
      meshes.get(k)?.forEach((m) => m.dispose());
      meshes.set(k, made);
      visibility.set(k, buildingVisibility(main, detail, shell, glass, glassMat, midGlass, tiles, solid, lite ? CONFIG.lite.buildingLod : 1, plain));
      const sheets: Mesh[] = [], painting = buildChunkSignsSteps(scene, `buildings_${cx}_${cz}_signs`, built.signs, sheets);
      if (built.signs.length) unsigned.set(k, { next: () => {
        const step = painting.next();
        for (const m of sheets.splice(0)) { settle(m); made.push(m); detail.push(m); } // from here on they come and go with the rest of the detail
        return step;
      } });
      else unsigned.delete(k);
      onEntrances?.(k, built.entrances);
  }
}
