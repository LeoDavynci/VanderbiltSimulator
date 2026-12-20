import { buildingFragments } from "./buildingFragments";
import { architecturalGlass } from "./architecturalGlass";
import { collisionTwin } from "./collisionTwin";
import { Color3, DynamicTexture, Material, Mesh, Scene, StandardMaterial, Texture, VertexData } from "@babylonjs/core";
import earcut from "earcut";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import { buildingBase, type HeightAt } from "./buildingBase";
import { chunkContactAo } from "./contactAoMesh";
import { buildChunkSignsMesh, type PlacedSign } from "./buildingSigns";
import { centroid, footprintNear, groupByChunk } from "./buildingChunks";
import { addFlatRoof, addGableRoof, addWalls, emptyMesh, planGable, signedArea, type MeshData } from "./buildingGeometry";
import { addChimney, addClockTower, addColonnade, addDomeOnDrum, addMechanical, addParapet, addPlinthAndBands } from "./buildingParts";
import { addBellTower, addEntranceStair, addGothicTower, addMansard, addPorch, stairProfile } from "./buildingParts2";
import { addEntranceCanopy, addLoadingDock, addSitedEntranceDoor, addSteeple, doorPlan } from "./buildingParts3";
import type { Massing } from "../../shared/buildingSpecs";
import { addSculpture } from "./buildingSculpture";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { massingSeats } from "./outdoorSeats";
import { addHipRoof, addMassing, volumePlan, volumeRing, volumeWallSlope } from "./buildingMassing";
import { entranceApproach, entranceWallContains, planBuildingEntrances, type BuildingEntrance, type EntranceWall } from "./buildingEntrances";
import { addSitedWalls, facadeGround } from "./buildingFacadeGrade";
import { buildingWalkSurfaces } from "./buildingWalkSurfaces";
import { doorOpening, type FacadeOpening } from "./buildingFacadeOpenings";
import type { ChunkLayer } from "./chunkManager";
import { chunkKey, parseChunkKey } from "./chunkStreamer";
import { BuildingChunkCache, fnv1a, packMesh, type CachedBuildingChunk, type PackedMesh } from "./chunkCache";
import { FacadeMaterials, facadeId, facadeKey, masonryTexture, wallPalette, type FacadeKey } from "./facade";
import { blankColumn } from "../../shared/facadeVariety";
import { windowEmitters, windowLights } from "./windowLights";
import type { System } from "../core/game";

export interface BuildingJson { id: string; name?: string; footprint: [number, number][]; holes?: [number, number][][]; height: number }
// Terrain-level walks, including those without an explicit tone, belong to
// surfaceLayout. Raised landings and ramps retain their fitted elevations.
function rowShell(mass: Massing): Massing {
  const concrete = <T extends { tone?: string }>(part: T) =>
    part.tone === "paving" ? { ...part, tone: "rowConcrete" as const } : part;
  return { ...mass, walks: [], ramps: mass.ramps?.map(concrete), slabs: mass.slabs?.map(concrete),
    stairs: mass.stairs?.map(concrete), pathRamps: mass.pathRamps?.map(concrete),
    pavements: mass.pavements?.map(p => p.foundation && !p.finish ? concrete(p) : p) };
}

export interface SpecJson { id: string; recipe?: string; family?: string; wall: string; trim: string; roof: string; floorHeight: number; parts?: string[]; massing?: Massing; lidarMassing?: true; groundWall?: string; bayWidth?: number }

const F = CONFIG.facade;
const K = CONFIG.landmarkParts;
const K2 = CONFIG.landmarkParts2;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

type NeighborAt = (x: number, z: number, y: number, except?: string) => boolean;

function massEntranceWalls(mass: Massing | undefined, baseY: number): EntranceWall[] {
  return mass?.volumes.filter((v) => !v.crown && !v.openCrown).map((v) => ({
    ring: volumeRing(mass.grid, v), foot: baseY + (v.y0 ?? -CONFIG.terrain.buildingSkirt), top: baseY + v.eave, slope: volumeWallSlope(mass.grid, v),
  })) ?? [];
}

