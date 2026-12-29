import earcut from "earcut";
import { chunkOf } from "../../shared/coords";
import { CHUNK_SIZE } from "../../shared/world";
import { CONFIG } from "../core/config";
import { buildingBase, type HeightAt } from "./buildingBase";
import { type PlacedSign } from "./buildingSigns";
import { addFlatRoof, addGableRoof, addWalls, emptyMesh, planGable, signedArea, type MeshData, type WallFinish } from "./buildingGeometry";
import { addChimney, addClockTower, addColonnade, addDomeOnDrum, addMechanical, addParapet, addPlinthAndBands } from "./buildingParts";
import { addBellTower, addEntranceStair, addGothicTower, addMansard, addPorch, stairProfile } from "./buildingParts2";
import { addEntranceCanopy, addLoadingDock, addSitedEntranceDoor, addSteeple, doorPlan } from "./buildingParts3";
import type { Massing, RoofTone } from "../../shared/buildingSpecs";
import { addSculpture, addTube } from "./buildingSculpture";
import { addHipRoof, massingSteps, type FeatureWindowRejection, volumePlan, volumeRing, volumeWallSlope } from "./buildingMassing";
import { noteDrawn } from "./doorLeaves";
import { entranceApproach, entranceWallContains, planBuildingEntrances, type BuildingEntrance, type EntranceWall } from "./buildingEntrances";
import { addSitedWalls, facadeGround } from "./buildingFacadeGrade";
import { doorOpening, type FacadeOpening } from "./buildingFacadeOpenings";
import { packMesh, type CachedBuildingChunk, type PackedMesh } from "./chunkCache";
import { coarseMesh } from "./meshCoarse";
import { addBronzeTree } from "./bronzeTree";
import { facadeId, facadeKey, isUniformBrick, masonryTexture, wallPalette, type FacadeKey } from "./facadeKeys";
import { separateCoplanar } from "./coplanarFix";
import { cutLevels, levelTiles, packPlain } from "./levelTiles";
import { addFarFields } from "./farFields";
import { blankColumn } from "../../shared/facadeVariety";

export interface BuildingJson { id: string; name?: string; footprint: [number, number][]; holes?: [number, number][][]; height: number }
/** A packed mesh with its close corners merged, or undefined when that saves too little to be worth a second copy. */
function distantMesh(m: PackedMesh): PackedMesh | undefined {
  const parts = [[m.positions, 3], [m.normals, 4], [m.uvs, 2], [m.colors, 4]] as const, far = coarseMesh(parts, m.indices, CONFIG.meshCoarse.buildings.sizeM);
  if (!far) return undefined;
  const [positions, normals, uvs, colors] = far.parts.map(([data]) => data);
  return { positions, normals, uvs, colors, indices: new Uint32Array(far.index) } as PackedMesh; // coarseMesh keeps the array types it was given
}

// Terrain-level walks and paving belong to surfaceLayout. Raised landings and ramps retain their fitted elevations.
function rowShell(mass: Massing): Massing {
  const concrete = <T extends { tone?: string }>(part: T) =>
    part.tone === "paving" ? { ...part, tone: "rowConcrete" as const } : part;
  return { ...mass, ramps: mass.ramps?.map(concrete), slabs: mass.slabs?.map(concrete),
    stairs: mass.stairs?.map(concrete), pathRamps: mass.pathRamps?.map(concrete),
    pavements: mass.pavements?.map(p => p.foundation && !p.finish ? concrete(p) : p) };
}

export interface SpecJson { id: string; recipe?: string; family?: string; wall: string; trim: string; roof: string; roofTone?: RoofTone; floorHeight: number; parts?: string[]; massing?: Massing; lidarMassing?: true; groundWall?: string; bayWidth?: number }

const F = CONFIG.facade;
const K = CONFIG.landmarkParts;
const K2 = CONFIG.landmarkParts2;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export type NeighborAt = (x: number, z: number, y: number, except?: string) => boolean;

