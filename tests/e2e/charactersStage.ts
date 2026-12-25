import { broadwayLook } from "../../src/player/broadwayLook";
// Runs in the page (served by Vite), so these are the classes and config the game itself runs. Posed rows at fixed animation
// times on a plain floor high above campus, so trees, weather props and terrain never get between two captures.
import { Color3, MeshBuilder, StandardMaterial, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { play, type ActorCue } from "../../src/player/actorCue";
import { Avatar } from "../../src/player/avatar";
import { PeopleRenderer } from "../../src/systems/peopleRenderer";
import { avatarPose, type AvatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { BAG_COLORS, CLOTH_COLORS, defaultLook, HAIR_STYLES, randomLook, type Look } from "../../src/player/character";
import { addMood, type Mood } from "../../src/player/facePose";
import { setHand, type HandShape } from "../../src/player/hand";
import { DISGUISE_IDS, type ActiveDisguise } from "../../src/player/disguise";
import { BIKES, type RideModel } from "../../src/player/rideFit";
import { buildRide, turnPedals } from "../../src/world/vehicleMeshes";
import { EMOTES, type Emote } from "../../src/player/emotes";

const Y = 150, TAU = Math.PI * 2;
/** An emote that holds until the player moves is shown over its first 4 seconds. */
const emoteSec = (kind: Emote): number => (Number.isFinite(CONFIG.emotes.duration[kind]) ? CONFIG.emotes.duration[kind] : 4);
const stand: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };
const bend = (state: AvatarState, x: number): Spot => ({ state, x, yaw: Math.PI / 2 });
interface Spot { level?: 1 | 2; cues?: ActorCue[]; at?: number; look?: Partial<Look>; pose?: Partial<AvatarPose>; hand?: HandShape; scale?: number; mood?: Mood; speaking?: boolean; state: AvatarState; x: number; z?: number; yaw?: number; seed?: number; disguise?: ActiveDisguise; glider?: boolean; parked?: RideModel }
const eight = [...Array(8).keys()];
/** Side -1 asks and waves; side 1 listens, raises a brow, points and laughs. */
const exchange = (side: -1 | 1): ActorCue[] => {
  const other = () => ({ x: -side * 0.6, y: Y + 1.6, z: 0 }), look: ActorCue = { at: 0, duration: 6, op: "lookAt", target: other };
  return side < 0 ? [look, { at: 0.3, duration: 2, op: "pose", clip: "wave" }, { at: 0.3, duration: 2, op: "express", mood: "happy" },
    { at: 0.6, duration: 2.2, op: "talk", text: "Is this the line for the other line?" }, { at: 4.6, duration: 1.4, op: "express", mood: "happy" }]
    : [look, { at: 1.6, duration: 1.4, op: "express", mood: "skeptical" }, { at: 3, duration: 1.8, op: "pose", clip: "point" },
      { at: 4.4, duration: 1.6, op: "pose", clip: "laugh" }, { at: 4.4, duration: 1.6, op: "express", mood: "happy" }];
};
const stride = (speed: number, yaw: number, gap: number): Spot[] =>
  eight.map((i) => ({ state: { ...stand, speed, phase: (i / 8) * TAU }, x: (i - 3.5) * gap, yaw }));

/** Yaw 0 faces +z, where the camera is. dist is the camera's distance in meters. */
const ROWS: Record<string, { dist: number; spots: Spot[] }> = {
  // Front and rear, with the same gear and hair through the whole stride.
  ...Object.fromEntries(([["standing", 0], ["walking", CONFIG.student.walk], ["running", CONFIG.student.sprint]] as const).map(([name, speed]) =>
    [`female-${name}`, { dist: 4.6, spots: [0, Math.PI].flatMap((yaw, side) => [0, 1, 2].map((i) => ({
      state: { ...stand, speed, phase: i * Math.PI / 2, time: i * 2, idleT: speed ? 0 : i * 2 },
      x: (side * 3 + i - 2.5) * 0.97, yaw, look: { female: true, hairStyle: 4 },
    }))) }])),
  "gait-front": { dist: 6, spots: stride(CONFIG.avatar.gait.walkRef, 0, 0.9) },
  "gait-side": { dist: 6, spots: stride(CONFIG.avatar.gait.walkRef, Math.PI / 2, 0.9) },
  "run-side": { dist: 7.5, spots: stride(CONFIG.student.sprint, Math.PI / 2, 1.15) },
  // Setting off, braking, and turning right then left, each seen from the side and three quarters on.
  "weight": { dist: 7, spots: ([{ accel: 10 }, { accel: -10 }, { yawRate: 3 }, { yawRate: -3 }] as const).flatMap((input, i) => [Math.PI / 2, 0.5].map((yaw, n) => ({ state: { ...stand, ...input, speed: CONFIG.avatar.gait.walkRef, phase: Math.PI * 0.75 }, x: (i * 2 + n - 3.5) * 0.95, yaw }))) },
  // Every ride with a rider from the side and the front, then parked (the avatar is hidden).
  ...Object.fromEntries((["scooter", ...BIKES, "onewheel"] as RideModel[]).flatMap((ride) => ([["side", Math.PI / 2], ["front", 0], ["back", 2.6]] as const).map(([from, yaw]) =>
    [`rides-${ride}-${from}`, { dist: 3.6, spots: [{ state: { ...stand, speed: 5, ride, phase: 1.2 }, x: from === "side" ? -1 : -0.6, yaw }, { state: stand, x: from === "side" ? 1 : 0.6, yaw, parked: ride }] }]))),
  "clap": { dist: 6, spots: eight.map((i) => ({ state: { ...stand, emote: { kind: "clap", elapsed: 0.6 + (i * TAU) / (8 * CONFIG.emotes.clap.rate) } }, x: (i - 3.5) * 0.9 })) },
  // Close up: the grin, the tongue to each side, then both special characters.
  "faces-tongue": { dist: 1.7, spots: ([[0.45], [1.7, 0.25], [1.7, 0.5], [1.7, 0.75], ...DISGUISE_IDS.map((id) => [1.7, 0.25, id] as const)] as const).map(([from, turn = 0, disguise], i) => {
    const { rate, outAt } = CONFIG.emotes.tongue; // turn: how far into a full wag
    return { state: { ...stand, emote: { kind: "tongue", elapsed: turn ? outAt + (Math.round((from - outAt) * rate / TAU) + turn) * TAU / rate : from } }, x: (i - 2.5) * 0.42, scale: 1, disguise };
  }) },
  // Each emote over its length, one row per shot, three quarters on.
  ...Object.fromEntries(EMOTES.map((kind) => [`emote-${kind}`, { dist: 6.5, spots: [0.08, 0.2, 0.32, 0.45, 0.58, 0.7, 0.93].map((u, i) => ({ state: { ...stand, emote: { kind, elapsed: emoteSec(kind) * u } }, x: (i - 3) * 1.1, yaw: kind === "crawl" ? 1.1 : 0.5 })) }])),
  "pair": { dist: 2.4, spots: [{ state: stand, x: -0.6, yaw: Math.PI / 2 }, { state: { ...stand, emote: { kind: "wave", elapsed: 0.8 } }, x: 0.6, yaw: -Math.PI / 2, seed: 7 }] },
  "looks": { dist: 6, spots: [...Array(16).keys()].map((i) => ({ state: stand, x: ((i % 8) - 3.5) * 0.9, z: i < 8 ? 0 : -1.5, seed: 4242 + i })) },
  "specials": { dist: 5.5, spots: [...DISGUISE_IDS.map((disguise, i) => ({ state: stand, x: i * 1.3 - 2, disguise })), { state: { ...stand, grounded: false }, x: 2, glider: true }] },
  // Hand shapes close up, the chest, neck and shoulder joints, and deep bends at both height extremes.
  "hands": { dist: 2, spots: (["open", "relaxed", "grip", "fist", "point"] as const).map((hand, i) => ({ state: stand, x: (i - 2) * 0.62, hand, pose: { armOut: 0.45, outR: 0 } })) },
  "joints": { dist: 4.5, spots: [{ chestX: 0.6 }, { chestY: 0.7 }, { neckY: 1 }, { shrugL: 0.45, shrugR: 0.45 }, { armR: 1.4, twistR: 1.4, wristR: 0.9 }].map((pose, i) => ({ state: stand, x: (i - 2) * 1.1, pose })) },
  "bends": { dist: 6, spots: [0.93, 1.07].flatMap((scale, n) => [
    bend({ ...stand, seat: "chair" }, n * 4 - 3), bend({ ...stand, emote: { kind: "crawl", elapsed: 2 } }, n * 4 - 2),
    bend({ ...stand, web: "swing" }, n * 4 - 1), bend({ ...stand, pilot: true }, n * 4)].map((s) => ({ ...s, x: s.x * 0.95, scale }))) },
  // Close up faces: each mood, then the three open mouth shapes, then the special characters talking.
  "faces": { dist: 1.25, spots: (["neutral", "happy", "sad", "annoyed", "surprised", "worried", "skeptical"] as const).map((mood, i) => ({ state: stand, x: (i - 3) * 0.3, mood, scale: 1 })) },
  // The three face shapes on a shaved head, then the three brows, each with its own eye color.
  "faces-shapes": { dist: 0.9, spots: [0, 1, 2].map((i) => ({ state: stand, x: (i - 1) * 0.3, scale: 1, look: { faceShape: i, eyeColor: i, hairStyle: 6 } })) },
  "faces-brows": { dist: 0.9, spots: [0, 1, 2].map((i) => ({ state: stand, x: (i - 1) * 0.3, scale: 1, look: { brows: i, eyeColor: i + 3 } })) },
  // The two-shot from docs/plans/character-overhaul.md, played by scene cues and stopped at four moments (left to right).
  ...Object.fromEntries([0.8, 2.2, 3.8, 5.2].map((at, n) => [`exchange-${n + 1}`, { dist: 3.6, spots: ([-1, 1] as const).map((side) => ({
    state: stand, x: side * 0.6, yaw: -side * (Math.PI / 2 - 0.7), at, seed: side < 0 ? undefined : 7, cues: exchange(side) })) }])),
  // The same six students as the full body (front), the near crowd level and the far one, front and side.
  ...Object.fromEntries([["levels", 0], ["levels-side", Math.PI / 2]].map(([name, yaw]) => [name, { dist: 7, spots: ([undefined, 1, 2] as const).flatMap((level, row) =>
    [3, 8, 19, 21, 33, 40].map((seed, i) => ({ state: stand, seed, level, yaw: yaw as number, x: (i - 2.5) * 0.75 + (row - 1) * 4.7 }))) }])),
  // Close up: full body and near level of two students, side by side.
  "levels-near": { dist: 3.2, spots: [3, 21].flatMap((seed, i) => ([undefined, 1] as const).map((level, k) => ({ state: stand, seed, level, yaw: 0.4, x: (i * 2 + k - 1.5) * 0.7 }))) },
  // The two special characters mid-word: closed, part open, spread, round, wide open.
  ...Object.fromEntries(DISGUISE_IDS.map((disguise) => [`talk-${disguise}`, { dist: 1.15, spots: [[0, 0], [0.3, 0], [0.5, 0.8], [0.75, -0.8], [1, 0]].map(([mouthOpen, mouthWide], i) => ({ state: stand, disguise, x: (i - 2) * 0.4, pose: { mouthOpen, mouthWide } })) }])),
  "mouths": { dist: 0.9, spots: (["a", "e", "o"] as const).map((v, i) => ({ state: stand, x: (i - 1) * 0.34, pose: { mouthOpen: v === "a" ? 0.6 : v === "e" ? 0.45 : 0.75, mouthWide: v === "a" ? 0 : v === "e" ? 0.8 : -0.8 } })) },
  "special-faces": { dist: 1.3, spots: DISGUISE_IDS.flatMap((disguise, n) => [0, 1].map((i) => ({ state: stand, disguise, x: (n * 2 + i) * 0.45 - 0.68, pose: i ? { mouthOpen: 0.9, smile: -0.5, browInner: -1 } : {} }))) },
};
// Uncovered hair, the optional accessories, then every hat, bag and scarf swatch.
for (const female of [false, true]) for (const rear of [false, true]) for (const row of [0, 1, 2, 3, 4]) {
  const name = `wardrobe-${female ? "female" : "male"}-${rear ? "rear" : "front"}-${row + 1}`;
  const spots = HAIR_STYLES.slice((row % 2) * 7, (row % 2) * 7 + 7).map((_, col) => {
    const i = (row % 2) * 7 + col, extras = row === 2;
    const look = { female, hairStyle: i, top: i % 4, bottom: i % 3, shoes: (i + row) % 3, bag: extras ? (col + 1) % 4 : 0,
      cloth: i % 12, bottomColor: i % 9, shoeColor: i % 8, bagColor: i % 9, hair: i % 10,
      hat: extras ? col % 4 : 0, hatColor: (i + 3) % 12, glasses: extras ? col % 4 : 0,
      headphones: +(extras && col % 2 === 0), scarf: +(extras && col % 3 === 1), scarfColor: (i + 2) % 12, cup: +(extras && col === 3) };
    if (row >= 3) {
      const swatch = (row - 3) * 7 + col;
      look.bag = 1 + swatch % 3;
      look.bagColor = swatch % BAG_COLORS.length;
      look.hat = 1 + swatch % 3;
      look.hatColor = swatch % CLOTH_COLORS.length;
      look.scarf = 1;
      look.scarfColor = (swatch + 4) % CLOTH_COLORS.length;
    }
    return { state: stand, x: (col - 3) * 0.85, yaw: rear ? Math.PI : 0, look };
  });
  ROWS[name] = { dist: 4.3, spots };
}
for (const female of [false, true]) {
  const looks = (i: number) => ({ female, hairStyle: 12, top: i % 4, bottom: 2, shoes: i % 3, bag: (i + 1) % 4,
    hat: i % 4, glasses: i % 4, headphones: 1, scarf: 1, cup: 1, scarfColor: 6 });
  const body = female ? "female" : "male";
  ROWS[`fit-${body}-run`] = { dist: 6.5, spots: stride(CONFIG.student.sprint, 0.85, 1).map((s, i) => ({ ...s, look: looks(i) })) };
  ROWS[`fit-${body}-emotes`] = { dist: 6.5, spots: EMOTES.map((kind, i) => ({
    state: { ...stand, emote: { kind, elapsed: emoteSec(kind) / 2 } }, x: (i - 3.5) * 1.05, yaw: -0.65, look: looks(i),
  })) };
}
// Keep the same visitors on both sides of the shuttle ride.
for (const name of ["campus", "night", "close"]) {
  ROWS["broadway-" + name] = { dist: 4.3, spots: eight.map((i) => {
    const seed = [15, 7, 24, 40, 6, 25, 51, 11][i]!, base = randomLook(mulberry32(seed));
    return { seed, state: stand, x: (i - 3.5) * 0.79, level: name === "close" ? undefined : 1,
      look: name === "campus" ? base : broadwayLook(base, seed + 500) };
  }) };
}
export const SHOTS = Object.keys(ROWS);
/** Only the floor, for modelStage.ts. */
ROWS["none"] = { ...ROWS["pair"]!, spots: [] };

export interface StageGame { scene: Scene; systems: object[] }
export interface StageWalker { rescue(x: number, y: number, z: number): void; setFixedView(v: { pos: number[]; target: number[] }): void }

let rides: TransformNode[] = [];
let live: Avatar[] = [], crowds: PeopleRenderer[] = [];
/** Poses one row and aims the camera at it. Returns the frame number it was set up on. */
export function shoot(name: string, game: StageGame, walker: StageWalker): number {
  const { scene } = game, row = ROWS[name]!;
  if (!scene.getMeshByName("stageFloor")) {
    const floor = MeshBuilder.CreateGround("stageFloor", { width: 30, height: 12 }, scene);
    const mat = new StandardMaterial("stageFloor", scene);
    mat.diffuseColor = new Color3(0.45, 0.45, 0.42);
    mat.specularColor = Color3.Black();
    floor.material = mat;
    floor.position.y = Y;
    walker.rescue(0, 0, -60); // the player stays out of frame
  }
  for (const a of live) a.dispose();
  for (const c of crowds) c.dispose();
  for (const r of rides) r.dispose();
  crowds = []; rides = [];
  live = row.spots.map((s) => {
    const look = { ...(s.seed === undefined ? defaultLook() : randomLook(mulberry32(s.seed))), ...s.look };
    const player = s.seed === undefined || name === "looks";
    const a = new Avatar(scene, look, player ? "player" : !s.level, s.disguise ?? null);
    a.setGlider(s.glider === true);
    a.place(s.x, Y, s.z ?? 0, s.yaw ?? 0);
    const cup = !!(look.cup && a.player && !s.cues && !s.state.emote);
    let pose = { ...avatarPose({ ...s.state, cup, player: a.player && !s.cues }), ...s.pose };
    if (s.hand) pose = setHand(pose, 1, s.hand);
    if (s.mood) pose = addMood(pose, s.mood);
    if (s.cues) {
      const p = play({ avatar: () => a }, s.cues)!;
      p.paused = true;
      p.seek(s.at!);
    }
    a.apply(pose, 0, cup);
    a.updateFace(0);
    const model = s.parked ?? s.state.ride;
    if (model) {
      const rig = buildRide(scene, model);
      rig.root.position.set(s.x, Y, s.z ?? 0); rig.root.rotation.y = s.yaw ?? 0;
      turnPedals(rig.pedals, model, s.state.phase);
      rides.push(rig.root);
      a.setRiding(true); a.setVisible(!s.parked);
    }
    if (s.scale) a.root.scaling.setAll(s.scale);
    if (s.level) {
      const people = new PeopleRenderer(scene, [look], () => false);
      a.root.computeWorldMatrix(true);
      for (const n of a.root.getDescendants(false) as TransformNode[]) n.computeWorldMatrix(true);
      people.write(0, s.level, a, { phone: false, umbrella: false });
      people.flush();
      crowds.push(people);
    }
    return a;
  });
  const face = /faces|mouths|talk-/.test(name), eye = face ? (name === "special-faces" || name.startsWith("talk-") ? 1.74 : 1.6) : name === "hands" ? 0.8 : 0.9;
  walker.setFixedView({ pos: [0, Y + eye + (face ? 0 : 0.4), row.dist], target: [0, Y + eye, 0] });
  return scene.getFrameId();
}