/** Index neighboring shells by occupied chunks so doors avoid party walls and overlapping wings. */
export function entranceObstacles(data: readonly BuildingJson[], specs: ReadonlyMap<string, SpecJson>, heightAt: HeightAt): NeighborAt {
  const chunks = new Map<string, { id: string; wall: EntranceWall }[]>();
  for (const b of data) {
    const baseY = buildingBase(b.footprint, heightAt).baseY;
    const mass = specs.get(b.id)?.massing;
    const shells = massEntranceWalls(mass, baseY);
    if (!mass || mass.shellHeight !== undefined) shells.push({ ring: b.footprint, holes: b.holes,
      foot: baseY - CONFIG.terrain.buildingSkirt, top: baseY + (mass?.shellHeight ?? Math.max(b.height, CONFIG.entrances.siting.minimumShellHeight)) });
    for (const wall of shells) {
      const xs = wall.ring.map(([x]) => x), zs = wall.ring.map(([, z]) => z);
      const lo = chunkOf({ x: Math.min(...xs), z: Math.min(...zs) }), hi = chunkOf({ x: Math.max(...xs), z: Math.max(...zs) });
      for (let cx = lo.cx; cx <= hi.cx; cx++) for (let cz = lo.cz; cz <= hi.cz; cz++) {
        const k = chunkKey(cx, cz);
        if (!chunks.has(k)) chunks.set(k, []);
        chunks.get(k)!.push({ id: b.id, wall });
      }
    }
  }
  return (x, z, y, except) => {
    const { cx, cz } = chunkOf({ x, z });
    return chunks.get(chunkKey(cx, cz))?.some(({ id, wall }) => id !== except && entranceWallContains(wall, x, z, y)) ?? false;
  };
}

export async function fetchSpecs(): Promise<Map<string, SpecJson>> {
  try {
    const res = await fetch("/world/building-specs.json");
    if (!res.ok) throw new Error(String(res.status));
    return new Map((await res.json() as SpecJson[]).map((x) => [x.id, x]));
  } catch {
    return new Map(); // no specs yet: every building falls back to red brick with a flat roof
  }
}

interface Heights { baseY: number; topY: number; eaveY: number; floorH: number; gable: boolean }

// Landmark-style parts, driven by the spec's part ids. They share the roof mesh (vertex colored), so they cost no draw calls.
function addParts(m: MeshData, b: BuildingJson, parts: readonly string[], h: Heights, entrance: BuildingEntrance | undefined, openings: readonly FacadeOpening[]): void {
  const has = (p: string) => parts.includes(p);
  const obb = planGable(b.footprint);
  if (has("P05") || has("P06")) addPlinthAndBands(m, b.footprint, h.baseY, h.eaveY, h.floorH, K.stone, has("P05"), has("P06"), openings);
  if (!obb) return;
  if (!h.gable) {
    if (has("P04")) addParapet(m, b.footprint, h.eaveY, K.stone);
    if (has("P21") && obb.rectangularity > 0.6) addMansard(m, obb, h.eaveY, K.slate, K.white);
    if (has("P23")) addGothicTower(m, obb, h.eaveY, K.brick, K.stone, K2.dark, K.slate);
    if (has("P20")) addClockTower(m, obb, h.eaveY, b.height, K.brick, K.stone, K.white, K.slate);
    if (has("P13")) addDomeOnDrum(m, obb, h.eaveY, K.stone, K.copper);
    if (has("P30") && !has("P20")) addMechanical(m, b.footprint, obb, Math.abs(signedArea(b.footprint)), h.eaveY, b.id, K.mechGray);
  } else {
    if (has("P34")) addChimney(m, obb, h.topY, K.brick);
    if (has("P03") && obb.rectangularity > 0.6) addPorch(m, obb, h.baseY, h.eaveY - h.baseY, K.white, K.slate);
    if (has("P22")) addBellTower(m, obb, h.eaveY, K2.tan, K2.dark, K.stone, K.copper);
  }
  if (has("P01") && !has("P03") && obb.rectangularity > 0.6) addEntranceStair(m, obb, h.baseY, has("P05") ? K.plinthH : 0.8, K.stone);
  if (has("P36")) addSteeple(m, obb, h.gable ? h.topY : h.eaveY);
  if (obb.rectangularity > 0.6) {
    if (has("P32") && entrance) addEntranceCanopy(m, doorPlan(entrance), h.baseY, entrance.y - h.baseY, h.eaveY);
    if (has("P33")) addLoadingDock(m, obb, h.baseY, h.eaveY, b.id);
  }
  if ((has("P10") || has("P11")) && obb.rectangularity > 0.6) addColonnade(m, obb, h.baseY, b.height, K.white, K.stone, has("P11"));
}

