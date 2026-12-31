import { isHyper } from "./hyperMaterial";
import { COMMONS_LAMPS } from "../../shared/commonsGrounds";
import { COMMONS_WALK_KINDS, commonsWayGap, inCommons, onCommonsPaving } from "../props/commonsClear";
import { worldJson } from "../core/worldJson";
import { fetchSpecSummary } from "./specRegionStore";
import { greekWalkTest } from "../props/greekRow";
import { roadTest } from "../props/roadSurface";
import { inTreeClearing } from "../props/treeClearings";
import { isPeabodyBridgeWay } from "./peabodyBridgeLayout";
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, type Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet, propFar } from "../props/instanceSet";
import { cornerLamps, inCornerClearing } from "../../shared/midtownCorner";
import { lampPoints, type LampPoint } from "../props/lampPoints";
import { lakeOut } from "./lake";
import type { PathJson } from "./paths";
import { rackHoops } from "./siteProps";
import { NO_PROPS, type SiteProps } from "./sitePropsData";
import { makeGroundTest } from "../props/streetProps";
import { groundUse } from "../props/placement";
import { fittedTerracePaths } from "./paths";
import type { Pt } from "./pathsGeometry";
import { besideWalks, NO_WALKS, outlines, type Walks } from "./walkShapes";
import { poolAlpha } from "./nightMath";
import { bakeLampLightMap, bakeLampPoolMap, createLampLightTexture, createLampPoolTexture, isCharacterLampMaterial, isLampPoolMaterial, isLampSurfaceMaterial, LampLightPlugin, LampPoolPlugin, type LampPoolState } from "./lampPoolMap";
import type { Colliders } from "../props/colliders";
import { downtown } from "../../shared/broadway/frame";
import { broadwayLamps } from "../../shared/broadway/street";
import { inPlayZone } from "../../shared/playZone";
import { gridPoint, toGrid } from "../../shared/grid";
import { lanternMesh } from "./lanternGeometry";
import { ROTHSCHILD_COURT_LAMPS } from "../../shared/rothschildFit";
import { KISSAM_FRONT_LAMPS, inKissamFront } from "../../shared/kissamFrontFit";

const L = CONFIG.lamps, N = CONFIG.night;
type HeightAt = (x: number, z: number) => number;

function paint(m: Mesh, [r, g, b]: readonly [number, number, number]): Mesh {
  const c: number[] = [];
  for (let i = 0; i < m.getTotalVertices(); i++) c.push(r, g, b, 1);
  m.setVerticesData(VertexBuffer.ColorKind, c);
  return m;
}

// Unit lamp: pole of height 1 and a head on top. Poles are dark metal, heads are a separate set so only they glow at night.
function levels(scene: Scene, kind: "pole" | "head"): Mesh[] {
  const make = (tess: number) => {
    const parts: Mesh[] = [];
    const cyl = (h: number, dt: number, db: number, y: number, c: readonly [number, number, number]) => {
      const m = MeshBuilder.CreateCylinder("c", { height: h, diameterTop: dt, diameterBottom: db, tessellation: tess }, scene);
      m.position.y = y; m.bakeCurrentTransformIntoVertices();
      parts.push(paint(m, c));
    };
    const iron = [0.12, 0.13, 0.14] as const, dark = [0.08, 0.08, 0.09] as const;
    if (kind === "pole") {
      cyl(0.04, 0.05, 0.06, 0.02, dark); // plinth
      cyl(0.12, 0.026, 0.05, 0.1, iron); // flared base
      cyl(0.02, 0.034, 0.034, 0.17, dark); // base collar
      cyl(0.64, 0.016, 0.024, 0.5, iron); // shaft
      cyl(0.015, 0.03, 0.03, 0.6, dark); // mid ring
      cyl(0.03, 0.03, 0.045, 0.835, dark); // socket the globe sits in
      cyl(0.012, 0.05, 0.05, 0.855, dark); // collar ring under the globe
    } else {
      const globe = MeshBuilder.CreateSphere("h", { diameter: 0.13, segments: tess > 5 ? 10 : 4 }, scene);
      globe.position.y = L.globeHeight; globe.bakeCurrentTransformIntoVertices(); // Vanderbilt style round globe
      parts.push(paint(globe, [1, 0.95, 0.8]));
    }
    return Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  };
  const a = make(8), b = make(4);
  a.name = `lamp_${kind}_0`; b.name = `lamp_${kind}_1`;
  return [a, b];
}

