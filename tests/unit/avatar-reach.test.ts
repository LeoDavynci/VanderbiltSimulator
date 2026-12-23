import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { afterAll, describe, expect, it } from "vitest";
import { Avatar } from "../../src/player/avatar";
import { defaultLook } from "../../src/player/character";

const engine = new NullEngine(), scene = new Scene(engine);
afterAll(() => engine.dispose());

describe("Avatar.reach", () => {
  const avatar = new Avatar(scene, defaultLook(), false);
  avatar.place(10, 2, -5, 0.8);
  const scale = avatar.restScale, local = (x: number, y: number, z: number): Vector3 => {
    const s = Math.sin(0.8), c = Math.cos(0.8);
    return new Vector3(10 + (x * c + z * s) * scale, 2 + y * scale, -5 + (z * c - x * s) * scale);
  };
  const node = (side: 0 | 1, name: string) => scene.transformNodes.filter((n) => n.name === name)[side]!;

  for (const side of [0, 1] as const) for (const [x, y, z] of [[0.1, 1.1, 0.35], [0.1, 1.75, 0.2], [0.3, 0.92, 0.25], [0.15, 1.8, 0.25]] as const)
    it(`puts wrist ${side} at (${x}, ${y}, ${z}) with the palm, fingers and elbow the right way`, () => {
      const s = side ? 1 : -1, wrist = local(x * s, y, z), up = Vector3.Up(), palm = new Vector3(Math.sin(0.8), 0, Math.cos(0.8));
      avatar.reach(side, wrist, palm, up, new Vector3(0, -1, 0));
      const hand = node(side, "avatarWrist"), m = hand.computeWorldMatrix(true);
      expect(Vector3.Distance(hand.getAbsolutePosition(), wrist)).toBeLessThan(0.002);
      expect(Vector3.Dot(Vector3.TransformNormal(Vector3.Down(), m).normalize(), up)).toBeGreaterThan(0.999);
      expect(Vector3.Dot(Vector3.TransformNormal(new Vector3(-s, 0, 0), m).normalize(), palm)).toBeGreaterThan(0.999);
      const elbow = node(side, "avatarElbow").getAbsolutePosition(), shoulder = node(side, "avatarArm").getAbsolutePosition();
      const along = wrist.subtract(shoulder).normalize(), off = elbow.subtract(shoulder);
      expect(off.subtract(along.scale(Vector3.Dot(off, along))).y).toBeLessThanOrEqual(1e-6); // the elbow hangs below the line to the hand
    });

  it("stops at arm's length", () => {
    avatar.reach(1, local(0.2, 1.35, 3), Vector3.Up(), new Vector3(0, 0, 1), Vector3.Down());
    const far = Vector3.Distance(node(1, "avatarWrist").getAbsolutePosition(), node(1, "avatarArm").getAbsolutePosition());
    expect(far).toBeCloseTo(0.554 * scale, 2);
  });
});