/** Shared mesh path for streaming and the campus-wide build check. */
export function appendBuildingGeometry(walls: MeshData, roofs: MeshData, b: BuildingJson, spec: SpecJson | undefined, heightAt: HeightAt, neighborAt?: NeighborAt, wallsFor?: (key: FacadeKey) => MeshData): BuildingEntrance[] {
  const baseY = buildingBase(b.footprint, heightAt).baseY;
  const mass = spec?.massing;
  const shellHeight = mass?.shellHeight;
  const topY = baseY + (shellHeight ?? Math.max(b.height, CONFIG.entrances.siting.minimumShellHeight));
  const obb = planGable(b.footprint);
  const plan = shellHeight === undefined && spec && spec.roof !== "flat" ? obb : null;
  const ridge = plan ? Math.min(F.ridgeFrac * 2 * plan.halfAcross, F.ridgeMax) : 0;
  const gable = plan !== null && plan.rectangularity >= F.gableMinRect && !spec?.parts?.includes("P21") && b.height > ridge + F.ridgeMinHeight && !b.holes?.length;
  const eaveY = gable ? topY - ridge : topY;
  const bottom = baseY - CONFIG.terrain.buildingSkirt;
  const groundAt = facadeGround(mass, baseY, heightAt);
  const faces = massEntranceWalls(mass, baseY);
  if (!mass || shellHeight !== undefined) faces.push({ ring: b.footprint, holes: b.holes, foot: bottom, top: eaveY });
  const stairs = spec?.parts?.includes("P01"), porch = spec?.parts?.includes("P03");
  const preferred = !mass && obb && obb.rectangularity > 0.6 && (stairs || (porch && gable))
    ? entranceApproach(obb, baseY + (porch ? K2.porch.deckH : stairProfile(spec?.parts?.includes("P05") ? K.plinthH : 0.8, false).top)) : undefined;
  const entrances = planBuildingEntrances({ id: b.id, name: b.name, family: spec?.family, massing: mass }, baseY, faces, groundAt, preferred,
    neighborAt && ((x, z, y) => neighborAt(x, z, y, b.id)));
  for (const door of entrances) addSitedEntranceDoor(roofs, door, spec?.family);
  const key = facadeKey(spec?.wall ?? "brick_red", spec?.trim ?? "limestone", spec?.family);
  const solidColumn = spec?.wall.startsWith("var_") ? (o: FacadeOpening) => blankColumn(o.x, o.z) : undefined;
  const facade = { solidColumn, blocked: solidColumn, groundAt, foundation: [...wallPalette(key.wall).base, 1], window: CONFIG.facadeStyles.window[key.style], entrances,
    textureMeters: masonryTexture(key.wall),
    wallsFor: (wall: string) => {
      const alt = facadeKey(wall, spec?.trim ?? "limestone", spec?.family);
      return { data: wallsFor?.(alt) ?? walls, textureMeters: masonryTexture(alt.wall), window: CONFIG.facadeStyles.window[alt.style] };
    } };
  if (mass && spec) {
    // Greek Row sidewalk approaches are unioned with the public paths at terrain height.
    const shell = spec.recipe?.startsWith("greek-") ? rowShell(mass) : mass;
    addMassing(walls, roofs, shell, baseY, spec.floorHeight, earcut, heightAt, facade);
    // An elevation fit replaces the shell. The configured columns still belong in front of it.
    const portico = spec.lidarMassing && spec.parts?.includes("P11");
    if (portico || (spec.lidarMassing && spec.parts?.includes("P10"))) {
      const plan = planGable(b.footprint);
      if (plan && plan.rectangularity > 0.6) addColonnade(roofs, plan, baseY, b.height, K.white, K.stone, !!portico);
    }
    if (shellHeight === undefined) return entrances;
  }
  const floors = Math.max(1, Math.round((eaveY - baseY) / (spec?.floorHeight ?? F.floorHeight)));
  const floorH = clamp((eaveY - baseY) / floors, F.minFloor, F.maxFloor);
  const openings = entrances.map(doorOpening);
  const banded = !mass && (spec?.parts?.includes("P05") || spec?.parts?.includes("P06"));
  const surface = { ...facade, start: baseY, bottom, top: eaveY, floors, bayWidth: spec?.bayWidth ?? F.bayWidth,
    groundWindows: spec?.groundWall ? facade.wallsFor(spec.groundWall).data : undefined,
    recordWindow: banded ? (opening: FacadeOpening) => openings.push(opening) : undefined };
  if (!mass && spec?.parts?.includes("P05")) surface.groundAt = (x, z) => Math.max(groundAt(x, z), baseY + K.plinthH);
  addSitedWalls(walls, roofs, b.footprint, surface);
  b.holes?.forEach((h) => addSitedWalls(walls, roofs, h, { ...surface, hole: true }));
  if (gable && plan && spec?.roof === "hip") addHipRoof(roofs, plan, eaveY, ridge, F.roofSlate);
  else if (gable && plan) addGableRoof(roofs, plan, eaveY, ridge, F.roofSlate);
  else addFlatRoof(roofs, b.footprint, b.holes ?? [], eaveY, F.roofFlat, earcut);
  if (shellHeight === undefined) addParts(roofs, b, spec?.parts ?? [], { baseY, topY, eaveY, floorH, gable }, entrances[0], openings);
  return entrances;
}

