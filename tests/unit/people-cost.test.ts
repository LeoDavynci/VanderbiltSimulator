import { FreeCamera, Mesh, MeshBuilder, NullEngine, Ray, Scene, Vector3 } from "@babylonjs/core";
import { expect, it } from "vitest";
import { ViewCone } from "../../src/npc/viewCone";
import { Colliders, type Circle } from "../../src/props/colliders";
import { Crowd } from "../../src/systems/crowd";
import { canCollide, indexCollisionTwin, MeshList } from "../../src/world/collisionTwin";

const looking = (scene: Scene, target: Vector3): FreeCamera => {
  const cam = scene.activeCamera as FreeCamera ?? new FreeCamera("cam", new Vector3(0, 1.6, 0), scene);
  cam.setTarget(target);
  cam.getViewMatrix();
  return cam;
};

it("the view cone holds what is ahead and right beside us, not what is behind", () => {
  const engine = new NullEngine(), scene = new Scene(engine), view = new ViewCone();
  view.aim(scene);
  expect(view.sees(0, 0, -50)).toBe(true); // no camera, nothing to leave out
  looking(scene, new Vector3(0, 1.6, 10));
  view.aim(scene);
  expect(view.sees(0, 0, 50)).toBe(true);
  expect(view.sees(0, 0, -50)).toBe(false);
  expect(view.sees(0, 0, -2)).toBe(true);
  engine.dispose();
});

it("people behind the camera are not drawn but keep walking, and show the moment we turn around", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    // Everyone is north of us.
    const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), new Colliders(), (_x, z) => z > 6, () => false, undefined, null, undefined, undefined, undefined, undefined, undefined, undefined, 40);
    const at = (): Circle[] => { const out: Circle[] = []; crowd.colliderSource((c) => out.push({ ...c })); return out; };
    looking(scene, new Vector3(0, 1.6, -10));
    for (let i = 0; i < 5; i++) crowd.update(0.033);
    expect(crowd.stats.live).toBeGreaterThan(30);
    expect(crowd.stats.drawCalls).toBe(0);
    const before = at();
    for (let i = 0; i < 90; i++) crowd.update(0.033);
    const gone = at().map((c, i) => Math.hypot(c.x - before[i]!.x, c.z - before[i]!.z)).filter((d) => d > 1.5);
    expect(gone.length).toBeGreaterThan(15); // 3 s at 1 m/s or more
    looking(scene, new Vector3(0, 1.6, 10));
    crowd.update(0.033);
    expect(crowd.stats.drawCalls).toBeGreaterThan(0);
  } finally { engine.dispose(); }
}, 30_000);

it("a mesh list picks what the scene would, and notices meshes that come and go", () => {
  const engine = new NullEngine(), scene = new Scene(engine), list = new MeshList(scene, canCollide);
  const box = (z: number, solid: boolean) => { const m = MeshBuilder.CreateBox(`b${z}`, { size: 1 }, scene); m.position.z = z; m.checkCollisions = solid; m.computeWorldMatrix(true); return m; };
  box(3, false); const near = box(6, true); box(9, true);
  const ray = new Ray(Vector3.Zero(), new Vector3(0, 0, 1), 20), same = () => {
    const a = list.pick(ray), b = scene.pickWithRay(ray, (m) => m.checkCollisions);
    expect(a?.pickedMesh).toBe(b?.pickedMesh);
    expect(a?.distance).toBeCloseTo(b!.distance);
    expect(a?.getNormal(true)?.z).toBeCloseTo(b!.getNormal(true)!.z);
    return a?.pickedMesh?.name;
  };
  expect(same()).toBe("b6");
  near.dispose(); box(12, true); // as many meshes as before
  expect(same()).toBe("b9");
  expect(list.pick(new Ray(Vector3.Zero(), new Vector3(0, 0, -1), 20))).toBeNull();
  engine.dispose();
});

it("a ray that passes between the blocks of a collision copy hits nothing", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  const row = Array.from({ length: 800 }, (_, i) => { const m = MeshBuilder.CreateBox("b", { size: 1 }, scene); m.position.x = i < 400 ? i * 0.01 : 60 + i * 0.01; return m; });
  const twin = Mesh.MergeMeshes(row, true, true)!;
  indexCollisionTwin(twin);
  expect(twin.subMeshes.length).toBeGreaterThan(32); // enough to split the index, so the ray finds no block at all
  twin.computeWorldMatrix(true);
  const down = (x: number) => scene.pickWithRay(new Ray(new Vector3(x, 5, 0), new Vector3(0, -1, 0), 20), (m) => m === twin);
  expect(down(1)?.pickedPoint?.y).toBeCloseTo(0.5);
  expect(down(30)?.hit ?? false).toBe(false); // the empty middle
  engine.dispose();
});
