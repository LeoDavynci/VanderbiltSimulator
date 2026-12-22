import { appendBuildingGeometry, entranceObstacles, generateBuildingChunk, type BuildingJson, type NeighborAt, type SpecJson } from "./buildingChunkGeometry";
export { appendBuildingGeometry, appendBuildingShadow, entranceObstacles, type BuildingJson, type SpecJson } from "./buildingChunkGeometry";
import { buildingFragments } from "./buildingFragments";
import { architecturalGlass } from "./architecturalGlass";
import { collisionTwin } from "./collisionTwin";
import { Color3, DynamicTexture, Material, Mesh, Scene, StandardMaterial, Texture, VertexBuffer, VertexData } from "@babylonjs/core";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import { buildingBase, type HeightAt } from "./buildingBase";
import { chunkContactAo } from "./contactAoMesh";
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
import { BuildingChunkCache, fnv1a, type PackedMesh } from "./chunkCache";
import { FacadeMaterials, facadeId, facadeKey, type FacadeKey } from "./facade";
import { buildingVisibility, type BuildingVisibility, type SiteTile } from "./buildingVisibility";
import { createBuildingWorker } from "./buildingWorkerClient";
import { windowSource, windowLights } from "./windowLights";
import type { System } from "../core/game";

export async function fetchSpecs(): Promise<Map<string, SpecJson>> {
  try {
    const res = await fetch("/world/building-specs.json");
    if (!res.ok) throw new Error(String(res.status));
    return new Map((await res.json() as SpecJson[]).map((x) => [x.id, x]));
  } catch {
    return new Map(); // no specs yet: every building falls back to red brick with a flat roof
  }
}