/** Lightweight extruded wall + plain roof hull for shadow casting without trim, mullions, tiles, or dormers. */
export function appendBuildingShadow(shadow: MeshData, b: BuildingJson, spec: SpecJson | undefined, heightAt: HeightAt): void {
  const baseY = buildingBase(b.footprint, heightAt).baseY;
  const mass = spec?.massing;
  const skirt = CONFIG.terrain.buildingSkirt;
  const span = 999; // one quad per wall edge instead of per-bay/per-floor subdivisions
  if (mass) {
    for (const v of mass.volumes) {
      if (v.openCrown) continue;
      const ring = volumeRing(mass.grid, v);
      const bottom = baseY + (v.y0 ?? -skirt);
      const eaveY = baseY + v.eave;
      const slope = volumeWallSlope(mass.grid, v);
      addWalls(shadow, ring, bottom, eaveY, span, span, false, { slope });
      if (v.roof === "gable") addGableRoof(shadow, volumePlan(mass.grid, v), eaveY, v.ridge ?? 4, F.roofFlat);
      else if (v.roof === "hip") addHipRoof(shadow, volumePlan(mass.grid, v), eaveY, v.ridge ?? 4, F.roofFlat);
      else addFlatRoof(shadow, ring, [], eaveY, F.roofFlat, earcut, slope);
    }
    // Without a cast shadow a lawn sculpture looks like it floats.
    for (const sculpture of mass.sculptures ?? []) addSculpture(shadow, mass.grid, sculpture, heightAt);
    if (mass.shellHeight === undefined) return;
  }
  const shellHeight = mass?.shellHeight;
  const topY = baseY + (shellHeight ?? Math.max(b.height, CONFIG.entrances.siting.minimumShellHeight));
  const obb = planGable(b.footprint);
  const plan = shellHeight === undefined && spec && spec.roof !== "flat" ? obb : null;
  const ridge = plan ? Math.min(F.ridgeFrac * 2 * plan.halfAcross, F.ridgeMax) : 0;
  const gable = plan !== null && plan.rectangularity >= F.gableMinRect && !spec?.parts?.includes("P21") && b.height > ridge + F.ridgeMinHeight && !b.holes?.length;
  const eaveY = gable ? topY - ridge : topY;
  const bottom = baseY - skirt;
  addWalls(shadow, b.footprint, bottom, eaveY, span, span);
  b.holes?.forEach((h) => addWalls(shadow, h, bottom, eaveY, span, span, true));
  if (gable && plan && spec?.roof === "hip") addHipRoof(shadow, plan, eaveY, ridge, F.roofFlat);
  else if (gable && plan) addGableRoof(shadow, plan, eaveY, ridge, F.roofFlat);
  else addFlatRoof(shadow, b.footprint, b.holes ?? [], eaveY, F.roofFlat, earcut);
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
  v.positions = d.positions; v.normals = d.normals; v.uvs = d.uvs; v.indices = d.indices;
  if (d.colors.length) v.colors = d.colors;
  v.applyToMesh(m);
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
  destroy(x: number, z: number, radius: number): BlastedBuilding[];
  beginRestore(animate: boolean): RisingBuildings | null;
  openGround(x: number, z: number): boolean;
}

