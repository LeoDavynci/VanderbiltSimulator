import { type Mesh, MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { expect, it } from "vitest";
import { buildingLod, buildingVisibility, distanceToBuildingBounds } from "../../src/world/buildingVisibility";
import { CONFIG } from "../../src/core/config";

it("uses the nearest 3D bound and retains the current level briefly past its threshold", () => {
  expect(distanceToBuildingBounds({ x: 3, y: 4, z: 0 }, { x: -2, y: -1, z: -1 }, { x: 0, y: 0, z: 1 })).toBe(5);
  const { detailM, hysteresisM } = CONFIG.buildingLod;
  const distance = detailM + hysteresisM / 2;
  expect(buildingLod(distance, Infinity, "full")).toBe("full");
  expect(buildingLod(distance, Infinity, "medium")).toBe("medium");
});

it("switches visual meshes and glass without changing picking or collisions", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const body = MeshBuilder.CreateBox("wall", {}, scene);
    const detail = MeshBuilder.CreateBox("detail", {}, scene);
    const shell = MeshBuilder.CreateBox("shell", {}, scene);
    const collision = body.clone("collision");
    collision.checkCollisions = true;
    const glass = MeshBuilder.CreateBox("glass", {}, scene);
    const full = new StandardMaterial("full", scene), mid = new StandardMaterial("mid", scene);
    glass.material = full;
    shell.isVisible = false;
    const details = [detail];
    const lod = buildingVisibility([body, glass], details, shell, glass, full, mid);
    expect(lod.update({ x: 160, y: 0, z: 0 }, 420)).toBe(false);
    expect([body.isVisible, detail.isVisible, shell.isVisible, glass.material]).toEqual([true, false, false, mid]);
    lod.update({ x: 300, y: 0, z: 0 }, 420);
    expect([body.isVisible, shell.isVisible]).toEqual([false, true]);
    lod.update({ x: 500, y: 0, z: 0 }, 420);
    expect(shell.isVisible).toBe(false);
    lod.update({ x: 500, y: 0, z: 0 }, Infinity);
    expect(shell.isVisible).toBe(true);
    expect(lod.update({ x: 0, y: 0, z: 0 }, 420)).toBe(true);
    expect([body.isVisible, detail.isVisible, shell.isVisible, collision.checkCollisions]).toEqual([true, true, false, true]);
    // A sign uploaded after a lap must follow the rest of the details on subsequent visits.
    const sign = MeshBuilder.CreateBox("sign", {}, scene);
    details.push(sign);
    expect(lod.update({ x: 0, y: 0, z: 0 }, 420)).toBe(true);
    lod.update({ x: 300, y: 0, z: 0 }, 420);
    expect(sign.isVisible).toBe(false);
    lod.update({ x: 0, y: 0, z: 0 }, 420);
    expect(sign.isVisible).toBe(true);
  } finally { engine.dispose(); }
});

it("swaps in the lighter shapes while the detailed ones would be drawn far off, and never draws both", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const [roof, light, shell] = ["roof", "roof_far", "shell"].map((name) => MeshBuilder.CreateBox(name, {}, scene)) as [Mesh, Mesh, Mesh], mat = new StandardMaterial("mat", scene);
    shell.isVisible = false;
    const lod = buildingVisibility([roof], [], shell, undefined, mat, mat, [], undefined, 1, [[roof, light]]);
    const { fromM } = CONFIG.meshCoarse.buildings, { hysteresisM, shellM } = CONFIG.buildingLod;
    const shown = (x: number): boolean[] => { lod.update({ x, y: 0, z: 0 }, Infinity); return [roof, light, shell].map((m) => m.isVisible); };
    expect(shown(5)).toEqual([true, false, false]);
    expect(shown(fromM + hysteresisM + 2)).toEqual([false, true, false]);
    expect(shown(fromM + hysteresisM / 2)).toEqual([false, true, false]);
    expect(shown(shellM + hysteresisM + 2)).toEqual([false, false, true]);
    expect(shown(fromM - 2)).toEqual([true, false, false]);
  } finally { engine.dispose(); }
});