/** One window pane that repeats across the glass: a light border all round a dark middle, so a window reads as a grid of panes with no mullion geometry. The corner texel stays white because every other roof-mesh face has uv (0, 0). */
function paneTexture(scene: Scene, glow = false): DynamicTexture {
  const N = 64, EDGE = 3, tex = new DynamicTexture(glow ? "panesGlow" : "panes", { width: N, height: N }, scene, true), g = tex.getContext();
  // Solid trim samples the corner, so the glow map leaves its border black.
  g.fillStyle = glow ? "#000" : "#fff"; g.fillRect(0, 0, N, N);
  const tone = Math.round(255 * CONFIG.massing.collegiate.rothschildWindow.paneTone);
  g.fillStyle = glow ? "rgb(225,169,103)" : `rgb(${tone},${tone},${tone})`;
  g.fillRect(EDGE, EDGE, N - 2 * EDGE, N - 2 * EDGE);
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

function toMesh(name: string, d: Pick<MeshData | PackedMesh, "positions" | "normals" | "uvs" | "colors" | "indices">, scene: Scene): Mesh {
  const m = new Mesh(name, scene);
  const v = new VertexData();
  v.positions = d.positions; v.normals = d.normals; v.indices = d.indices;
  if (d.uvs.length) v.uvs = d.uvs;
  const { colors } = d;
  if (colors.length && !(colors instanceof Uint8Array)) v.colors = colors;
  v.applyToMesh(m);
  if (colors instanceof Uint8Array) {
    m.setVerticesBuffer(new VertexBuffer(scene.getEngine(), colors, VertexBuffer.ColorKind, { updatable: false, size: 4, type: VertexBuffer.UNSIGNED_BYTE, normalized: true, useBytes: true, stride: 4 }));
  }
  m.layerMask |= CONFIG.render.streetlightReceiverMask;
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
  windowLighting: System;
  visibility: System;
  destroy(x: number, z: number, radius: number): BlastedBuilding[];
  beginRestore(animate: boolean): RisingBuildings | null;
  openGround(x: number, z: number): boolean;
}

export async function loadBuildingChunks(scene: Scene, heightAt: HeightAt, onData?: (b: BuildingJson[]) => void,
  onEntrances?: (chunk: string, entrances: BuildingEntrance[]) => void,
  onWalkability?: (blocked: NeighborAt, surfaces: HeightAt, seats: FurnitureSeat[]) => void, sharedSpecs?: Promise<Map<string, SpecJson>>, maxWindowLights: number = CONFIG.night.windows.count, simpleGlass = false, grids?: Map<string, Float32Array>): Promise<DestructibleBuildings | null> {
  let data: BuildingJson[];
  let rawBuildings = "";
  try {
    const res = await fetch("/world/buildings.json");
    if (!res.ok) throw new Error(String(res.status));
    if (typeof res.text === "function") { rawBuildings = await res.text(); data = JSON.parse(rawBuildings) as BuildingJson[]; }
    else { data = await res.json(); rawBuildings = String(data.length); }
  } catch (e) {
    console.warn("buildings.json missing, run npm run build:world", e); // missing data must never blank the screen
    return null;
  }
  onData?.(data);
  const groups = groupByChunk(data);
  const specs = await (sharedSpecs ?? fetchSpecs());
  const ver = `${fnv1a(rawBuildings)}-${fnv1a(JSON.stringify([...specs.values()]))}-${heightAt(0, 0).toFixed(2)}-${heightAt(-200, 200).toFixed(2)}-${CONFIG.facade.flat ? 1 : 0}-s17`;
  const chunkCache = new BuildingChunkCache(ver, CONFIG.streaming.buildingCacheChunks);
  const worker = grids && createBuildingWorker(scene, { version: ver, data, specs, grids });
  const destroyed = new Set<string>();
  const allShells = entranceObstacles(data, specs, heightAt);
  let neighborAt = allShells;
  function refreshWalkability(): void {
    const remaining = destroyed.size ? data.filter((b) => !destroyed.has(b.id)) : data;
    neighborAt = destroyed.size ? entranceObstacles(remaining, specs, heightAt) : allShells;
    onWalkability?.(neighborAt, buildingWalkSurfaces(remaining, specs, heightAt), remaining.flatMap((b) => {
      const mass = specs.get(b.id)?.massing;
      return mass ? massingSeats(mass, buildingBase(b.footprint, heightAt).baseY, heightAt) : [];
    }));
  }
  refreshWalkability();
  const facades = new FacadeMaterials(scene);
  const glassMat = architecturalGlass(scene, simpleGlass);
  const midGlass = simpleGlass ? glassMat : architecturalGlass(scene, true);
  const roofMat = new StandardMaterial("roofs", scene);
  roofMat.specularColor = new Color3(0, 0, 0);
  const detailMat = new StandardMaterial("roofDetail", scene); // window glass, tiles and trim: the pane texture repeats over the glass, everything else samples its white corner
  const siteMat = new StandardMaterial("siteDetail", scene); // planted sites: plain vertex colours, so no texture to read
  siteMat.specularColor = new Color3(0, 0, 0);
  roofMat.maxSimultaneousLights = detailMat.maxSimultaneousLights = siteMat.maxSimultaneousLights = 2 + CONFIG.lamps.local.count + CONFIG.night.windows.count;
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
  const windowChunks = new Map<string, ReturnType<typeof windowSource>[]>();
  let revision = 0;
  function replaceAffected(hit: BuildingJson[]): void {
    revision++;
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
    return parts.filter(({ geometry }) => geometry.indices.length > 0);
  }

  function restoreBuildings(buildings: BuildingJson[]): boolean {
    const restored = buildings.filter((b) => destroyed.delete(b.id));
    if (restored.length) replaceAffected(restored);
    return restored.length > 0;
  }

  return {
    name: "buildings",
    visibility: { update: () => {
      const camera = scene.activeCamera;
      if (!camera) return;
      const fogEnd = scene.fogEnabled && scene.fogMode === Scene.FOGMODE_LINEAR ? scene.fogEnd : Infinity;
      for (const chunk of visibility.values()) chunk.update(camera.globalPosition, fogEnd);
    } },
    windowLighting: windowLights(scene, windowChunks, () => detailMat.emissiveTexture!.level / CONFIG.night.windows.fittedGlow, maxWindowLights),
    openGround: (x, z) => !allShells(x, z, heightAt(x, z) + CONFIG.student.height / 2),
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
    async prepare(cx, cz) {
      const key = chunkKey(cx, cz);
      if (!groups.has(key) || destroyed.size) return;
      const started = revision;
      await chunkCache.prepare(key);
      if (!worker || chunkCache.get(key) || started !== revision) return;
      const chunk = await worker.generate(key);
      if (chunk && started === revision) chunkCache.remember(key, chunk);
    },
    load: (cx, cz) => { for (const _ of steps(cx, cz)); },
    loadSteps: (cx, cz) => steps(cx, cz),
    unload: (cx, cz) => {
      const k = chunkKey(cx, cz);
      meshes.get(k)?.forEach((m) => m.dispose()); // geometry only, shared materials stay
      meshes.delete(k);
      windowChunks.delete(k);
      visibility.delete(k);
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
        const source = altered ? list.filter(b => !destroyed.has(b.id)) : list;
        const generation = generateBuildingChunk(source, specs, heightAt, neighborAt);
        for (;;) {
          const next = generation.next();
          if (next.done) { built = next.value; break; }
          if (!replace) yield;
          if (started !== revision) { yield* steps(cx, cz, replace); return; }
        }
        if (!altered) void chunkCache.put(k, built);
        if (!replace) yield;
      }
      const made: Mesh[] = [];
      const windows: ReturnType<typeof windowSource>[] = [];
      const main: Mesh[] = [], detail: Mesh[] = [], tiles: SiteTile[] = [];
      let glass: Mesh | undefined, shell: Mesh | undefined, solid: Mesh | undefined;
      let complete = false;
      try {
        for (const w of built.walls) {
          const m = toMesh(`buildings_${cx}_${cz}_${w.id}`, w.mesh, scene);
          m.material = facades.get(w.key);
          main.push(m);
          if (maxWindowLights) windows.push(windowSource(m, w.mesh, w.key));
          made.push(m, collisionTwin(m, cx, cz));
          if (!replace) yield;
        }
        const r = toMesh(`buildings_${cx}_${cz}_roof`, built.roofs, scene);
        r.material = roofMat;
        made.push(r);
        main.push(r);
        made.push(collisionTwin(r, cx, cz));
        if (!replace) yield;
        if (built.roofDetail) { // roof tiles are drawn only: ray tests and collisions use the plain roof planes under them
          const t = toMesh(`buildings_${cx}_${cz}_roofdetail`, built.roofDetail, scene);
          t.material = detailMat;
          if (maxWindowLights) windows.push(windowSource(t, built.roofDetail));
          t.checkCollisions = false;
          t.isPickable = false;
          detail.push(t);
          made.push(t);
          if (!replace) yield;
        }
        if (built.solid) {
          solid = toMesh(`buildings_${cx}_${cz}_solid`, built.solid, scene);
          solid.material = roofMat;
          solid.isVisible = false;
          made.push(solid, collisionTwin(solid, cx, cz));
          if (!replace) yield;
        }
        for (const [i, tile] of (built.tiles ?? []).entries()) {
          const site: SiteTile = {};
          for (const level of ["near", "far"] as const) {
            const data = tile[level];
            if (!data) continue;
            const mesh = toMesh(`buildings_${cx}_${cz}_site${i}_${level}`, data, scene);
            mesh.material = siteMat;
            mesh.checkCollisions = false;
            mesh.isPickable = false;
            site[level] = mesh;
            made.push(mesh);
          }
          tiles.push(site);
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
        const ao = chunkContactAo(scene, `contactAo_${cx}_${cz}`, list.filter((b) => !destroyed.has(b.id)).map((b) => b.footprint), heightAt);
        if (ao) { made.push(ao); detail.push(ao); }
        if (!replace) yield;
        const signMeshes: Mesh[] = [];
        for (const _ of buildChunkSignsSteps(scene, `buildings_${cx}_${cz}_signs`, built.signs, signMeshes)) {
          made.push(...signMeshes); detail.push(...signMeshes); signMeshes.length = 0;
          if (!replace) yield;
        }
        made.push(...signMeshes); detail.push(...signMeshes);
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
      for (const m of made) m.freezeWorldMatrix(); // static: skip the per-frame transform update
      meshes.get(k)?.forEach((m) => m.dispose());
      meshes.set(k, made);
      visibility.set(k, buildingVisibility(main, detail, shell, glass, glassMat, midGlass, tiles, solid));
      if (maxWindowLights) windowChunks.set(k, windows);
      onEntrances?.(k, built.entrances);
  }
}
