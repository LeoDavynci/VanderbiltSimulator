import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { defaultLook } from "../../src/player/character";
import { HeldFood } from "../../src/player/heldFood";
import { biteOff, cupWall, goneAt, heldPose, liftAt, pieceGone, pourOff, type HeldKind } from "../../src/player/heldMath";
import { DRINKS } from "../../src/props/cafeOrderMath";

const base: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0, player: true };
const KINDS: HeldKind[] = ["mug", "straw", "plate"];

describe("food and drink in hand", () => {
  it("starts and ends a sip or bite at rest, and takes it at the mouth", () => {
    for (const kind of KINDS) {
      expect(liftAt(kind, 0)).toBe(0);
      expect(liftAt(kind, 1)).toBe(0);
      expect(liftAt(kind, 0.5)).toBe(1);
      expect(goneAt(kind, 0.1)).toBe(0);
      expect(goneAt(kind, 0.9)).toBe(1);
      const p = avatarPose(base), rest = heldPose(p, kind, 0);
      expect([rest.nod, rest.look, rest.mouthWide + 0]).toEqual([p.nod, p.look, 0]);
    }
  });
  it("sucks on a straw in pulls with rounded lips and the head down, and tips it back for a mug", () => {
    const nods = Array.from({ length: 40 }, (_, i) => heldPose(avatarPose(base), "straw", 0.28 + i * 0.012).nod);
    expect(nods.filter((n, i) => i > 0 && i < 39 && n > nods[i - 1]! && n > nods[i + 1]!)).toHaveLength(CONFIG.avatar.held.drink.pulls);
    expect(heldPose(avatarPose(base), "straw", 0.5).mouthWide).toBeLessThan(-0.3);
    expect(heldPose(avatarPose(base), "mug", 0.5).nod).toBeLessThan(0);
  });
  it("eats one piece after the other, all gone with the last bite", () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => pieceGone(n, 5, 0, 1))).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect([0, 1, 3, 5].map((n) => [pieceGone(n, 5, 0, 2), pieceGone(n, 5, 1, 2)])).toEqual([[0, 0], [1 / 3, 0], [1, 0], [1, 1]]);
  });
  it("lowers the drink inside the cup and bites the near side off", () => {
    const cup = [0.02, 0, 0, 0.03, 0.05, 0, 0.04, 0.1, 0], out = new Float32Array(9), wall = cupWall(cup, 0, 0.1);
    expect(wall(0.05)).toBeCloseTo(0.03, 5);
    pourOff(cup, out, 0.05, wall);
    expect(out[7]).toBeLessThan(0.053);
    expect(out[6]).toBeCloseTo(0.03, 5);
    expect(biteOff([0, 0, -0.05, 0, 0, 0.05], new Float32Array(6), -0.05, 0.05, 0.4)).toEqual([true, false]);
    expect(biteOff([0, 0, -0.05, 0, 0, 0.05], new Float32Array(6), -0.05, 0.05, 0)).toEqual([false, false]);
  });
  it.each(DRINKS.map((d, i) => [d.name, i] as const))("holds %s, brings it to the lips and finishes it", (_, item) => {
    const scene = new Scene(new NullEngine()), a = new Avatar(scene, defaultLook(), "player"), h = new HeldFood(scene, item, 2);
    expect(h.kind === "plate").toBe(DRINKS[item]!.kind === "food");
    const show = (): void => { a.apply(h.pose(avatarPose(base))); a.place(0, 0, 0, 0); h.place(a, 0, false, null); };
    show();
    const side = h.kind === "plate" ? 1 : 0, rest = a.handPos(side)!;
    expect(h.start()).toBe(true);
    expect(h.start()).toBe(false); // still at it
    h.step(CONFIG.avatar.held[h.kind].sec / 2);
    show();
    expect(Vector3.Distance(a.handPos(side)!, a.mouthPos())).toBeLessThan(0.26);
    expect(Vector3.Distance(rest, a.mouthPos())).toBeGreaterThan(0.4);
    h.step(10);
    expect(h.start()).toBe(true);
    h.step(10);
    expect([h.busy, h.start()]).toEqual([false, false]); // nothing left
    const before = scene.meshes.length;
    h.dispose(); a.dispose();
    expect(scene.meshes.length).toBeLessThan(before);
    expect(scene.meshes).toHaveLength(0);
  });
});
