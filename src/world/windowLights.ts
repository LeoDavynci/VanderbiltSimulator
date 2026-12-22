import { BoundingBox, type Mesh, Color3, Scene, SpotLight, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { PackedMesh } from "./chunkCache";
import { glowingBayCenters, type FacadeKey } from "./facade";
import { angleFade, clearLightSlots, createLightSlots, edgeFade, stepLightSlots } from "./lightFade";

const W = CONFIG.night.windows;
type Emitter = { position: Vector3; outward: Vector3 };

export function windowEmitters(mesh: PackedMesh, facade?: FacadeKey): Emitter[] {
  const { positions: p, normals: n, uvs, indices } = mesh;
  const centers = facade ? glowingBayCenters(facade) : [];
  if (facade && !centers.length) return [];
  const emitters = new Map<string, Emitter>();
  const add = (position: Vector3, a: number) => {
    const key = position.asArray().map((v) => Math.round(v * 20)).join(",");
    if (emitters.has(key)) return;
    const outward = Vector3.FromArray(n, a * 3);
    position.addInPlace(outward.scale(W.faceOffset));
    emitters.set(key, { position, outward });
  };

  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    if (Math.abs(n[a * 3 + 1]!) > 0.1) continue;
    if (!facade) {
      // Fitted pane faces are triangle fans. Solid trim on the same mesh has only zero UVs.
      const vertices = new Set([a, b, c]);
      while (indices[i + 3] === a) {
        i += 3;
        vertices.add(indices[i + 1]!);
        vertices.add(indices[i + 2]!);
      }
      if (![...vertices].some((v) => uvs[v * 2] || uvs[v * 2 + 1])) continue;
      const center = Vector3.Zero();
      for (const v of vertices) center.addInPlace(Vector3.FromArray(p, v * 3));
      add(center.scaleInPlace(1 / vertices.size), a);
      continue;
    }
    const [u, v] = [uvs[a * 2]!, uvs[a * 2 + 1]!];
    const bu = uvs[b * 2]! - u, bv = uvs[b * 2 + 1]! - v;
    const cu = uvs[c * 2]! - u, cv = uvs[c * 2 + 1]! - v;
    const area = bu * cv - bv * cu;
    if (Math.abs(area) < 1e-6) continue;
    const tile = CONFIG.facade.tileBays;
    for (let col = Math.floor((u + Math.min(0, bu, cu)) / tile) * tile; col <= u + Math.max(0, bu, cu); col += tile) {
      for (let row = Math.floor((v + Math.min(0, bv, cv)) / tile) * tile; row <= v + Math.max(0, bv, cv); row += tile) {
        for (const [uc, vc] of centers) {
          const du = col + uc - u, dv = row + vc - v;
          const s = (du * cv - dv * cu) / area, t = (bu * dv - bv * du) / area;
          if (s < -1e-5 || t < -1e-5 || s + t > 1 + 1e-5) continue;
          add(Vector3.FromArray(p, a * 3).scaleInPlace(1 - s - t)
            .addInPlace(Vector3.FromArray(p, b * 3).scaleInPlace(s))
            .addInPlace(Vector3.FromArray(p, c * 3).scaleInPlace(t)), a);
        }
      }
    }
  }
  return [...emitters.values()];
}

// Packed meshes survive brief unloads in the chunk cache. Evict their derived data with them.
const emitterCache = new WeakMap<PackedMesh, Emitter[]>();
const noEmitters: readonly Emitter[] = [];

// A facade can extend beyond its owning chunk. Use its actual bounds before scanning triangles.
export function windowSource(mesh: Mesh, data: PackedMesh, facade?: FacadeKey) {
  const box = mesh.getBoundingInfo().boundingBox;
  let emitters = emitterCache.get(data);
  return (eye: Vector3) => {
    if (!BoundingBox.IntersectsSphere(box.minimumWorld, box.maximumWorld, eye, W.selectionRange + W.faceOffset)) return noEmitters;
    if (!emitters) {
      emitters = windowEmitters(data, facade);
      emitterCache.set(data, emitters);
    }
    return emitters;
  };
}

export function windowLights(scene: Scene, chunks: ReadonlyMap<string, ReturnType<typeof windowSource>[]>, level: () => number, maxLights: number = W.count) {
  const lights = Array.from({ length: Math.max(0, maxLights) }, (_, i) => {
    const light = new SpotLight(`windowSpill_${i}`, Vector3.Zero(), Vector3.Down(), W.angle, 1, scene);
    light.includeOnlyWithLayerMask = CONFIG.render.streetlightReceiverMask | CONFIG.render.windowSpillGroundMask;
    light.diffuse = new Color3(...W.color);
    light.specular = Color3.Black();
    light.range = W.range;
    light.setEnabled(false);
    return light;
  });
  let refreshIn = 0, selected: Emitter[] = [];
  const lightSlots = createLightSlots<Emitter>(lights.length);
  return {
    update(dt: number) {
      const camera = scene.activeCamera;
      const p = camera?.globalPosition;
      const brightness = lights.length && camera?.layerMask === CONFIG.render.outdoorLayerMask ? level() : 0;
      refreshIn -= dt;
      if (!brightness) {
        selected = [];
        refreshIn = 0;
        clearLightSlots(lightSlots);
      } else if (camera && p && refreshIn <= 0) {
        const nearby: { emitter: Emitter; distance: number }[] = [];
        for (const sources of chunks.values()) for (const source of sources) for (const emitter of source(p)) {
          const distance = Vector3.DistanceSquared(emitter.position, p);
          if (distance <= W.selectionRange ** 2) nearby.push({ emitter, distance });
        }
        selected = nearby.sort((a, b) => a.distance - b.distance).slice(0, lights.length).map(({ emitter }) => emitter);
        refreshIn = CONFIG.props.refillSec;
      }
      const fwd = brightness && camera ? camera.getForwardRay(1).direction : null;
      if (brightness) stepLightSlots(lightSlots, selected, dt, W);
      lights.forEach((light, i) => {
        const s = lightSlots[i]!;
        const emitter = s.key;
        const on = brightness > 0; // stay enabled all night: a changing light count recompiles every lit material (a freeze)
        if (light.isEnabled() !== on) light.setEnabled(on);
        if (!on || !emitter || !p) { light.intensity = 0; return; }
        light.position.copyFrom(emitter.position);
        light.direction.set(emitter.outward.x, -W.tilt, emitter.outward.z).normalize();
        const dist = Vector3.Distance(emitter.position, p);
        const df = edgeFade(dist, W.selectionRange, W.edgeFadeFrac);
        const af = fwd ? angleFade(emitter.position.x - p.x, emitter.position.z - p.z, fwd.x, fwd.z, W.rearKeepM, W.angleFadeStart, W.angleFadeFull) : 1;
        light.intensity = W.intensity * brightness * s.fade * df * af;
      });
    },
    dispose() { for (const light of lights) light.dispose(); },
  };
}
