import { NullEngine, Scene, TransformNode, Vector3, VertexBuffer } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { pieceGeo } from "../../src/player/bodyShapes";
import { defaultLook, FACE_FIELDS, LOOK_FIELDS, randomLook } from "../../src/player/character";
import { DISGUISE_IDS } from "../../src/player/disguise";
import { setHand } from "../../src/player/hand";
import { mulberry32 } from "../../src/props/ambientMath";
import { advancePhase, avatarPose, blendPose, smoothYaw, wheelSpin, type AvatarState } from "../../src/player/avatarAnim";

const base: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };
const S = { ...CONFIG.student, walk: CONFIG.avatar.gait.walkRef }; // walk here means a typical walking gait, not the player's slow walk

describe("avatar animation", () => {
  it("keeps the frat flick overhead and facing forward as the fingers snap down", () => {
    const engine = new NullEngine(), scene = new Scene(engine), a = new Avatar(scene, defaultLook(), "player");
    const joints = a.root.getChildTransformNodes();
    const wrist = joints.filter(n => n.name === "avatarWrist")[1]!;
    const right = (name: string) => joints.filter(n => n.name === "avatar_" + name)[1]!;
    const tip = right("indexTip"), middle = right("middleTip");
    const head = joints.find(n => n.name === "avatarHead")!;
    const f = CONFIG.emotes.fratFlick;
    const sample = (phase: number) => {
      a.apply(avatarPose({ ...base, player: true, emote: { kind: "fratFlick", elapsed: (2 + phase) * f.cycle } }));
      for (const joint of joints) joint.computeWorldMatrix(true);
      expect(head.getDirection(Vector3.Forward()).normalize().z).toBeGreaterThan(0.999);
      expect(wrist.getAbsolutePosition().y).toBeGreaterThan(head.getAbsolutePosition().y + 0.25);
      expect(middle.getAbsolutePosition().y).toBeCloseTo(tip.getAbsolutePosition().y, 1);
      expect(right("middle").rotation.z).toBeCloseTo(right("index").rotation.z);
      for (const finger of ["ring", "pinky"]) expect(right(finger).rotation.z).toBeCloseTo(-CONFIG.avatar.fingerBend);
      expect(right("thumb").rotation.z).toBeCloseTo(-CONFIG.avatar.thumbBend);
      return tip.getAbsolutePosition().y - wrist.getAbsolutePosition().y;
    };
    try {
      expect(sample(f.windup)).toBeGreaterThan(0.07);
      expect(sample(f.strike)).toBeLessThan(-0.035);
      expect(middle.getAbsolutePosition().y).toBeLessThan(wrist.getAbsolutePosition().y - 0.035);
      expect(sample(1)).toBeGreaterThan(0.07);
    } finally { scene.dispose(); engine.dispose(); }
  });
  it("phase advances by distance and wraps", () => {
    expect(advancePhase(0, 0, 1)).toBe(0);
    expect(advancePhase(0, CONFIG.avatar.strideM, 1)).toBeCloseTo(0, 6); // one full stride wraps to zero
    expect(advancePhase(0, CONFIG.avatar.strideM / 4, 1)).toBeCloseTo(Math.PI / 2, 6);
  });
  it("legs and arms swing in opposition, larger when running", () => {
    const w = avatarPose({ ...base, speed: S.walk, phase: Math.PI / 2 }); // left heel strike
    expect(w.legL).toBeGreaterThan(w.legR + 0.35);
    expect(w.armR).toBeGreaterThan(w.armL + 0.5);
    const range = (speed: number, f: (p: ReturnType<typeof avatarPose>) => number) => {
      const v = Array.from({ length: 32 }, (_, i) => f(avatarPose({ ...base, speed, phase: (i / 32) * 2 * Math.PI })));
      return Math.max(...v) - Math.min(...v);
    };
    expect(range(S.sprint, (p) => p.legL)).toBeGreaterThan(range(S.walk, (p) => p.legL));
    expect(range(S.sprint, (p) => p.armL)).toBeGreaterThan(range(S.walk, (p) => p.armL));
    expect(range(S.sprint, (p) => p.kneeL)).toBeGreaterThan(range(S.walk, (p) => p.kneeL));
    const r = avatarPose({ ...base, speed: S.sprint, phase: Math.PI / 2 });
    expect(r.lean).toBeGreaterThan(w.lean);
  });
  it("idle stands still apart from a tiny breathing bob", () => {
    const p = avatarPose({ ...base, time: 0.8 });
    expect(p.legL).toBeCloseTo(p.legR, 6);
    expect(p.kneeL).toBeLessThan(0.3); // soft knees, not a crouch
    expect(Math.abs(p.drop)).toBeLessThanOrEqual(CONFIG.avatar.breathAmp + 0.005);
  });
  it("rising raises the arms more than falling", () => {
    const up = avatarPose({ ...base, grounded: false, vy: 6 }), down = avatarPose({ ...base, grounded: false, vy: -6 });
    expect(up.armL).toBeGreaterThan(down.armL);
    expect(up.armOut).toBeGreaterThan(0);
  });
  it("slide crouches and leans back, hang reaches up, riding puts hands forward", () => {
    const sl = avatarPose({ ...base, slide: true });
    expect(sl.drop).toBeLessThanOrEqual(-0.65); // hips almost on the ground (hip height 0.85)
    expect(sl.legL).toBeGreaterThan(1.4); // legs straight out in front
    expect(sl.lean).toBeLessThan(0);
    expect(avatarPose({ ...base, mode: "hang" }).armL).toBeGreaterThan(2.5);
    const bike = avatarPose({ ...base, ride: "bike", phase: 0 });
    expect(bike.armL).toBeGreaterThan(0);
    expect(bike.legL).toBeGreaterThan(0);
    const a = avatarPose({ ...base, ride: "bike", phase: Math.PI / 2 });
    expect(a.legL).not.toBeCloseTo(a.legR, 3); // pedaling
  });
  it("climb swings arms in opposition", () => {
    const c = avatarPose({ ...base, mode: "climb", climbT: 0.125 });
    expect(c.armL - CONFIG.avatar.climbArm).toBeCloseTo(CONFIG.avatar.climbArm - c.armR, 6);
  });
  it("walking bends knees and elbows, never backward, with shoulders twisting against the hips", () => {
    for (let i = 0; i < 16; i++) {
      const p = avatarPose({ ...base, speed: S.sprint, phase: (i / 16) * 2 * Math.PI });
      for (const v of [p.kneeL, p.kneeR, p.elbowL, p.elbowR]) expect(v).toBeGreaterThanOrEqual(0);
      expect(p.twist * (p.armR - p.armL)).toBeLessThanOrEqual(0);
    }
    const mid = avatarPose({ ...base, speed: S.walk, phase: 0 }); // left leg passing forward under the body, right planted
    expect(mid.kneeL).toBeGreaterThan(mid.kneeR + 0.5);
    const heel = avatarPose({ ...base, speed: S.walk, phase: Math.PI / 2 }); // left leg fully forward is nearly straight
    expect(heel.kneeL).toBeLessThan(0.3);
  });
  it("blendPose eases toward the target", () => {
    const a = avatarPose(base), b = avatarPose({ ...base, mode: "hang" });
    expect(blendPose(a, b, 0).armL).toBeCloseTo(a.armL, 6);
    expect(blendPose(a, b, 1).armL).toBe(b.armL);
    expect(blendPose(a, b, 0.5).armL).toBeCloseTo((a.armL + b.armL) / 2, 6);
  });
  it("smoothYaw takes the short way around", () => {
    const y = smoothYaw(3, -3, 0.05); // -3 is just past pi from 3, so the short arc goes up through pi
    expect(y).toBeGreaterThan(3);
    expect(smoothYaw(1, 1, 0.1)).toBe(1);
  });
  it("wheel spin is distance over radius, wrapped", () => {
    expect(wheelSpin(0, 0.34, 0.34)).toBeCloseTo(1, 6);
    expect(wheelSpin(6, 1, 1)).toBeCloseTo(7 - 2 * Math.PI, 6);
  });
});