/** Rock garden lantern posts as near and far meshes, one unit tall like the globe lamps. */
function lanternLevels(scene: Scene, part: "post" | "lens"): Mesh[] {
  return [false, true].map((coarse, i) => {
    const mesh = new Mesh(`lamp_lantern_${part}_${i}`, scene), data = lanternMesh(part, coarse), verts = new VertexData();
    verts.positions = data.positions;
    verts.normals = data.normals;
    verts.colors = data.colors;
    verts.indices = data.indices;
    verts.applyToMesh(mesh);
    return mesh;
  });
}

/** Inside the rock garden, where only its own lantern posts stand. */
export function inLanternGarden(x: number, z: number): boolean {
  const { grid, clear } = L.lantern, [u, w] = toGrid(grid, x, z);
  return u > clear.u[0] && u < clear.u[1] && w > clear.w[0] && w < clear.w[1];
}

/** Lamp positions for every qualifying path (pure given the data). */
export function allLamps(paths: readonly PathJson[]): LampPoint[] {
  const out: LampPoint[] = [];
  paths.forEach((p, i) => {
    if (p.area || isPeabodyBridgeWay(p.id) || !L.kinds.includes(p.kind)) return;
    out.push(...lampPoints(p.points, L.spacing, p.width / 2 + L.sideGap, i % 2 === 0));
  });
  return out;
}

/** Where the lamps along the walks stand, clear of everything. On its own so that its ground lookups are gone once it returns. */
function globeSpots(paths: readonly PathJson[], walks: Walks, buildings: readonly { id: string; footprint: Pt[] }[], specs: Parameters<typeof groundUse>[0]["fits"], benches: readonly { x: number; z: number }[], props: SiteProps["props"]): { x: number; z: number; height: number }[] {
  const lampR = CONFIG.colliders.lampR;
  const use = groundUse({ buildings, fits: specs, ways: [...paths.flatMap(fittedTerracePaths), ...outlines(walks)] });
  const onGrass = (x: number, z: number, r: number = lampR): boolean => use(x, z) === null && use(x, z, r) === null;
  const open = makeGroundTest(buildings.map((b) => b.footprint), paths.flatMap(fittedTerracePaths), lampR).free;
  const furniture = [...benches, ...props.flatMap((p) => p.kind === "rack" ? rackHoops(p) : [p])]; // real things, where the lamps along a walk are only guessed
  const onRoad = roadTest(paths.filter((q) => q.kind === "road" && !q.area));
  const onWalk = greekWalkTest(paths);
  const commonsGap = commonsWayGap(paths, COMMONS_WALK_KINDS); // where walks meet, one walk's lamps can land on another
  return [
    ...besideWalks(allLamps(paths), (x, z, r = lampR) => !onGrass(x, z, r), (x, z) => open(x, z) && onGrass(x, z), lampR, L.maxShift).filter((l) => onGrass(l.x, l.z) && !onRoad(l.x, l.z, lampR + 0.2) && lakeOut(l.x, l.z) === 0 && !inKissamFront(l.x, l.z) && !inTreeClearing(l.x, l.z) && !inCornerClearing(l.x, l.z) && !onCommonsPaving(l.x, l.z) && !furniture.some((f) => Math.hypot(f.x - l.x, f.z - l.z) < L.furnitureGap) && !(inCommons(l.x, l.z) && commonsGap(l.x, l.z) < lampR)).map((l) => ({ ...l, height: L.height })),
    ...COMMONS_LAMPS.map(([x, z]) => ({ x, z, height: L.height })),
    ...cornerLamps().map((l) => ({ ...l, height: L.height })),
    ...KISSAM_FRONT_LAMPS.map((l) => ({ ...l, height: L.height })),
    ...ROTHSCHILD_COURT_LAMPS.map((l) => ({ ...l, height: L.rothschildHeight })),
    ...L.planted.map(([grid, u, w]) => { const [x, z] = gridPoint(grid, u, w); return { x, z, height: L.height }; }),
  ].filter((l) => inPlayZone(l.x, l.z) && !onWalk(l.x, l.z, CONFIG.colliders.lampR) && !inLanternGarden(l.x, l.z));
}