function massEntranceWalls(mass: Massing | undefined, baseY: number): EntranceWall[] {
  return mass?.volumes.filter((v) => !v.crown && !v.openCrown).map((v) => ({
    ring: volumeRing(mass.grid, v), foot: baseY + (v.y0 ?? -CONFIG.terrain.buildingSkirt), top: baseY + v.eave, slope: volumeWallSlope(mass.grid, v),
  })) ?? [];
}

/** Index neighboring shells by occupied chunks so doors avoid party walls and overlapping wings. */
export function entranceObstacles(data: readonly BuildingJson[], specs: ReadonlyMap<string, SpecJson>, heightAt: HeightAt): NeighborAt {
  const chunks = new Map<number, { id: string; wall: EntranceWall; x0: number; x1: number; z0: number; z1: number }[]>();
  const key = (cx: number, cz: number): number => cx * 4096 + cz;
  for (const b of data) {
    const baseY = buildingBase(b.footprint, heightAt).baseY;
    const mass = specs.get(b.id)?.massing;
    const shells = massEntranceWalls(mass, baseY);
    if (!mass || mass.shellHeight !== undefined) shells.push({ ring: b.footprint, holes: b.holes,
      foot: baseY - CONFIG.terrain.buildingSkirt, top: baseY + (mass?.shellHeight ?? Math.max(b.height, CONFIG.entrances.siting.minimumShellHeight)) });
    for (const wall of shells) {
      const xs = wall.ring.map(([x]) => x), zs = wall.ring.map(([, z]) => z);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), entry = { id: b.id, wall, x0, x1, z0, z1 };
      const lo = chunkOf({ x: x0, z: z0 }), hi = chunkOf({ x: x1, z: z1 });
      for (let cx = lo.cx; cx <= hi.cx; cx++) for (let cz = lo.cz; cz <= hi.cz; cz++) {
        const k = key(cx, cz);
        if (!chunks.has(k)) chunks.set(k, []);
        chunks.get(k)!.push(entry);
      }
    }
  }
  // Everyone who walks asks this every frame, so it makes no garbage.
  return (x, z, y, except) => {
    const near = chunks.get(key(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)));
    if (near) for (let i = 0; i < near.length; i++) {
      const e = near[i]!;
      if (x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1 && e.id !== except && entranceWallContains(e.wall, x, z, y)) return true;
    }
    return false;
  };
}

interface Heights { baseY: number; topY: number; eaveY: number; floorH: number; gable: boolean }

