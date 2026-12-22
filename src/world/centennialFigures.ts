// Stylized bronze figures for the Centennial Park monuments. No faces or likenesses. Pure, no Babylon imports.
// Drawn about 1.8 m tall in the kit's frame, facing +z; the caller scales them.
import type { Sculpt, Tone } from "./sculptKit";

type Hand = readonly [number, number, number];
const head = (s: Sculpt, tone: Tone, x = 0, y = 1.68, z = 0.02): void => {
  s.limb([[x, y - 0.2, z - 0.02, 0.062], [x, y - 0.08, z, 0.056]], 8, tone);
  s.ball(x, y, z, 0.088, 0.12, 0.102, tone, 10);
};
/** Sleeve from the shoulder through a bent elbow to a hand. */
const arm = (s: Sculpt, side: number, hand: Hand, tone: Tone, thick = 1): void => {
  const sx = side * 0.19, elbow: Hand = [(sx + hand[0]) / 2 + side * 0.07, (1.42 + hand[1]) / 2 - 0.07, hand[2] / 2 - 0.03];
  s.limb([[sx, 1.43, 0, 0.066 * thick], [elbow[0], elbow[1], elbow[2], 0.056 * thick], [...hand, 0.04 * thick]], 8, tone);
  s.ball(hand[0], hand[1] - 0.02, hand[2], 0.038, 0.052, 0.04, tone, 6);
};

export interface GownPose { left: Hand; right: Hand; hat: "wide" | "small"; stride?: number }
/** Woman in a 1910s walking suit: long flared skirt, jacket and hat. */
export function gownFigure(s: Sculpt, { left, right, hat, stride = 0 }: GownPose, tone: Tone): void {
  s.stack([[0, 0.27, 0.29, 0, stride], [0.06, 0.28, 0.3, 0, stride], [0.45, 0.225, 0.225, 0, stride * 0.6], [0.8, 0.195, 0.175], [0.98, 0.15, 0.125], [1.08, 0.142, 0.12], [1.22, 0.178, 0.142, 0, 0.012], [1.38, 0.195, 0.128], [1.47, 0.16, 0.1], [1.52, 0.07, 0.066]], 14, tone);
  s.stack([[0.86, 0.225, 0.2], [0.9, 0.228, 0.203], [1.02, 0.165, 0.138], [1.06, 0.155, 0.13]], 14, tone); // jacket skirt
  for (const side of [-1, 1]) s.ball(side * 0.09, 0.03, 0.27 + stride, 0.05, 0.035, 0.1, tone, 6);
  arm(s, -1, left, tone); arm(s, 1, right, tone);
  head(s, tone);
  const brim = hat === "wide" ? 0.21 : 0.15;
  s.lathe(0, 1.735, 0.01, [[0, 0], [brim, 0.012], [brim, 0.03], [0.115, 0.045], [0.105, 0.12], [0.07, 0.145], [0, 0.148]], 14, tone);
}

/** Man in a long frock coat, one hand on a draped chair back. */
export function coatFigure(s: Sculpt, tone: Tone): void {
  for (const side of [-1, 1]) {
    s.limb([[side * 0.1, 0.05, side * 0.04, 0.062], [side * 0.1, 0.45, side * 0.02, 0.074], [side * 0.09, 0.9, 0, 0.1]], 8, tone);
    s.ball(side * 0.11, 0.04, 0.07 + side * 0.04, 0.055, 0.045, 0.14, tone, 8);
  }
  s.stack([[0.52, 0.235, 0.175], [0.56, 0.24, 0.18], [0.86, 0.205, 0.155], [1.02, 0.18, 0.14], [1.22, 0.215, 0.155], [1.4, 0.225, 0.14], [1.49, 0.17, 0.11], [1.54, 0.075, 0.07]], 14, tone);
  arm(s, 1, [0.2, 0.98, 0.17], tone, 1.1);
  arm(s, -1, [-0.36, 1.03, 0.06], tone, 1.1);
  head(s, tone, 0, 1.7);
  s.stack([[0, 0.17, 0.2, -0.42, -0.04], [0.4, 0.15, 0.18, -0.42, -0.04], [0.85, 0.13, 0.15, -0.4, -0.02], [1, 0.08, 0.11, -0.39, 0]], 10, tone); // drapery over the chair
}

