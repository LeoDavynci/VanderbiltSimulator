// Articulated low-poly hand: a palm on the wrist, then a thumb, four separate fingers of two segments each.
// Pure geometry in each joint's own space, fingers down -y and thumb forward (+z), the same for both sides.
import { CONFIG } from "../core/config";
import { box, move, rotX, type Geo } from "./bodyShapes";
import type { AvatarPose } from "./avatarAnim";

export const FINGERS = ["thumb", "index", "middle", "ring", "pinky"] as const;
export type Finger = typeof FINGERS[number];
type V3 = readonly [number, number, number];
const THUMB_TILT = 0.35, THUMB_LEN = 0.034;

/** base: the knuckle relative to the wrist. tip: the middle joint relative to the knuckle. */
export const FINGER_JOINTS: Readonly<Record<Finger, { base: V3; tip: V3; geo: Geo; tipGeo: Geo }>> = {
  thumb: { base: [0, -0.022, 0.038], tip: [0, -THUMB_LEN * Math.cos(THUMB_TILT), THUMB_LEN * Math.sin(THUMB_TILT)],
    geo: move(box(0.022, THUMB_LEN, 0.022, 0, -THUMB_LEN / 2, 0), rotX(-THUMB_TILT)),
    tipGeo: move(box(0.019, 0.028, 0.019, 0, -0.014, 0), rotX(-THUMB_TILT)) },
  index: { base: [0, -0.085, 0.026], tip: [0, -0.036, 0], geo: box(0.022, 0.038, 0.022, 0, -0.018, 0), tipGeo: box(0.02, 0.032, 0.02, 0, -0.016, 0) },
  middle: { base: [0, -0.085, 0.005], tip: [0, -0.039, 0], geo: box(0.022, 0.041, 0.018, 0, -0.0195, 0), tipGeo: box(0.02, 0.035, 0.016, 0, -0.0175, 0) },
  ring: { base: [0, -0.085, -0.012], tip: [0, -0.035, 0], geo: box(0.021, 0.037, 0.016, 0, -0.0175, 0), tipGeo: box(0.019, 0.031, 0.014, 0, -0.0155, 0) },
  pinky: { base: [0, -0.082, -0.029], tip: [0, -0.029, 0], geo: box(0.018, 0.031, 0.014, 0, -0.0145, 0), tipGeo: box(0.016, 0.024, 0.012, 0, -0.012, 0) },
};
export const PALM: Geo = box(0.028, 0.09, 0.074, 0, -0.045, 0.004);

export type HandShape = keyof typeof CONFIG.avatar.hands;
/** The pose with one hand (0 left, 1 right) set to a preset shape. */
export function setHand(p: AvatarPose, side: 0 | 1, shape: HandShape): AvatarPose {
  const h = CONFIG.avatar.hands[shape];
  return side === 0 ? { ...p, thumbL: h.thumb, indexL: h.index, curlL: h.mitten } : { ...p, thumbR: h.thumb, pairR: 0, indexR: h.index, curlR: h.mitten };
}
