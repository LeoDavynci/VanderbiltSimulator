import { NullEngine, Scene, type TransformNode, Vector3 } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { avatarPose } from "../../src/player/avatarAnim";
import { BIKES, hillPitch, isBike, pedalAt, ridePose } from "../../src/player/rideFit";

const B = CONFIG.riderBody;

/** Forward kinematics of the rig, side view. */
const end = (z: number, y: number, first: number, a: number, second: number, b: number) =>
  ({ z: z + a * Math.sin(first) + b * Math.sin(second), y: y - a * Math.cos(first) - b * Math.cos(second) });

describe("rider fit", () => {
  for (const kind of [...BIKES, "scooter"] as const) {
    it(`${kind}: hands reach the grips and soles meet their support all the way round`, () => {
      const M = CONFIG.rideModel[kind];
      for (let crank = 0; crank < Math.PI * 2; crank += 0.4) {
        const p = ridePose(kind, crank), hipY = B.hipY + p.drop;
        const sz = p.shiftZ + B.shoulder * Math.sin(p.lean), sy = hipY + B.shoulder * Math.cos(p.lean), arm = p.armL - p.lean;
        const hand = end(sz, sy, arm, B.upperArm, arm + p.elbowL, B.forearm);
        expect(hand.z).toBeCloseTo(M.gripZ, 2); expect(hand.y).toBeCloseTo(M.gripY, 2);
        const ankle = end(p.shiftZ, hipY, p.legR, B.thigh, p.legR - p.kneeR, B.shin);
        const rest = isBike(kind) ? { y: pedalAt(crank, 1, kind).y + 0.01, z: pedalAt(crank, 1, kind).z }
          : { y: CONFIG.rideModel.scooter.deckY + 0.02, z: CONFIG.rideModel.scooter.rearFootZ };
        expect(ankle.y - B.ankle).toBeCloseTo(rest.y, 2); expect(ankle.z + B.footAhead).toBeCloseTo(rest.z, 2);
      }
    });
  }

  for (const kind of BIKES) it(`${kind}: hips are on the saddle, or over it on the BMX, and the pedals clear the ground`, () => {
    const M = CONFIG.rideModel[kind], over = M.hipY - M.seatY;
    expect(over).toBeGreaterThan(0.1); expect(over).toBeLessThan(kind === "bmx" ? 0.3 : 0.13);
    expect(Math.abs(M.hipZ - M.seatZ)).toBeLessThan(0.05);
    expect(pedalAt(Math.PI, 1, kind).y).toBeGreaterThan(0.1);
  });

  it("onewheel: sideways, left foot on the front pad and right foot on the back one", () => {
    const root = new Avatar(new Scene(new NullEngine()), undefined, false), M = CONFIG.rideModel.onewheel;
    root.apply(avatarPose({ mode: "walk", speed: 5, grounded: true, vy: 0, slide: false, ride: "onewheel", phase: 0, time: 0, climbT: 0 }));
    const at = (n: TransformNode, v: Vector3) => { n.computeWorldMatrix(true); return Vector3.TransformCoordinates(v, n.getWorldMatrix()); };
    root.setRiding(true);
    root.bones.foot.forEach((foot, i) => {
      for (const n of [root.root, ...root.root.getDescendants(false) as TransformNode[]]) n.computeWorldMatrix(true);
      const sole = at(foot, new Vector3(0, -B.ankle, B.footAhead));
      expect(sole.x).toBeCloseTo(0, 1); expect(sole.y).toBeCloseTo(M.deckY, 1); expect(Math.abs(sole.z - (i ? -1 : 1) * M.footZ)).toBeLessThan(0.03);
    });
    const head = root.bones.head[0]!, ahead = at(head, new Vector3(0, 0, 1)).subtract(at(head, Vector3.Zero()));
    expect(ahead.z).toBeGreaterThan(0.9); // looking where they roll
  });

  it("tilts up on an uphill slope and down on a downhill slope", () => {
    const slopeZ = (_x: number, z: number) => 0.2 * z; // rises toward +z (north)
    expect(hillPitch(0, 0, 0, 0.7, -0.55, slopeZ)).toBeLessThan(-0.15); // facing north uphill: negative x pitches nose up
    expect(hillPitch(0, 0, Math.PI, 0.7, -0.55, slopeZ)).toBeGreaterThan(0.15); // facing south downhill: positive x pitches nose down
    expect(hillPitch(0, 0, Math.PI / 2, 0.7, -0.55, slopeZ)).toBeCloseTo(0, 6); // across the slope: level
  });
});
