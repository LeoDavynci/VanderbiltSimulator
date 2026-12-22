import { Mesh, NullEngine, Scene } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { PROFESSOR_ROSTER } from "../../shared/professorRoster";
import { buildGraph } from "../../src/props/sidewalkGraph";
import { Professors } from "../../src/systems/professors";

const made = vi.hoisted(() => ({ count: 0 }));
vi.mock("../../src/systems/nameTag", () => ({
  makeSubtitledNameTag: (scene: Scene) => { made.count++; return new Mesh("tag", scene); },
  placeTag: () => {},
  disposeTag: (tag: Mesh) => tag.dispose(),
}));

it("creates one nearby professor per frame and drops queued avatars after moving away", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const building = { id: PROFESSOR_ROSTER[0]!.buildingId, footprint: [[0, 0], [20, 0], [20, 20], [0, 20]] as const };
    const graph = buildGraph([{ points: [[0, -5], [10, -5], [20, -5]] }], 2);
    const player = { x: 0, y: 0, z: 0 };
    const professors = new Professors(scene, () => 0, () => player, graph, () => [building],
      () => [], () => null, () => [], () => false, () => false, 1);
    professors.update(1 / 60);
    expect(professors.activeCount).toBe(1);
    expect(made.count).toBe(0); // the name plate waits a frame so its upload does not share one with the avatar
    professors.update(1 / 60);
    expect(professors.activeCount).toBe(1);
    expect(made.count).toBe(1);
    professors.update(1 / 60);
    expect(professors.activeCount).toBe(2);
    player.x = 1000;
    professors.update(1);
    expect(professors.activeCount).toBe(0);
    professors.dispose();
  } finally { engine.dispose(); }
});
