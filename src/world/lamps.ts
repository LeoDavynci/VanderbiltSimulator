import { greekWalkTest } from "../props/greekRow";
import { roadTest } from "../props/roadSurface";
import { inTreeClearing } from "../props/treeClearings";
import { isPeabodyBridgeWay } from "./peabodyBridgeLayout";
import { Color3, Mesh, MeshBuilder, PointLight, Scene, StandardMaterial, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import { lampPoints, type LampPoint } from "../props/lampPoints";
import type { PathJson } from "./paths";
import { poolAlpha } from "./nightMath";
import { angleFade, clearLightSlots, createLightSlots, edgeFade, stepLightSlots } from "./lightFade";
import { bakeLampPoolMap, createLampPoolTexture, isCharacterLampMaterial, isLampPoolMaterial, LampPoolPlugin, type LampPoolState } from "./lampPoolMap";
import type { Colliders } from "../props/colliders";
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

export function nearestStreetlights(matrices: Float32Array, x: number, z: number, forward?: Pick<Vector3, "x" | "z">): number[] {
  const nearby: { offset: number; score: number }[] = [];
  for (let i = 0; i < matrices.length; i += 16) {
    if (!Number.isFinite(matrices[i + 13]!)) continue;
    const dx = matrices[i + 12]! - x, dz = matrices[i + 14]! - z;
    const distance = Math.hypot(dx, dz);
    if (distance > L.local.selectionRange) continue;
    const facing = forward && distance > 0 ? (dx * forward.x + dz * forward.z) / distance : 0;
    // Do not penalize lamps just behind the camera: their range reaches past the player onto walls ahead.
    const bias = !forward ? 0 : distance <= L.local.rearKeepM ? L.local.viewBias : L.local.viewBias * facing;
    nearby.push({ offset: i, score: distance * (1 - bias) });
  }
  return nearby.sort((a, b) => a.score - b.score).slice(0, L.local.count).map(({ offset }) => offset);
}

export async function loadLamps(scene: Scene, heightAt: HeightAt = () => 0, colliders?: Colliders, outdoors = () => true, maxLights: number = L.local.count, poolMapSize = 2048): Promise<{ system: System; sets: InstanceSet[]; glow: StandardMaterial } | null> {
  let paths: PathJson[];
  try {
    const res = await fetch("/world/paths.json");
    if (!res.ok) throw new Error(String(res.status));
    paths = await res.json();
  } catch {
    return null; // paths.json is optional, no lamps without it
  }
  const onRoad = roadTest(paths.filter((q) => q.kind === "road" && !q.area));
  const onWalk = greekWalkTest(paths);
  const globes = [
    ...allLamps(paths).filter((l) => !onRoad(l.x, l.z, CONFIG.colliders.lampR + 0.2) && !inKissamFront(l.x, l.z) && !inTreeClearing(l.x, l.z)).map((l) => ({ ...l, height: L.height })),
    ...KISSAM_FRONT_LAMPS.map((l) => ({ ...l, height: L.height })),
    ...ROTHSCHILD_COURT_LAMPS.map((l) => ({ ...l, height: L.rothschildHeight })),
    ...L.planted.map(([grid, u, w]) => { const [x, z] = gridPoint(grid, u, w); return { x, z, height: L.height }; }),
  ].filter((l) => inPlayZone(l.x, l.z) && !onWalk(l.x, l.z, CONFIG.colliders.lampR) && !inLanternGarden(l.x, l.z));
  const lanterns = L.lantern.at.map(([u, w, raise]) => { const [x, z] = gridPoint(L.lantern.grid, u, w); return { x, z, height: L.lantern.height, raise }; });
  const lamps = [...globes.map((l) => ({ ...l, raise: 0 })), ...lanterns]; // the ground pools and the shared night lights treat both alike
  if (!lamps.length) return null;
  for (const l of lamps) colliders?.add({ x: l.x, z: l.z, r: CONFIG.colliders.lampR, y0: heightAt(l.x, l.z), h: l.height + l.raise });
  const m = new Float32Array(lamps.length * 16);
  lamps.forEach((l, i) => writeMatrix(m, i, l.x, heightAt(l.x, l.z) + l.raise, l.z, 0, l.height, l.height, l.height));
  const colors = new Float32Array(lamps.length * 4).fill(1);
  const opts = { farDist: L.lodFar, nearRadius: CONFIG.props.nearRadius, cosHalf: CONFIG.props.cosHalf, refillSec: CONFIG.props.refillSec };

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
  const poolState: LampPoolState = { alpha: 0 };
  const poolMap = bakeLampPoolMap(lamps, N.poolRadius, N.poolFalloff, poolMapSize);
  const poolTex = poolMap ? createLampPoolTexture(scene, poolMap) : null;
  let poolObserver: ReturnType<typeof scene.onNewMaterialAddedObservable.add> = null;
  if (poolMap && poolTex) {
    const attached = new Set<StandardMaterial>();
    const attach = (mat: unknown): void => {
      if (!(mat instanceof StandardMaterial) || attached.has(mat)) return;
      if (isLampPoolMaterial(mat.name)) {
        attached.add(mat);
        new LampPoolPlugin(mat, poolTex, poolMap, N.poolColor, poolState, "ground");
      } else if (isCharacterLampMaterial(mat.name)) {
        attached.add(mat);
        new LampPoolPlugin(mat, poolTex, poolMap, N.poolColor, poolState, "character");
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
    ...makeSets(poles, heads, m.subarray(0, split), colors.subarray(0, tint), L.lodFar),
    ...makeSets(posts, lenses, m.subarray(split), colors.subarray(tint), L.lantern.lodFar),
  ];
  // Reuse a few shadowless lights so the cost does not grow with the number of paths.
  const lights = Array.from({ length: Math.max(0, maxLights) }, (_, i) => {
    const light = new PointLight(`streetlight_${i}`, Vector3.Zero(), scene);
    light.includeOnlyWithLayerMask = CONFIG.render.streetlightReceiverMask;
    light.diffuse = new Color3(...L.local.color);
    light.specular = Color3.Black();
    light.range = L.local.range;
    light.setEnabled(false);
    return light;
  });
  let wanted: number[] = [], refillIn = 0;
  const lightSlots = createLightSlots<number>(lights.length);
  const update = (dt: number): void => {
    sets.forEach((s) => s.update(dt));
    const a = outdoors() ? poolAlpha(glow.emissiveColor.r, L.glow[0]) : 0;
    poolState.alpha = a;
    const camera = scene.activeCamera;
    const position = camera?.globalPosition;
    const brightness = lights.length && outdoors() && position ? glow.emissiveColor.r / L.glow[0] : 0;
    refillIn -= dt;
    if (!brightness) {
      wanted = [];
      refillIn = 0;
      clearLightSlots(lightSlots);
    } else if (camera && position && refillIn <= 0) {
      wanted = nearestStreetlights(m, position.x, position.z, camera.getForwardRay(1).direction);
      refillIn = opts.refillSec;
    }
    const fwd = brightness && camera ? camera.getForwardRay(1).direction : null;
    if (brightness) stepLightSlots(lightSlots, wanted, dt, L.local);
    lights.forEach((light, i) => {
      const s = lightSlots[i]!;
      const slot = s.key;
      const valid = slot !== null && Number.isFinite(m[slot + 13]!);
      // Keep every pooled light enabled all night: changing the enabled count recompiles every lit material (a visible freeze). Idle ones sit at intensity 0.
      const on = brightness > 0;
      if (light.isEnabled() !== on) light.setEnabled(on);
      if (!on || !valid || slot === null || !position) { light.intensity = 0; return; }
      const lx = m[slot + 12]!, ly = m[slot + 13]! + m[slot + 5]! * L.globeHeight, lz = m[slot + 14]!;
      light.position.set(lx, ly, lz);
      const dx = lx - position.x, dz = lz - position.z;
      const dist = Math.hypot(dx, dz);
      const df = edgeFade(dist, L.local.selectionRange, L.local.edgeFadeFrac);
      const af = fwd ? angleFade(dx, dz, fwd.x, fwd.z, L.local.rearKeepM, L.local.angleFadeStart, L.local.angleFadeFull) : 1;
      light.intensity = brightness * L.local.intensity * s.fade * df * af;
    });
  };
  return { sets, system: { update, dispose: () => { sets.forEach((s) => s.dispose()); lights.forEach((light) => light.dispose()); if (poolObserver) scene.onNewMaterialAddedObservable.remove(poolObserver); poolTex?.dispose(); } }, glow };
}