export async function loadBuildingChunks(scene: Scene, heightAt: HeightAt, onData?: (b: BuildingJson[]) => void,
  onEntrances?: (chunk: string, entrances: BuildingEntrance[]) => void,
  onWalkability?: (blocked: NeighborAt, surfaces: HeightAt, seats: FurnitureSeat[]) => void, sharedSpecs?: Promise<Map<string, SpecJson>>, maxWindowLights: number = CONFIG.night.windows.count): Promise<DestructibleBuildings | null> {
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
  const ver = `${fnv1a(rawBuildings)}-${fnv1a(JSON.stringify([...specs.values()]))}-${heightAt(0, 0).toFixed(2)}-${heightAt(-200, 200).toFixed(2)}-${CONFIG.facade.flat ? 1 : 0}-s10`;
  const chunkCache = new BuildingChunkCache();
  const cachedChunks = await chunkCache.loadAll(ver);
  const destroyed = new Set<string>();
  const allShells = entranceObstacles(data, specs, heightAt);
  let neighborAt = allShells;
  function refreshWalkability(): void {
  const remaining = data.filter((b) => !destroyed.has(b.id));
  neighborAt = entranceObstacles(remaining, specs, heightAt);
  onWalkability?.(neighborAt, buildingWalkSurfaces(remaining, specs, heightAt), remaining.flatMap((b) => {
    const mass = specs.get(b.id)?.massing;
    return mass ? massingSeats(mass, buildingBase(b.footprint, heightAt).baseY, heightAt) : [];
  }));
  }
  refreshWalkability();
  const facades = new FacadeMaterials(scene);
  const glassMat = architecturalGlass(scene);
  const roofMat = new StandardMaterial("roofs", scene);
  roofMat.specularColor = new Color3(0, 0, 0);
  const detailMat = new StandardMaterial("roofDetail", scene); // window glass, tiles and trim: the pane texture repeats over the glass, everything else samples its white corner
  roofMat.maxSimultaneousLights = detailMat.maxSimultaneousLights = 2 + CONFIG.lamps.local.count + CONFIG.night.windows.count;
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
  const windowChunks = new Map<string, ReturnType<typeof windowEmitters>>();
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
    load: (cx, cz) => { for (const _ of steps(cx, cz)); },
    loadSteps: (cx, cz) => steps(cx, cz),
    unload: (cx, cz) => {
      const k = chunkKey(cx, cz);
      meshes.get(k)?.forEach((m) => m.dispose()); // geometry only, shared materials stay
      meshes.delete(k);
      windowChunks.delete(k);
      onEntrances?.(k, []);
    },
  };
  // One yield per building so a dense chunk can be built over several frames, or load straight from IndexedDB cache.
  function* steps(cx: number, cz: number, replace = false): Generator<void> {
      const k = chunkKey(cx, cz);
      const list = groups.get(k);
      if (!list || (!replace && meshes.has(k))) return;
      const started = revision;
      const altered = list.some((b) => destroyed.has(b.id));
      let built = altered ? undefined : cachedChunks.get(k);
      if (!built) {
        const walls = new Map<string, { key: FacadeKey; data: MeshData }>();
        const roofs = emptyMesh();
        const shadowHull = emptyMesh();
        const entrances: BuildingEntrance[] = [];
        const signs: PlacedSign[] = [];
        for (const b of list) {
          if (destroyed.has(b.id)) continue;
          const spec = specs.get(b.id);
          if (spec?.massing?.signs?.length) {
            const baseY = buildingBase(b.footprint, heightAt).baseY;
            for (const sign of spec.massing.signs) signs.push({ grid: spec.massing.grid, baseY, sign });
          }
          const key = facadeKey(spec?.wall ?? "brick_red", spec?.trim ?? "limestone", spec?.family);
          const id = facadeId(key);
          let w = walls.get(id);
          if (!w) walls.set(id, (w = { key, data: emptyMesh() }));
          const altWalls = (ak: FacadeKey): MeshData => {
            const altId = facadeId(ak);
            let a = walls.get(altId);
            if (!a) walls.set(altId, (a = { key: ak, data: emptyMesh() }));
            return a.data;
          };
          entrances.push(...appendBuildingGeometry(w.data, roofs, b, spec, heightAt, neighborAt, altWalls));
          appendBuildingShadow(shadowHull, b, spec, heightAt);
          if (!replace) yield;
          if (started !== revision) { yield* steps(cx, cz, replace); return; }
        }
        const casters = mergeShadowData([shadowHull]);
        built = {
          walls: [...walls.entries()].filter(([, w]) => w.data.indices.length > 0).map(([id, w]) => ({ id, key: w.key, mesh: packMesh(w.data) })),
          roofs: packMesh(roofs),
          lamps: roofs.lamps?.indices.length ? packMesh(roofs.lamps) : undefined,
          glass: roofs.glass?.indices.length ? packMesh(roofs.glass) : undefined,
          roofDetail: roofs.detail?.indices.length ? packMesh(roofs.detail) : null,
          roofAccent: roofs.accent?.indices.length ? packMesh(roofs.accent) : null,
          signs,
          casters: casters.indices.length ? { positions: new Float32Array(casters.positions), normals: new Float32Array(casters.normals), indices: new Uint32Array(casters.indices) } : null,
          entrances,
        } satisfies CachedBuildingChunk;
        if (!altered) { cachedChunks.set(k, built); void chunkCache.put(ver, k, built); }
      }
      const made: Mesh[] = [];
      for (const w of built.walls) {
        const m = toMesh(`buildings_${cx}_${cz}_${w.id}`, w.mesh, scene);
        m.material = facades.get(w.key);
        made.push(m, collisionTwin(m, cx, cz));
      }
      const r = toMesh(`buildings_${cx}_${cz}_roof`, built.roofs, scene);
      r.material = roofMat;
      made.push(r);
      made.push(collisionTwin(r, cx, cz));
      if (built.roofDetail) { // roof tiles are drawn only: ray tests and collisions use the plain roof planes under them
        const t = toMesh(`buildings_${cx}_${cz}_roofdetail`, built.roofDetail, scene);
        t.material = detailMat;
        t.checkCollisions = false;
        t.isPickable = false;
        t.metadata = { ...t.metadata, detailChunk: { cx, cz } };
        made.push(t);
      }
      if (built.glass) {
        const panes = toMesh(`buildings_${cx}_${cz}_glass`, built.glass, scene);
        panes.material = glassMat;
        panes.hasVertexAlpha = true;
        made.push(panes, collisionTwin(panes, cx, cz));
      }
      if (built.lamps) {
        const lamps = toMesh(`buildings_${cx}_${cz}_lamps`, built.lamps, scene);
        lamps.material = lampMat;
        lamps.isPickable = false;
        lamps.checkCollisions = false;
        made.push(lamps);
      }
      if (built.roofAccent) {
        const accent = toMesh(`buildings_${cx}_${cz}_towerStone`, built.roofAccent, scene);
        accent.material = towerAccentMat;
        accent.checkCollisions = false;
        accent.isPickable = false;
        made.push(accent);
      }
      const ao = chunkContactAo(scene, `contactAo_${cx}_${cz}`, list.filter((b) => !destroyed.has(b.id)).map((b) => b.footprint), heightAt);
      if (ao) made.push(ao);
      const signsMesh = buildChunkSignsMesh(scene, `buildings_${cx}_${cz}_signs`, built.signs);
      if (signsMesh) made.push(signsMesh);
      if (built.casters) {
        const proxy = new Mesh(`buildingShadow_${cx}_${cz}`, scene);
        Object.assign(new VertexData(), built.casters).applyToMesh(proxy);
        proxy.layerMask = 0; // Only the explicit shadow render list can see this mesh.
        proxy.isPickable = false;
        made.push(proxy);
      }
      for (const m of made) m.freezeWorldMatrix(); // static: skip the per-frame transform update
      meshes.get(k)?.forEach((m) => m.dispose());
      meshes.set(k, made);
      windowChunks.set(k, [
        ...(built.roofDetail ? windowEmitters(built.roofDetail) : []),
        ...built.walls.flatMap((wall) => windowEmitters(wall.mesh, wall.key)),
      ]);
      onEntrances?.(k, built.entrances);
  }
}
