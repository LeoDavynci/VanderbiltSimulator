// Turning the stadium-only view on and off: whatever it does to the campus has to be undone, or the world stays frozen or invisible after a game.
import { Mesh, NullEngine, Scene } from "@babylonjs/core";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import type { Game, System } from "../../src/core/game";
import type { Lighting } from "../../src/systems/lighting";
import { StadiumOnly } from "../../src/systems/stadiumOnly";

const [CX, CZ] = CONFIG.football.game.stadium.chunk;

it("draws only the stadium and its own meshes, then puts the whole campus back", () => {
  const scene = new Scene(new NullEngine()), mesh = (name: string): Mesh => new Mesh(name, scene);
  const stands = mesh(`buildings_${CX}_${CZ}_walls`), dome = mesh("skyDome"), block = mesh(`buildings_${CX + 1}_${CZ}_shell`), far = mesh(`buildings_${CX + 40}_${CZ}_walls`), person = mesh("avatar");
  block.isVisible = false;
  const game = { only: null } as unknown as Game, runs = new Set<System>(), casters: unknown[] = [];
  const view = new StadiumOnly(scene, game, { only: (c: unknown) => casters.push(c) } as unknown as Lighting, () => runs);
  const drawn = (): string[] => { const l = scene.getActiveMeshCandidates(); return l.data.slice(0, l.length).map((m) => m.name).sort(); };
  const before = drawn(), names = (...m: Mesh[]): string[] => m.map((x) => x.name).sort();

  for (let game1 = 0; game1 < 2; game1++) { // and again: the second game starts from the same campus
    const ball = view.make(() => mesh("football"));
    view.start(); view.start();
    expect([view.on, game.only]).toEqual([true, runs]);
    expect(drawn()).toEqual(names(stands, dome, block, ball));
    ball.dispose(); view.tidy();
    expect(drawn()).toEqual(names(stands, dome, block));
    view.stop(); view.stop();
    expect([view.on, game.only, block.isVisible, far.isVisible, person.isVisible, casters.at(-1)]).toEqual([false, null, false, true, true, null]);
    expect(drawn()).toEqual(before);
  }
});