export async function loadLamps(scene: Scene, heightAt: HeightAt = () => 0, colliders?: Colliders, outdoors = () => true, player?: () => Vector3, surfaceLights = true, poolMapSize = 2048, at?: () => Vector3): Promise<{ system: System; sets: InstanceSet[]; glow: StandardMaterial } | null> {
  let paths: PathJson[];
  try {
    paths = await worldJson("paths.json");
  } catch {
    return null; // paths.json is optional, no lamps without it
  }
  const walks = await worldJson<Walks>("walks.json").catch(() => NO_WALKS), buildings = await worldJson<{ id: string; footprint: Pt[] }[]>("buildings.json").catch(() => []);
  const specs = await fetchSpecSummary();
  const [{ benches }, { props }] = await Promise.all([worldJson<{ benches: { x: number; z: number }[] }>("trees.json").catch(() => ({ benches: [] })), worldJson<SiteProps>("props.json").catch(() => NO_PROPS)]);
  const globes = globeSpots(paths, walks, buildings, specs, benches, props);
  const lanterns = L.lantern.at.map(([u, w, raise]) => { const [x, z] = gridPoint(L.lantern.grid, u, w); return { x, z, height: L.lantern.height, raise }; });
  const lamps = [...globes.map((l) => ({ ...l, raise: 0 })), ...lanterns]; // the ground pools and the shared night lights treat both alike
  if (!lamps.length) return null;
  for (const l of lamps) colliders?.add({ x: l.x, z: l.z, r: CONFIG.colliders.lampR, y0: heightAt(l.x, l.z), h: l.height + l.raise });
  const m = new Float32Array(lamps.length * 16);
  lamps.forEach((l, i) => writeMatrix(m, i, l.x, heightAt(l.x, l.z) + l.raise, l.z, 0, l.height, l.height, l.height));
  const colors = new Float32Array(lamps.length * 4).fill(1);
  const opts = { farDist: propFar(scene, L.lodFar), nearRadius: CONFIG.props.nearRadius, cosHalf: CONFIG.props.cosHalf, refillSec: CONFIG.props.refillSec };

  const poleMat = new StandardMaterial("lampPole", scene);
  poleMat.specularColor = Color3.Black();
  const glow = new StandardMaterial("lampGlow", scene);
  glow.specularColor = Color3.Black();
  glow.emissiveColor = Color3.Black(); // Lighting raises this after dark
  glow.metadata = { glow: [...L.glow] };
  const poles = levels(scene, "pole"), heads = levels(scene, "head");
  poles.forEach((p) => (p.material = poleMat));
  heads.forEach((h) => (h.material = glow));
  // World-space ground lightmap projected onto terrain and paths so pools follow slopes smoothly with no flat-disc clipping.
  const poolState: LampPoolState = { alpha: 0, light: 0, feet: [0, 0, 0, 0] };
  // Campus and Lower Broadway each get their own pair of maps, and the one the player stands in is bound.
  const strip = broadwayLamps().map((l) => ({ ...l, y: heightAt(l.x, l.z) + CONFIG.broadway.street.lampLight })), districts = [lamps.map((l) => ({ x: l.x, y: heightAt(l.x, l.z) + l.height * L.globeHeight, z: l.z })), strip].filter((d) => d.length > 0);
  const here = (): number => (at && downtown(at().x) ? districts.length - 1 : 0);
  const pools = districts.flatMap((d) => { const map = bakeLampPoolMap(d, N.poolRadius, N.poolFalloff, poolMapSize); return map ? [{ map, tex: createLampPoolTexture(scene, map) }] : []; });
  // Walls, roofs and trees take their lamp light from a second map of every lamp, so it never depends on where the camera looks.
  const lights = surfaceLights ? districts.flatMap((d) => { const map = bakeLampLightMap(d, L.local.range, L.local.mapSize); return map ? [{ map, tex: createLampLightTexture(scene, map) }] : []; }) : [];
  let poolObserver: ReturnType<typeof scene.onNewMaterialAddedObservable.add> = null;
  if (pools.length) {
    const attached = new Set<StandardMaterial>();
    const attach = (mat: unknown): void => {
      if (!(mat instanceof StandardMaterial) || attached.has(mat)) return;
      if (lights.length && (isLampSurfaceMaterial(mat.name) || isHyper(scene))) { // Hyper lights everything from the lamps, not only walls and trees
        attached.add(mat);
        new LampLightPlugin(mat, lights, here, poolState);
      }
      if (isHyper(scene) && !isLampPoolMaterial(mat.name)) return;
      if (isLampPoolMaterial(mat.name)) {
        attached.add(mat);
        new LampPoolPlugin(mat, pools, here, N.poolColor, poolState, "ground");
      } else if (isCharacterLampMaterial(mat.name)) {
        attached.add(mat);
        new LampPoolPlugin(mat, pools, here, N.poolColor, poolState, "character");
      }
    };
    for (const mat of scene.materials) attach(mat);
    poolObserver = scene.onNewMaterialAddedObservable.add(attach);
  }

  // Views of the shared matrices, so a post knocked out by a meteor also drops its light.
  const split = globes.length * 16, tint = globes.length * 4;
  const makeSets = (posts: Mesh[], tops: Mesh[], matrices: Float32Array, tints: Float32Array, farDist: readonly number[]): InstanceSet[] => [
    new InstanceSet(scene, posts, matrices, tints, { ...opts, farDist, breakup: { level: 1, span: CONFIG.meteor.poleBreakSpan } }),
    new InstanceSet(scene, tops, matrices.slice(), tints, { ...opts, farDist, breakup: { level: 1, span: Infinity } }),
  ];
  const posts = lanternLevels(scene, "post"), lenses = lanternLevels(scene, "lens");
  posts.forEach((p) => (p.material = poleMat));
  lenses.forEach((p) => (p.material = glow));
  const sets = [
    ...makeSets(poles, heads, m.subarray(0, split), colors.subarray(0, tint), propFar(scene, L.lodFar)),
    ...makeSets(posts, lenses, m.subarray(split), colors.subarray(tint), propFar(scene, L.lantern.lodFar)),
  ];
  const update = (dt: number): void => {
    sets.forEach((s) => s.update(dt));
    const out = outdoors();
    poolState.alpha = out ? poolAlpha(glow.emissiveColor.r, L.glow[0]) : 0;
    const p = player?.();
    if (p) poolState.feet = [p.x, p.y - CONFIG.student.height / 2, p.z, out ? CONFIG.shadowFx.feet.strength : 0];
    poolState.light = out ? glow.emissiveColor.r / L.glow[0] : 0;
  };
  return { sets, system: { update, dispose: () => { sets.forEach((s) => s.dispose()); if (poolObserver) scene.onNewMaterialAddedObservable.remove(poolObserver); for (const m of [...pools, ...lights]) m.tex.dispose(); } }, glow };
}