describe("character baseline (docs/plans/character-overhaul.md)", () => {
  // Today's cost and defect, so each overhaul step shows what it changed. Update these numbers on purpose.
  it("costs 2178 triangles in one draw, plus a 648 triangle glider", () => {
    const a = new Avatar(new Scene(new NullEngine()));
    const glider = a.meshes.find((m) => m.name === "avatarGliderMesh")!;
    expect(glider.getTotalIndices() / 3).toBe(648);
    expect(a.triangles - 648).toBe(2178); // 1874 before the articulated hands and the mouth
    expect(a.meshes.map((m) => m.name)).toEqual(["avatarBodyMesh", "avatarGliderMesh"]);
  });
});

describe("avatar mesh", () => {
  it("stays in the triangle budget with a skinned body, a glider and one material", () => {
    const scene = new Scene(new NullEngine());
    const a = new Avatar(scene);
    expect(a.triangles).toBeGreaterThanOrEqual(600);
    expect(a.triangles).toBeLessThanOrEqual(2848); // a default body under 2200, the rest is the hidden glider
    expect(a.meshes).toHaveLength(2);
    expect(new Set(a.meshes.map((m) => m.material)).size).toBe(1);
    a.apply(avatarPose({ ...base, speed: S.sprint, phase: 1 }));
    expect(a.root).toBeInstanceOf(TransformNode);
  });
  it("skins every vertex to its joints with weights that add to one, at rest and posed", () => {
    const scene = new Scene(new NullEngine()), a = new Avatar(scene);
    const body = a.meshes[0]!, skeleton = body.skeleton!;
    const bind = body.getVerticesData(VertexBuffer.PositionKind)!.slice();
    const joints = body.getVerticesData(VertexBuffer.MatricesIndicesKind)!, weights = body.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
    const linked = skeleton.bones.map((b) => b.getTransformNode()!);
    linked.find((n) => n.name === "avatar_mouth")!.scaling.setAll(1); // bound at full size, then shut
    const restWorld = linked.map((n) => n.computeWorldMatrix(true).clone());
    const skinned = (): ArrayLike<number> => {
      for (const n of a.root.getChildTransformNodes()) n.computeWorldMatrix(true);
      skeleton.prepare(true);
      return body.getPositionData(true)!;
    };
    const bent = { ...avatarPose(base), mouthOpen: 1, smile: 1, browInner: 1, eyeClose: 0.5, chestX: 0.5, chestY: 0.4, neckY: 0.6, shrugR: 0.3, twistL: 1, wristR: 0.8, curlL: 1, indexR: 1, thumbL: 1, toeR: 0.5 };
    for (const pose of [null, avatarPose({ ...base, speed: S.sprint, phase: 1 }), avatarPose({ ...base, emote: { kind: "crawl", elapsed: 2 } }), bent]) {
      if (pose) a.apply(pose);
      const got = skinned(), now = linked.map((n, j) => restWorld[j]!.clone().invert().multiply(n.getWorldMatrix()));
      let worst = 0, sum = 0;
      for (let v = 0; v < bind.length / 3; v++) {
        const at = Vector3.FromArray(bind, v * 3), want = Vector3.Zero();
        for (const k of [0, 1, 2, 3]) want.addInPlace(Vector3.TransformCoordinates(at, now[joints[v * 4 + k]!]!).scale(weights[v * 4 + k]!));
        sum = Math.max(sum, Math.abs(1 - weights[v * 4]! - weights[v * 4 + 1]! - weights[v * 4 + 2]! - weights[v * 4 + 3]!));
        worst = Math.max(worst, Vector3.Distance(want, Vector3.FromArray(got, v * 3)));
      }
      expect(sum).toBeLessThan(1e-6);
      expect(worst).toBeLessThan(1e-4);
    }
  });
  it("curls the fingers toward the palm and clamps joints past their limits", () => {
    const a = new Avatar(new Scene(new NullEngine()));
    const tip = (side: "L" | "R") => {
      for (const n of a.root.getChildTransformNodes()) n.computeWorldMatrix(true);
      const tips = a.root.getChildTransformNodes().filter((n) => n.name === "avatar_indexTip");
      return tips[side === "L" ? 0 : 1]!.getAbsolutePosition().x;
    };
    a.apply(setHand(setHand(avatarPose(base), 0, "open"), 1, "open"));
    const open = [tip("L"), tip("R")];
    a.apply(setHand(setHand(avatarPose(base), 0, "fist"), 1, "fist"));
    expect(tip("L")).toBeGreaterThan(open[0]! + 0.02); // the left palm faces +x, toward the body
    expect(tip("R")).toBeLessThan(open[1]! - 0.02);
    a.apply({ ...avatarPose(base), neckY: 9, curlR: 9 });
    const neck = a.root.getChildTransformNodes().find((n) => n.name === "avatarNeck")!;
    expect(neck.rotation.y).toBe(CONFIG.avatar.limits.neckTurn[1]);
  });
  it("keeps the fingertip sockets where they were", () => {
    const a = new Avatar(new Scene(new NullEngine()));
    a.apply(avatarPose(base));
    const hand = a.handPos(1)!;
    expect(a.rightHand.parent!.name).toBe("avatarWrist");
    expect(hand.y).toBeGreaterThan(0.6);
    expect(Math.abs(hand.x - 0.21)).toBeLessThan(0.06);
  });
  it("shapes the two player silhouettes independently at the hip, waist and shoulder", () => {
    const width = (female: boolean, y: number) => {
      const { positions } = pieceGeo(female ? "torso.female" : "torso.male", true);
      return Math.max(...positions.filter((_, i) => i % 3 === 0 && Math.abs(positions[i + 1]! - y) < 0.035));
    };
    expect(width(true, 0)).toBeGreaterThan(width(false, 0));
    expect(width(true, 0.17)).toBeLessThan(width(false, 0.17));
    expect(width(true, 0.49)).toBeLessThan(width(false, 0.49));
  });
  it("lifts the rim of the cup to the lips for a sip", () => {
    const a = new Avatar(new Scene(new NullEngine()), { ...defaultLook(), cup: 1 }, "player");
    a.apply(avatarPose({ ...base, player: true, cup: true, sip: 1 }), 0, true);
    const nodes = a.root.getChildTransformNodes(), node = (name: string) => nodes.find((n) => n.name === name)!;
    for (const n of nodes) n.computeWorldMatrix(true);
    const rim = Vector3.TransformCoordinates(new Vector3(0.044, -0.338, 0.076), node("avatarCup").getWorldMatrix());
    expect(Vector3.Distance(rim, node("avatar_mouth").getAbsolutePosition())).toBeLessThan(0.07);
    a.dispose();
  });
  it("keeps the cup upright through the stride and stows it for emotes", () => {
    const a = new Avatar(new Scene(new NullEngine()), { ...defaultLook(), cup: 1 }, "player");
    const cup = a.root.getChildTransformNodes().find((n) => n.name === "avatarCup")!;
    for (const speed of [0, S.walk, S.sprint]) for (const phase of [0, Math.PI / 2, Math.PI]) {
      const state = { ...base, player: true, speed, phase };
      const p = avatarPose({ ...state, cup: true });
      expect(p.armR).toBe(avatarPose(state).armR);
      expect(p.curlL).toBe(CONFIG.avatar.hands.grip.mitten);
      a.apply(p, 0, true);
      expect(Vector3.TransformNormal(Vector3.Forward(), cup.computeWorldMatrix(true)).y).toBeGreaterThan(0.9);
    }
    a.apply(avatarPose({ ...base, player: true, emote: { kind: "clap", elapsed: 0.6 } }));
    expect(cup.scaling.length()).toBe(0);
    a.dispose();
  });
  it.each([false, true])("keeps every wardrobe option under 3500 triangles in one skinned draw (female %s)", (female) => {
    const scene = new Scene(new NullEngine());
    // Start with the heaviest outfit and swap one option at a time, keeping all other accessories on.
    const full = { ...defaultLook(), bottom: 2, shoes: 1, glasses: 1, hairStyle: 12, hat: 1, brows: 2, headphones: 1, scarf: 1, cup: 1 };
    for (const { key, options } of [...LOOK_FIELDS, ...FACE_FIELDS]) for (const i of options.keys()) {
      const a = new Avatar(scene, { ...full, female, [key]: i }, "player");
      const body = a.meshes[0]!;
      expect(a.meshes.filter((m) => m.isEnabled())).toEqual([body]);
      expect(body.subMeshes).toHaveLength(1);
      expect(body.skeleton).toBeTruthy();
      expect(body.getTotalIndices() / 3, options[i]).toBeLessThan(3500);
      expect(body.getVerticesData(VertexBuffer.PositionKind)!.every(Number.isFinite)).toBe(true);
      a.dispose();
    }
  });
  it("keeps both disguises on their original meshes", () => {
    const scene = new Scene(new NullEngine());
    for (const disguise of DISGUISE_IDS) {
      const a = new Avatar(scene, defaultLook(), "player", disguise);
      expect(a.player).toBe(false);
      expect(a.triangles).toBe(new Avatar(scene, defaultLook(), true, disguise).triangles);
    }
  });
  it("keeps the worst outfit and both special characters within budget", () => {
    const scene = new Scene(new NullEngine()), rng = mulberry32(9);
    for (let i = 0; i < 80; i++) {
      const a = new Avatar(scene, randomLook(rng));
      expect(a.triangles - 648).toBeLessThanOrEqual(3000);
      expect(a.meshes[0]!.getVerticesData(VertexBuffer.PositionKind)!.every(Number.isFinite)).toBe(true);
      a.dispose();
    }
    for (const disguise of DISGUISE_IDS) expect(new Avatar(scene, defaultLook(), true, disguise).triangles - 648, disguise).toBeLessThanOrEqual(3500);
  });
  it("frees its skeleton when disposed", () => {
    const scene = new Scene(new NullEngine()), a = new Avatar(scene);
    expect(scene.skeletons).toHaveLength(1);
    a.dispose();
    expect(scene.skeletons).toHaveLength(0);
  });
});

it("draws the player no wider than the other students", () => {
  const scene = new Scene(new NullEngine());
  const width = (kind: true | "player", female: boolean): number => {
    const avatar = new Avatar(scene, { ...defaultLook(), female }, kind), body = avatar.root.getChildMeshes(false).find((m) => m.skeleton)!, x: number[] = [];
    avatar.apply(avatarPose({ ...base, player: kind === "player" }), 0);
    avatar.root.computeWorldMatrix(true);
    for (const n of avatar.root.getChildTransformNodes(false)) n.computeWorldMatrix(true);
    body.skeleton!.prepare(true);
    const at = body.getPositionData(true, true)!;
    for (let i = 0; i < at.length; i += 3) x.push(at[i]!);
    return Math.max(...x) - Math.min(...x);
  };
  for (const female of [false, true]) {
    expect(width("player", female)).toBeGreaterThan(0.45); // measured, and not skinny either
    expect(width("player", female)).toBeLessThan(width(true, female) + 0.01);
  }
});
