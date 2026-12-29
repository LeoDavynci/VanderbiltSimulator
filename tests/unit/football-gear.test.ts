import { Mesh, NullEngine, Scene } from "@babylonjs/core";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { lodGeo } from "../../src/player/bodyLod";
import { CLOTH_COLORS, HAIR_STYLES } from "../../src/player/character";
import { setRealPeople } from "../../src/player/realBody";
import { parsePeople } from "../../src/player/realBodyData";
import { lodMesh } from "../../src/player/realLod";
import type { Uniform } from "../../src/sim/footballTypes";
import { PeopleRenderer } from "../../src/systems/peopleRenderer";
import { RealCrowd } from "../../src/systems/realCrowd";
import { FootballGear, playerLook } from "../../src/world/footballGear";

const kit: Uniform = { helmet: [0.95, 0.4, 0.11], jersey: [0.18, 0.21, 0.26], trim: [0.82, 0.13, 0.24], digits: [1, 1, 1], pants: [0.35, 0.81, 0.81] };
const colors = { top: kit.jersey, bottom: kit.pants, shoe: kit.trim };
const engine = new NullEngine();
const load = () => setRealPeople(parsePeople(Uint8Array.from(gunzipSync(readFileSync("public/assets/people/people.bin"))).buffer));
afterAll(() => engine.dispose());
afterEach(() => { setRealPeople(null); for (const scene of [...engine.scenes]) scene.dispose(); });

describe("football gear", () => {
  it("uses repeatable, helmet-safe looks with room for linemen and varying sleeves", () => {
    const looks = Array.from({ length: 32 }, (_, i) => playerLook("WR", 178, 82, i));
    expect(looks[0]).toEqual(playerLook("WR", 178, 82, 0));
    expect(new Set(looks.map((l) => l.top)).size).toBe(2);
    for (const l of looks) {
      expect(l.bag + l.hat + l.headphones).toBe(0);
      expect(["bald", "buzz"]).toContain(HAIR_STYLES[l.hairStyle]!.id);
    }
    expect(playerLook("OL", 197, 140, 1).build).toBeGreaterThan(looks[0]!.build);
  });

  it("clears both heads including the buzz cut, the brow and the nose", () => {
    load();
    const g = CONFIG.football.gear;
    function check(points: ArrayLike<number>, pivot: number) {
      let top = 0, side = 0, front = 0;
      for (let i = 0; i < points.length; i += 3) {
        const y = points[i + 1]! - pivot;
        if (y < g.cheek[0][1]) continue;
        top = Math.max(top, y); side = Math.max(side, Math.abs(points[i]!)); front = Math.max(front, points[i + 2]!);
      }
      expect(top).toBeGreaterThan(0.25);
      expect(top).toBeLessThan(g.crown[0][1]);
      expect(side).toBeLessThan(g.cheek[0][0]);
      expect(front).toBeLessThan(g.cage.nose - g.cage.bar);
    }
    for (const key of ["lod.head", "lod.hair", "lod.hair2"]) check(lodGeo(key).positions, 0);
    for (const build of ["athletic", "heavy"]) check(lodMesh(`m|body|${build}|core`, 1).positions, 1.43);
  });

  it("packs 22 fully numbered players, follows both joints, hides and frees them", () => {
    const scene = new Scene(engine), rig = new Avatar(scene, undefined, "crowd"), gear = new FootballGear(scene, 22);
    for (let i = 0; i < 22; i++) {
      gear.dress(i, kit, 88, "");
      rig.place(i, 0, 0, i);
      rig.root.computeWorldMatrix(true);
      for (const node of rig.root.getDescendants()) node.computeWorldMatrix(true);
      gear.write(i, rig);
    }
    gear.flush();
    expect(gear.triangles + 22 * 4).toBeLessThanOrEqual(22 * 250); // two decal quads
    expect(gear.drawCalls + 2).toBeLessThan(12);
    for (const name of ["shell", "pads"]) {
      const mesh = scene.getMeshByName("football_" + name) as Mesh;
      const instances = mesh.thinInstanceGetWorldMatrices();
      expect(instances).toHaveLength(22);
      expect(instances[0]!.getTranslation().x).toBeCloseTo(0);
      expect(instances[21]!.getTranslation().x).toBeCloseTo(21);
      expect(instances[21]!.getTranslation().y).toBeCloseTo(name === "shell" ? 1.43 : 0.85);
    }
    for (let i = 0; i < 22; i++) gear.hide(i);
    gear.flush();
    expect(gear.drawCalls).toBe(0);
    gear.dispose();
    expect(scene.meshes).toHaveLength(0);
  });

  for (const hyper of [false, true]) it(`overrides shirt, pants and shoes only on the dressed player (Hyper ${hyper})`, () => {
    if (hyper) load();
    const scene = new Scene(engine), look = playerLook("RB", 180, 90, 2);
    scene.metadata = { hyper };
    const rig = new Avatar(scene, undefined, "crowd");
    const renderer = hyper ? new RealCrowd(scene, [look, look], [colors]) : new PeopleRenderer(scene, [look, look], () => false, [colors]);
    for (const i of [0, 1]) renderer.write(i, 1, rig, { phone: false, umbrella: false });
    renderer.flush();
    const seen = renderer.parts.flatMap(({ colors, count }) => Array.from({ length: count }, (_, i) => [...colors.slice(i * 4, i * 4 + 3)]));
    for (const c of [...Object.values(colors), CLOTH_COLORS[look.cloth]!]) expect(seen).toContainEqual([...Float32Array.from(c)]);
    renderer.dispose();
  });
});