/** Young man seated on a rock, forearms on his knees. */
export function seatedFigure(s: Sculpt, tone: Tone): void {
  s.stack([[0, 0.5, 0.44], [0.2, 0.46, 0.4, 0.02, -0.04], [0.42, 0.34, 0.3, 0, -0.1], [0.5, 0.2, 0.2, 0, -0.1]], 9, tone);
  for (const side of [-1, 1]) {
    s.limb([[side * 0.1, 0.56, -0.02, 0.1], [side * 0.17, 0.62, 0.38, 0.082], [side * 0.18, 0.3, 0.42, 0.064], [side * 0.18, 0.02, 0.46, 0.055]], 8, tone);
    s.ball(side * 0.18, 0.02, 0.53, 0.055, 0.045, 0.13, tone, 8);
  }
  s.stack([[0.48, 0.19, 0.17, 0, -0.04], [0.7, 0.175, 0.14, 0, -0.02], [0.92, 0.205, 0.145, 0, 0.03], [1.06, 0.2, 0.12, 0, 0.07], [1.13, 0.08, 0.07, 0, 0.09]], 12, tone);
  s.limb([[-0.2, 1.05, 0.06, 0.066], [-0.25, 0.82, 0.24, 0.054], [-0.12, 0.72, 0.46, 0.042]], 8, tone);
  s.limb([[0.2, 1.05, 0.06, 0.066], [0.27, 0.86, 0.27, 0.054], [0.1, 1.12, 0.3, 0.042]], 8, tone); // chin on hand
  head(s, tone, 0, 1.3, 0.13);
  s.lathe(0, 1.36, 0.12, [[0, 0], [0.17, 0.01], [0.17, 0.025], [0.1, 0.04], [0.09, 0.11], [0, 0.13]], 12, tone);
}

/** Winged, cloaked figure kneeling over a reclining one. */
export function mournerGroup(s: Sculpt, tone: Tone): void {
  s.stack([[0, 0.72, 0.62, 0, -0.05], [0.12, 0.7, 0.6, 0, -0.05], [0.22, 0.56, 0.46, 0, -0.1]], 12, tone); // rough ground
  s.stack([[0.18, 0.34, 0.36, 0.12, -0.22], [0.5, 0.3, 0.3, 0.12, -0.2], [0.82, 0.21, 0.19, 0.08, -0.14], [1.08, 0.23, 0.17, 0.05, -0.08], [1.2, 0.17, 0.12, 0.04, -0.04], [1.26, 0.07, 0.07, 0.03, -0.02]], 12, tone);
  head(s, tone, 0.01, 1.42, 0.04);
  s.limb([[0.24, 1.13, -0.08, 0.07], [0.34, 0.85, 0.12, 0.058], [0.14, 0.62, 0.32, 0.045]], 8, tone);
  s.limb([[-0.16, 1.13, -0.04, 0.07], [-0.34, 0.86, 0.14, 0.058], [-0.3, 0.6, 0.3, 0.045]], 8, tone);
  // Cloak or wing sweeping back from the shoulders.
  for (const side of [-1, 1]) s.limb([[side * 0.1, 1.2, -0.14, 0.1], [side * 0.3, 1.24, -0.42, 0.24], [side * 0.36, 0.86, -0.6, 0.3], [side * 0.3, 0.4, -0.58, 0.2], [side * 0.24, 0.14, -0.5, 0.08]], 8, tone, 0.35);
  // The fallen figure across the front.
  s.limb([[-0.56, 0.42, 0.3, 0.12], [-0.28, 0.5, 0.3, 0.16], [0.02, 0.4, 0.34, 0.13], [0.34, 0.42, 0.4, 0.1], [0.5, 0.24, 0.44, 0.07], [0.68, 0.06, 0.46, 0.055]], 9, tone);
  s.ball(-0.68, 0.52, 0.3, 0.1, 0.1, 0.11, tone, 9);
  s.limb([[-0.4, 0.5, 0.42, 0.06], [-0.44, 0.24, 0.54, 0.05], [-0.36, 0.04, 0.58, 0.04]], 7, tone);
}