// Landmark-style parts, driven by the spec's part ids. They share the roof mesh (vertex colored), so they cost no draw calls.
function addParts(m: MeshData, b: BuildingJson, parts: readonly string[], h: Heights, entrance: BuildingEntrance | undefined, openings: readonly FacadeOpening[], masonry?: WallFinish): void {
  const has = (p: string) => parts.includes(p);
  const obb = planGable(b.footprint);
  if (has("P05") || has("P06")) addPlinthAndBands(m, b.footprint, h.baseY, h.eaveY, h.floorH, K.stone, has("P05"), has("P06"), openings);
  if (!obb) return;
  if (!h.gable) {
    if (has("P04")) addParapet(m, b.footprint, h.eaveY, K.stone);
    if (has("P21") && obb.rectangularity > 0.6) addMansard(m, obb, h.eaveY, K.slate, K.white);
    if (has("P23")) addGothicTower(m, obb, h.eaveY, K.brick, K.stone, K2.dark, K.slate, masonry);
    if (has("P20")) addClockTower(m, obb, h.eaveY, b.height, K.brick, K.stone, K.white, K.slate, false, masonry);
    if (has("P13")) addDomeOnDrum(m, obb, h.eaveY, K.stone, K.copper);
    if (has("P30") && !has("P20")) addMechanical(m, b.footprint, obb, Math.abs(signedArea(b.footprint)), h.eaveY, b.id, K.mechGray);
  } else {
    if (has("P34")) addChimney(m, obb, h.topY, K.brick, masonry);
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

/** Pale stone and painted trim need contact shade on the faces that look down. */
function shadeTrimUndersides(mesh: MeshData): void {
  const { shade, minBlue, minDown } = K.trimUnderside;
  for (let i = 0, y = 1; i < mesh.colors.length; i += 4, y += 3) {
    if (mesh.normals[y]! >= -minDown) continue;
    const [r, g, b] = [mesh.colors[i]!, mesh.colors[i + 1]!, mesh.colors[i + 2]!];
    if (b < minBlue || r < g || g < b) continue;
    mesh.colors[i] = r * shade;
    mesh.colors[i + 1] = g * shade;
    mesh.colors[i + 2] = b * shade;
  }
}

/** Shared mesh path for streaming and the campus-wide build check. */
export function appendBuildingGeometry(...args: Parameters<typeof buildingSteps>): BuildingEntrance[] {
  const steps = buildingSteps(...args);
  for (;;) {
    const step = steps.next();
    if (step.done) {
      const roofs = args[1];
      for (const layer of [roofs, roofs.detail, roofs.accent, roofs.near, roofs.far]) if (layer) shadeTrimUndersides(layer);
      return step.value;
    }
  }
}

function* buildingSteps(...args: Parameters<typeof shellSteps>): Generator<void, BuildingEntrance[]> {
  const roofs = args[1], layers = (): (MeshData | undefined)[] => [roofs, roofs.detail, roofs.accent], starts = layers().map((m) => m?.indices.length ?? 0);
  const entrances = yield* shellSteps(...args);
  noteDrawn(entrances, layers().map((m) => ({ ...(m ?? emptyMesh()), y: 0 })), starts);
  return entrances;
}

function* shellSteps(walls: MeshData, roofs: MeshData, b: BuildingJson, spec: SpecJson | undefined, heightAt: HeightAt, neighborAt?: NeighborAt, wallsFor?: (key: FacadeKey) => MeshData, rejected?: (reason: FeatureWindowRejection) => void, observeWindow?: (opening: FacadeOpening) => void): Generator<void, BuildingEntrance[]> {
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
  for (const door of entrances) { door.family = spec?.family; addSitedEntranceDoor(roofs, door, spec?.family); }
  const key = facadeKey(spec?.wall ?? "brick_red", spec?.trim ?? "limestone", spec?.family);
  const solidColumn = spec?.wall.startsWith("var_") ? (o: FacadeOpening) => blankColumn(o.x, o.z) : undefined;
  // Blank panels need the same wall tile without a window. Share it by
  // material across the chunk, including per-volume and ground-floor overrides.
  const blankFor = wallsFor && ((wall?: string) => {
    const source = wall ? facadeKey(wall, spec?.trim ?? "limestone", spec?.family) : key;
    return wallsFor({ ...source, style: "none" });
  });
  const facade = { blankFor, brickWall: isUniformBrick(key.wall), solidColumn, blocked: solidColumn, groundAt, foundation: [...wallPalette(key.wall).base, 1], window: { ...CONFIG.facadeStyles.window[key.style], style: key.style }, entrances,
    textureMeters: masonryTexture(key.wall),
    wallsFor: (wall: string) => {
      const alt = facadeKey(wall, spec?.trim ?? "limestone", spec?.family);
      return { data: wallsFor?.(alt) ?? walls, textureMeters: masonryTexture(alt.wall), window: { ...CONFIG.facadeStyles.window[alt.style], style: alt.style } };
    } };
  if (mass && spec) {
    // Greek Row sidewalk approaches are unioned with the public paths at terrain height.
    const shell = spec.recipe?.startsWith("greek-") ? rowShell(mass) : mass;
    yield* massingSteps(walls, roofs, shell, baseY, spec.floorHeight, earcut, heightAt, facade, rejected, observeWindow);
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
  const upper = blankFor?.();
  const blank = upper && { upper, ground: spec?.groundWall && blankFor ? blankFor(spec.groundWall) : upper };
  const groundWall = spec?.groundWall ? facade.wallsFor(spec.groundWall) : undefined;
  const surface = { ...facade, blank, start: baseY, bottom, top: eaveY, floors, bayWidth: spec?.bayWidth ?? F.bayWidth,
    groundWindows: groundWall?.data,
    recordWindow: banded || observeWindow ? (opening: FacadeOpening, row: number) => {
      if (banded) openings.push(opening);
      const finish = row === 0 && groundWall ? groundWall : facade;
      if (finish.window.w && !finish.textureMeters) observeWindow?.(opening);
    } : undefined };
  if (!mass && spec?.parts?.includes("P05")) surface.groundAt = (x, z) => Math.max(groundAt(x, z), baseY + K.plinthH);
  addSitedWalls(walls, roofs, b.footprint, surface);
  b.holes?.forEach((h) => addSitedWalls(walls, roofs, h, { ...surface, hole: true }));
  const roofTone = spec?.roofTone && CONFIG.massing.tones[spec.roofTone];
  if (gable && plan && spec?.roof === "hip") addHipRoof(roofs, plan, eaveY, ridge, roofTone ?? F.roofSlate);
  else if (gable && plan) addGableRoof(roofs, plan, eaveY, ridge, roofTone ?? F.roofSlate, undefined, upper && {
    data: upper, width: surface.bayWidth, height: (eaveY-baseY)/floors,
  });
  else addFlatRoof(roofs, b.footprint, b.holes ?? [], eaveY, roofTone ?? F.roofFlat, earcut);
  if (shellHeight === undefined && spec?.parts?.length) {
    const brick = spec.parts.some((part) => part === "P20" || part === "P23" || part === "P34") && blankFor?.("brick_kirkland");
    addParts(roofs, b, spec.parts, { baseY, topY, eaveY, floorH, gable }, entrances[0], openings,
      brick ? { data: brick, width: F.bayWidth, height: F.floorHeight, originY: baseY } : undefined);
  }
  return entrances;
}

/** Lightweight extruded wall + plain roof hull for shadow casting without trim, mullions, tiles, or dormers. */
export function appendBuildingShadow(shadow: MeshData, b: BuildingJson, spec: SpecJson | undefined, heightAt: HeightAt): void {
  const baseY = buildingBase(b.footprint, heightAt).baseY;
  const mass = spec?.massing;
  const skirt = CONFIG.terrain.buildingSkirt;
  const key = facadeKey(spec?.wall ?? "brick_red", spec?.trim ?? "limestone", spec?.family);
  const color = [...wallPalette(key.wall).base, 1];
  const span = 999; // one quad per wall edge instead of per-bay/per-floor subdivisions
  if (mass) {
    for (const v of mass.volumes) {
      if (v.openCrown) continue;
      const ring = volumeRing(mass.grid, v);
      const bottom = baseY + (v.y0 ?? -skirt);
      const eaveY = baseY + v.eave;
      const slope = volumeWallSlope(mass.grid, v);
      addWalls(shadow, ring, bottom, eaveY, span, span, false, { slope, color });
      if (v.roof === "gable") addGableRoof(shadow, volumePlan(mass.grid, v), eaveY, v.ridge ?? 4, F.roofFlat);
      else if (v.roof === "hip") addHipRoof(shadow, volumePlan(mass.grid, v), eaveY, v.ridge ?? 4, F.roofFlat);
      else addFlatRoof(shadow, ring, [], eaveY, F.roofFlat, earcut, slope);
    }
    // Without a cast shadow a lawn sculpture looks like it floats.
    for (const sculpture of mass.sculptures ?? []) addSculpture(shadow, mass.grid, sculpture, heightAt);
    for (const tube of mass.tubes ?? []) addTube(shadow, mass.grid, tube, baseY);
    for (const tree of mass.bronzeTrees ?? []) addBronzeTree(shadow, mass.grid, tree, heightAt, shadow);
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
  addWalls(shadow, b.footprint, bottom, eaveY, span, span, false, { color });
  b.holes?.forEach((h) => addWalls(shadow, h, bottom, eaveY, span, span, true, { color }));
  if (gable && plan && spec?.roof === "hip") addHipRoof(shadow, plan, eaveY, ridge, F.roofFlat);
  else if (gable && plan) addGableRoof(shadow, plan, eaveY, ridge, F.roofFlat);
  else addFlatRoof(shadow, b.footprint, b.holes ?? [], eaveY, F.roofFlat, earcut);
}

export function* generateBuildingChunk(list: readonly BuildingJson[], specs: ReadonlyMap<string, SpecJson>,
  heightAt: HeightAt, neighborAt: NeighborAt, lite = false, rejected?: (reason: FeatureWindowRejection) => void,
  observeWindow?: (opening: FacadeOpening) => void): Generator<void, CachedBuildingChunk> {
  const walls = new Map<string, { key: FacadeKey; data: MeshData }>();
  const roofs: MeshData = { ...emptyMesh(), farOnly: lite };
  const shadowHull = emptyMesh(), fields = emptyMesh();
  const entrances: BuildingEntrance[] = [];
  const signs: PlacedSign[] = [];
  for (const b of list) {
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
    entrances.push(...(yield* buildingSteps(w.data, roofs, b, spec, heightAt, neighborAt, altWalls, rejected, observeWindow)));
    appendBuildingShadow(shadowHull, b, spec, heightAt);
    if (spec?.massing) addFarFields(fields, spec.massing, heightAt);
    yield;
  }
  const layers = [...[...walls].map(([id, w]) => ({ mesh: w.data, material: id })),
    ...([["roof", roofs], ["detail", roofs.detail], ["accent", roofs.accent], ["glass", roofs.glass], ["windows", roofs.windows], ["detail", roofs.near]] as const)
      .flatMap(([material, mesh]) => (mesh ? [{ mesh, material }] : []))];
  separateCoplanar(layers);
  for (const layer of [roofs, roofs.detail, roofs.accent, roofs.near, roofs.far]) if (layer) shadeTrimUndersides(layer);
  yield;
  const casters = shadowHull;
  const tiles: NonNullable<CachedBuildingChunk["tiles"]> = [];
  if (roofs.near || roofs.far) for (const { near, far } of levelTiles(roofs, CONFIG.siteLod.tileM)) {
    tiles.push({ near: near && packPlain(near), far: far && packPlain(far) });
    yield;
  }
  const packedWalls: CachedBuildingChunk["walls"] = [];
  for (const [id, w] of walls) {
    if (!w.data.indices.length) continue;
    packedWalls.push({ id, key: w.key, mesh: packMesh(w.data) });
    yield;
  }
  const packedRoofs = packMesh(roofs), roofDetail = roofs.detail?.indices.length ? packMesh(roofs.detail) : null, solid = roofs.solid?.indices.length ? packMesh(roofs.solid) : undefined;
  yield;
  const { tileM, levels } = CONFIG.lite.cut, bare = (m: PackedMesh): PackedMesh => ({ ...m, uvs: new Float32Array(0) }); // only the trim has a texture
  return {
    walls: packedWalls,
    roofs: lite ? { ...bare(packedRoofs), colors: new Uint8Array(0) } : packedRoofs,
    cuts: lite ? { roofs: cutLevels(bare(packedRoofs), tileM, levels), roofDetail: roofDetail ? cutLevels(roofDetail, tileM, levels) : [] } : undefined,
    distant: lite ? { solid: solid && distantMesh(solid) } : { roofs: distantMesh(packedRoofs), roofDetail: roofDetail ? distantMesh(roofDetail) : undefined, solid: solid && distantMesh(solid) },
    lamps: roofs.lamps?.indices.length ? packMesh(roofs.lamps) : undefined,
    glass: roofs.glass?.indices.length ? packMesh(roofs.glass) : undefined,
    windows: roofs.windows?.indices.length ? packMesh(roofs.windows) : undefined,
    solid,
    tiles: tiles.length ? tiles : undefined,
    roofDetail: lite ? null : roofDetail,
    roofAccent: roofs.accent?.indices.length ? packMesh(roofs.accent) : null,
    signs,
    casters: casters.indices.length ? { positions: new Float32Array(casters.positions), normals: new Float32Array(casters.normals), colors: new Float32Array(casters.colors), indices: new Uint32Array(casters.indices) } : null,
    fields: fields.indices.length ? { positions: new Float32Array(fields.positions), normals: new Float32Array(fields.normals), colors: new Float32Array(fields.colors), indices: new Uint32Array(fields.indices) } : undefined,
    entrances,
  } satisfies CachedBuildingChunk;
}
