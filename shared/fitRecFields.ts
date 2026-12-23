import type { FittedSign, GroundPaint, Pavement, Slab, SlabTone } from "./buildingSpecs";
import { frame, paintText, paintVee, type Frame as SiteFrame } from "./sportsKit";

// Playing fields round the Vanderbilt Recreation and Wellness Center, drawn in the rec center grid (6.1 degrees, u north, w east).
// Field outlines from the OSM pitches (way/647890100 track infield, way/544658954 soccer, way/544658955 grass practice, way/544597211
// turf practice, way/544658952 and way/544658953 south recreation fields), whose plaza fill is dropped in src/world/paths.ts.
// Markings follow standard dimensions; tower, fence and bleacher positions are read from the aerial references (estimate).
// Yard numbers, the V and the end zone name follow the October 2025 aerials (drawn as strokes, shared/sportsKit.ts).

export type Pt = [number, number];
/** Maps a field's local frame (a along the long axis, c across it) to grid (u, w). */
export interface Frame { u: number; w: number; axis: "u" | "w" }

const LINE = 0.2; // painted line width: wider than the real 0.1 to 0.12 so lines survive the pixel renderer at a distance
const TRACK_LINE = 0.1;

export const local = (f: Frame, a: number, c: number): Pt => (f.axis === "u" ? [f.u + a, f.w + c] : [f.u + c, f.w + a]);

/** Quad of the given width centred on the segment p to q (grid). */
export function strip(p: Pt, q: Pt, width: number): Pt[] {
  const du = q[0] - p[0], dw = q[1] - p[1], len = Math.hypot(du, dw) || 1;
  const nu = (-dw / len) * (width / 2), nw = (du / len) * (width / 2);
  return [[p[0] + nu, p[1] + nw], [q[0] + nu, q[1] + nw], [q[0] - nu, q[1] - nw], [p[0] - nu, p[1] - nw]];
}

/** Annulus sector from angle t0 to t1 (degrees, 0 along +a, 90 along +c) about local centre (a, c), radii r0 < r1. */
export function arcBand(f: Frame, a: number, c: number, r0: number, r1: number, t0: number, t1: number, n = 24): Pt[] {
  const ring = (r: number) => Array.from({ length: n + 1 }, (_, i) => {
    const t = ((t0 + ((t1 - t0) * i) / n) * Math.PI) / 180;
    return local(f, a + r * Math.cos(t), c + r * Math.sin(t));
  });
  return [...ring(r1), ...ring(r0).reverse()];
}

/** Disc sector (fan) from t0 to t1 about local (a, c). */
export function fan(f: Frame, a: number, c: number, r: number, t0: number, t1: number, n = 16): Pt[] {
  const arc = Array.from({ length: n + 1 }, (_, i) => {
    const t = ((t0 + ((t1 - t0) * i) / n) * Math.PI) / 180;
    return local(f, a + r * Math.cos(t), c + r * Math.sin(t));
  });
  return t1 - t0 >= 360 ? arc.slice(0, n) : [local(f, a, c), ...arc];
}

const rectPts = (u: [number, number], w: [number, number]): Pt[] => [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]];
const paint = (points: Pt[], tone: SlabTone, layer: number): GroundPaint => ({ points, tone, layer });
const line = (f: Frame, a0: number, c0: number, a1: number, c1: number, layer = 1, width = LINE): GroundPaint =>
  paint(strip(local(f, a0, c0), local(f, a1, c1), width), "recLine", layer);
const circle = (f: Frame, a: number, c: number, r: number, t0: number, t1: number, layer = 1): GroundPaint =>
  paint(arcBand(f, a, c, r - LINE / 2, r + LINE / 2, t0, t1, 24), "recLine", layer);

/** Box in a field's local frame (a and c ranges), standing on the terrain, optionally raised by rise. */
function box(f: Frame, a: [number, number], c: [number, number], h: number, tone: SlabTone, rise?: number): Slab {
  const p = local(f, a[0], c[0]), q = local(f, a[1], c[1]);
  const u: [number, number] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])], w: [number, number] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
  return rise === undefined ? { u, w, h, tone, onGround: true } : { u, w, h, tone, onGround: true, rise };
}

/** Soccer markings for a pitch of length l and width wd centred on the frame (penalty and goal areas, centre circle, arcs). */
export function soccerLines(f: Frame, l: number, wd: number, layer = 1): GroundPaint[] {
  const a = l / 2, c = wd / 2, out: GroundPaint[] = [
    line(f, -a, -c, a, -c, layer), line(f, -a, c, a, c, layer), line(f, -a, -c, -a, c, layer), line(f, a, -c, a, c, layer), line(f, 0, -c, 0, c, layer),
    circle(f, 0, 0, 9.15, 0, 180, layer), circle(f, 0, 0, 9.15, 180, 360, layer),
  ];
  for (const s of [-1, 1]) {
    const box16 = s * (a - 16.5), box5 = s * (a - 5.5), spot = s * (a - 11);
    out.push(line(f, box16, -20.16, box16, 20.16, layer), line(f, s * a, -20.16, box16, -20.16, layer), line(f, s * a, 20.16, box16, 20.16, layer));
    out.push(line(f, box5, -9.16, box5, 9.16, layer), line(f, s * a, -9.16, box5, -9.16, layer), line(f, s * a, 9.16, box5, 9.16, layer));
    const t = (Math.acos(5.5 / 9.15) * 180) / Math.PI; // the arc outside the penalty box
    out.push(s > 0 ? circle(f, spot, 0, 9.15, 180 - t, 180 + t, layer) : circle(f, spot, 0, 9.15, -t, t, layer));
  }
  return out;
}

/** Two white soccer goals (posts, crossbar, back posts and back bar) on the ends of a pitch of length l. */
export function soccerGoals(f: Frame, l: number, depth = 1.5): Slab[] {
  const out: Slab[] = [];
  for (const s of [-1, 1]) {
    const a = s * (l / 2 + 0.06), back = s * (l / 2 + depth), lo = Math.min(a, back), hi = Math.max(a, back);
    for (const c of [-3.72, 3.66]) {
      out.push(box(f, [a - 0.06, a + 0.06], [c, c + 0.06], 2.44, "recLine"));
      out.push(box(f, [back - 0.04, back + 0.04], [c, c + 0.06], 1.9, "recLine"));
      out.push(box(f, [lo, hi], [c, c + 0.06], 0.05, "recLine", 1.85)); // net frame top side bar
    }
    out.push(box(f, [a - 0.06, a + 0.06], [-3.72, 3.72], 0.12, "recLine", 2.32));
    out.push(box(f, [back - 0.04, back + 0.04], [-3.72, 3.72], 0.06, "recLine", 1.84));
  }
  return out;
}

/** A light tower: steel mast, a dark frame and a lamp face turned to the field. */
export function lightTower(u: number, w: number, h: number): Slab[] {
  const half = h > 20 ? 0.35 : 0.22, head = h > 20 ? 1.6 : 1.1;
  return [
    { u: [u - half, u + half], w: [w - half, w + half], h, tone: "recPole", onGround: true },
    { u: [u - head, u + head], w: [w - head, w + head], h: h > 20 ? 1.4 : 0.9, tone: "recPole", onGround: true, rise: h - 0.2 },
    { u: [u - head + 0.15, u + head - 0.15], w: [w - head + 0.15, w + head - 0.15], h: 0.12, tone: "recLamp", onGround: true, rise: h - 0.32 },
  ];
}

/** Posts every spacing meters along a polyline, with a top rail of the given height between them (segments follow the terrain). */
export function postFence(line: Pt[], spacing: number, h: number, tone: SlabTone, rail: boolean): Slab[] {
  const out: Slab[] = [];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / spacing));
    for (let k = 0; k <= n; k++) {
      if (k === 0 && i > 1) continue;
      const u = p[0] + ((q[0] - p[0]) * k) / n, w = p[1] + ((q[1] - p[1]) * k) / n;
      out.push({ u: [u - 0.04, u + 0.04], w: [w - 0.04, w + 0.04], h, tone, onGround: true });
      if (rail && k > 0) {
        const pu = p[0] + ((q[0] - p[0]) * (k - 1)) / n, pw = p[1] + ((q[1] - p[1]) * (k - 1)) / n;
        out.push({ u: [Math.min(u, pu) - 0.025, Math.max(u, pu) + 0.025], w: [Math.min(w, pw) - 0.025, Math.max(w, pw) + 0.025], h: 0.05, tone, onGround: true, rise: h - 0.08 });
      }
    }
  }
  return out;
}

/** A solid windscreen along an axis-aligned line, cut into short panels so each panel sits on the terrain. */
export function windscreen(a: Pt, b: Pt, h: number, panel = 3.7): Slab[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / panel));
  return Array.from({ length: n }, (_, i): Slab => {
    const p: Pt = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], q: Pt = [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n];
    return { u: [Math.min(p[0], q[0]) - 0.03, Math.max(p[0], q[0]) + 0.03], w: [Math.min(p[1], q[1]) - 0.03, Math.max(p[1], q[1]) + 0.03], h, tone: "recScreen", onGround: true };
  });
}

/** Three-row aluminium bleacher, rows climbing toward +c (local frame), length along a. */
function bleacher(f: Frame, a: [number, number], c0: number, dir: 1 | -1): Slab[] {
  const face = `${dir > 0 ? "-" : "+"}${f.axis === "u" ? "w" : "u"}` as const; // back down the rows, to the field
  return [0, 1, 2].map((i) => ({ ...box(f, a, [c0 + dir * 0.8 * i, c0 + dir * 0.8 * (i + 1)], 0.45 * (i + 1), "recBench"), sit: { face, height: 0.45 } }));
}

// Track and field (west of the building): 8 lanes of 1.22 m round the OSM infield, curve centres on the infield ends.
const TRACK_W = -547.05, TRACK_S = -969.7, TRACK_N = -872.1, TRACK_R = 31.55, LANES = 8, LANE = 1.22;
const TRACK_OUT = TRACK_R + LANES * LANE;
const north: Frame = { u: TRACK_N, w: TRACK_W, axis: "u" }, south: Frame = { u: TRACK_S, w: TRACK_W, axis: "u" };
const infield: Frame = { u: (TRACK_S + TRACK_N) / 2, w: TRACK_W, axis: "u" };
const trackPaint: GroundPaint[] = [
  paint(rectPts([TRACK_S, TRACK_N], [TRACK_W + TRACK_R, TRACK_W + TRACK_OUT]), "recTrack", 0),
  paint(rectPts([TRACK_S, TRACK_N], [TRACK_W - TRACK_OUT, TRACK_W - TRACK_R]), "recTrack", 0),
  paint(arcBand(north, 0, 0, TRACK_R, TRACK_OUT, -90, 90, 40), "recTrack", 0),
  paint(arcBand(south, 0, 0, TRACK_R, TRACK_OUT, 90, 270, 40), "recTrack", 0),
  paint(fan(north, 0, 0, TRACK_R, -90, 90, 32), "recApron", 0), // grey apron in the north D (Earth top), estimate
  // South D: a tan throwing sector with its circle; a tan jump runway over the east lanes by the south curve (aerial), estimate.
  paint(fan(south, -11.3, -15.0, 22, 105, 140, 12), "recSand", 0),
  paint(fan(south, -11.3, -15.0, 1.6, 0, 360, 16), "recApron", 1),
  paint(rectPts([-976, -958], [TRACK_W + TRACK_R + 3.4, TRACK_W + TRACK_OUT - 0.6]), "recRunway", 1),
];
const trackLines: GroundPaint[] = Array.from({ length: LANES + 1 }, (_, k) => TRACK_R + k * LANE).flatMap((r) => [
  paint(strip([TRACK_S, TRACK_W + r], [TRACK_N, TRACK_W + r], TRACK_LINE), "recLine", 2),
  paint(strip([TRACK_S, TRACK_W - r], [TRACK_N, TRACK_W - r], TRACK_LINE), "recLine", 2),
  paint(arcBand(north, 0, 0, r - TRACK_LINE / 2, r + TRACK_LINE / 2, -90, 90, 40), "recLine", 2),
  paint(arcBand(south, 0, 0, r - TRACK_LINE / 2, r + TRACK_LINE / 2, 90, 270, 40), "recLine", 2),
]);
// Finish line across the east lanes at the north end of the home straight.
trackLines.push(paint(strip([TRACK_N - 0.1, TRACK_W + TRACK_R], [TRACK_N - 0.1, TRACK_W + TRACK_OUT], 0.3), "recLine", 2));
const trackSite: Slab[] = [
  ...soccerGoals(infield, 100),
  // Stepped aluminium bleachers along the east straight in 15 m sections, rows climbing east (aerial), estimate.
  ...[-960, -945, -930, -915, -900].flatMap((u) => bleacher({ u: 0, w: 0, axis: "u" }, [u, u + 14.4], -504.6, 1)),
];

// North soccer field (natural grass), dark windscreen on the south side, chain-link fence east and north, four corner towers.
const SOC: Frame = { u: -791.45, w: -405.1, axis: "u" };
const socPaint = [
  ...soccerLines(SOC, 105, 68),
  ...[[-17, -22], [17, 21]].flatMap(([a, c]) => [paintVee(frame(6.1, 0, 0, 6.1), SOC.u + a!, SOC.w + c!, 3.4, "-b", "recLine", 1), paintVee(frame(6.1, 0, 0, 6.1), SOC.u + a!, SOC.w + c!, 2.3, "-b", "recTurf", 2)]),
];
const socSite: Slab[] = [
  ...soccerGoals(SOC, 105),
  ...[[-847.4, -441.1], [-847.4, -369.1], [-735.5, -441.1], [-735.5, -369.1]].flatMap(([u, w]) => lightTower(u!, w!, 25)),
  ...windscreen([-850.5, -441.9], [-850.5, -366.3], 2.4),
  ...postFence([[-850.5, -366.3], [-733.4, -366.3], [-733.4, -441.9]], 3, 2.4, "recPole", true),
];

const GRID_FRAME: SiteFrame = frame(6.1, 0, 0, 6.1); // a = u, b = w
/** Yard numbers down both sidelines, bottoms toward the sideline: fifty is the u of the 50 yard line, steps the numbered lines kept. */
const yardNumbers = (fifty: number, w: number, steps: readonly number[]): GroundPaint[] => steps.flatMap((k) => {
  const text = String(50 - 10 * Math.abs(k)), u = fifty + k * 9.144;
  return [paintText(GRID_FRAME, u, w - 16.6, text, 2.3, "+b", "recLine", 2, 0.6, 0.3), paintText(GRID_FRAME, u, w + 16.6, text, 2.3, "-b", "recLine", 2, 0.6, 0.3)].flat();
});
/** Short hash marks every yard at the two college hash lines. */
const hashes = (from: number, to: number, w: number): GroundPaint[] => {
  const out: GroundPaint[] = [];
  for (let u = from + 0.9144; u < to - 0.1; u += 0.9144) for (const d of [-6.1, 6.1]) out.push(paint(strip([u, w + d - 0.3], [u, w + d + 0.3], 0.1), "recLine", 1));
  return out;
};

// Practice football field (turf): yard lines every 5 yards, sidelines, a yellow goalpost at the north end.
const PRAC_U = -773.9, PRAC_W = -487.2, YARD5 = 4.572;
const pracPaint: GroundPaint[] = [
  { ...paint(rectPts([-816, -731], [-512.5, -460.6]), "hawkTurf", 0), paved: true }, // mown grass, lighter than the turf field beside it
  ...Array.from({ length: 19 }, (_, i) => PRAC_U + (i - 9) * YARD5).map((u) => paint(strip([u, PRAC_W - 24.38], [u, PRAC_W + 24.38], LINE), "recLine", 1)),
  paint(strip([PRAC_U - 9 * YARD5, PRAC_W - 24.38], [PRAC_U + 9 * YARD5, PRAC_W - 24.38], LINE), "recLine", 1),
  paint(strip([PRAC_U - 9 * YARD5, PRAC_W + 24.38], [PRAC_U + 9 * YARD5, PRAC_W + 24.38], LINE), "recLine", 1),
  ...yardNumbers(PRAC_U + 3 * YARD5, PRAC_W, [-4, -3, -2, -1, 0, 1, 2]), ...hashes(PRAC_U - 9 * YARD5, PRAC_U + 9 * YARD5, PRAC_W),
];
// The goalpost takes field goals (src/modes/kick.ts), so it is the stadium's size: crossbar centre 3.18 m, uprights 2.82 m out, tops 10.65 m.
const POST_U = -729.6;
/** Where the kicks go: the middle of the goal line, and how far the mown grass reaches to each side and back from it (grid meters). */
export const PRAC_GOAL = { grid: 6.1, u: POST_U, w: PRAC_W, halfW: 25.3, length: 86.4 } as const;
const pracSite: Slab[] = [
  { u: [POST_U - 0.13, POST_U + 0.13], w: [PRAC_W - 0.13, PRAC_W + 0.13], h: 3.1, tone: "recYellow", onGround: true },
  { u: [POST_U - 0.13, POST_U + 0.13], w: [PRAC_W - 2.93, PRAC_W + 2.93], h: 0.26, tone: "recYellow", onGround: true, rise: 3.05 },
  ...[-2.82, 2.82].map((s): Slab => ({ u: [POST_U - 0.11, POST_U + 0.11], w: [PRAC_W + s - 0.11, PRAC_W + s + 0.11], h: 7.47, tone: "recYellow", onGround: true, rise: 3.18 })),
];

// Artificial turf practice field west of the grass field: turf to the OSM outline, a white border, sidelines and yard lines.
const TURF_U: [number, number] = [-807.3, -701.3], TURF_W: [number, number] = [-576, -521.7];
const TF_U = -754.3, TF_W = -548.85;
const turfPaint: GroundPaint[] = [
  { ...paint(rectPts(TURF_U, TURF_W), "recTurf", 0), paved: true },
  ...[[TURF_U[0] + 1, TURF_W[0] + 1, TURF_U[1] - 1, TURF_W[0] + 1], [TURF_U[0] + 1, TURF_W[1] - 1, TURF_U[1] - 1, TURF_W[1] - 1],
    [TURF_U[0] + 1, TURF_W[0] + 1, TURF_U[0] + 1, TURF_W[1] - 1], [TURF_U[1] - 1, TURF_W[0] + 1, TURF_U[1] - 1, TURF_W[1] - 1]]
    .map(([u0, w0, u1, w1]) => paint(strip([u0!, w0!], [u1!, w1!], 0.3), "recLine", 1)),
  ...Array.from({ length: 21 }, (_, i) => TF_U + (i - 10) * YARD5).map((u) => paint(strip([u, TF_W - 24.38], [u, TF_W + 24.38], LINE), "recLine", 1)),
  ...[-805.5, -703.1].map((u) => paint(strip([u, TF_W - 24.38], [u, TF_W + 24.38], LINE), "recLine", 1)),
  paint(strip([-805.5, TF_W - 24.38], [-703.1, TF_W - 24.38], LINE), "recLine", 1),
  paint(strip([-805.5, TF_W + 24.38], [-703.1, TF_W + 24.38], LINE), "recLine", 1),
  // the white border is two meters wide in the aerial, with the dark apron outside it
  ...[[-807.1, -575.1, -701.5, -575.1], [-807.1, -522.6, -701.5, -522.6], [-806.4, -576, -806.4, -521.7], [-702.2, -576, -702.2, -521.7]].map(([u0, w0, u1, w1]) => paint(strip([u0!, w0!], [u1!, w1!], 1.6), "recLine", 1)),
  ...yardNumbers(TF_U, TF_W, [-4, -3, -2, -1, 0, 1, 2, 3, 4]), ...hashes(TF_U - 10 * YARD5, TF_U + 10 * YARD5, TF_W),
  paintVee(GRID_FRAME, TF_U, TF_W, 9.6, "-b", "recLine", 1), paintVee(GRID_FRAME, TF_U, TF_W, 8.7, "-b", "hawkGold", 2),
  ...paintText(GRID_FRAME, TF_U - 10 * YARD5 - 2.7, TF_W, "VANDERBILT", 3.9, "-a", "hawkGold", 2, 0.72, 0.3),
];

// Recreation fields south across the street (natural grass): soccer markings with goals on the w ends, corner light poles, a black
// post and rail fence along the street side, a pair of small bleachers on the south-west field. Sizes are estimates.
const SW: Frame = { u: -1077.35, w: -512.1, axis: "w" }, SE: Frame = { u: -1084.6, w: -363.4, axis: "w" };
const southPaint = [...soccerLines(SW, 100, 50), ...soccerLines(SE, 94, 56)];
const southSite: Slab[] = [
  ...soccerGoals(SW, 100), ...soccerGoals(SE, 94),
  ...[[-1103.8, -566], [-1103.8, -458.2], [-1050.9, -566], [-1050.9, -458.2]].flatMap(([u, w]) => lightTower(u!, w!, 18)),
  ...[[-1114.6, -413], [-1114.6, -313.8], [-1054.6, -413], [-1054.6, -313.8]].flatMap(([u, w]) => lightTower(u!, w!, 18)),
  ...postFence([[-1046, -567], [-1046, -457.2]], 2.5, 1.2, "recIron", true),
  ...postFence([[-1046, -414], [-1046, -312.8]], 2.5, 1.2, "recIron", true),
  ...[-526, -506].flatMap((w) => bleacher({ u: 0, w: 0, axis: "w" }, [w, w + 8], -1049.4, 1)),
];

// East lawn: a paver walk along the field house east side between the OSM sidewalk and the lawn, its branch east, and a diagonal walk
// to the south-east corner (aerial), estimate.
export const REC_FIELD_PAVEMENTS: Pavement[] = [
  { tone: "patio", points: rectPts([-985, -869.6], [-329.3, -318]) },
  { tone: "patio", points: rectPts([-985, -976], [-318, -280]) },
  { tone: "patio", points: strip([-1019.8, -308], [-999.3, -282.3], 3) },
];

export const REC_FIELD_PAINT: GroundPaint[] = [...trackPaint, ...trackLines, ...soccerLines(infield, 100, 60), ...socPaint, ...pracPaint, ...turfPaint, ...southPaint];
// Name boards, so every field reads from the walk beside it. up is the ground there above the center's base (terrain, meters).
const NAME_BOARDS: { text: string; u: number; w: number; axis: "u" | "w"; flip?: true; width: number; up: number }[] = [
  { text: "JOHN RICH FOOTBALL\nPRACTICE COMPLEX", u: -699.4, w: -519, axis: "u", width: 7.5, up: -2.52 },
  { text: "SOCCER AND LACROSSE", u: -732.6, w: -420, axis: "u", width: 8, up: -1.9 },
  { text: "TRACK AND FIELD COMPLEX", u: -905, w: -590.6, axis: "w", flip: true, width: 8, up: 0.08 },
  { text: "RECREATION FIELDS", u: -1045.4, w: -486, axis: "u", width: 6.5, up: 4.1 },
];
const boardSlabs: Slab[] = NAME_BOARDS.flatMap(({ u, w, axis, width }) => {
  const f: Frame = { u, w, axis: axis === "u" ? "w" : "u" }; // a runs along the board
  return [box(f, [-width / 2, width / 2], [-0.06, 0.06], 1.5, "hawkSeat", 0.9), ...[-1, 1].map((s) => box(f, [s * (width / 2 - 0.4) - 0.08, s * (width / 2 - 0.4) + 0.08], [-0.05, 0.05], 0.95, "recIron"))];
});
export const REC_FIELD_SIGNS: FittedSign[] = NAME_BOARDS.map(({ text, u, w, axis, flip, width, up }) => ({
  text, axis, flip, u: axis === "u" ? u + 0.09 : u, w: axis === "w" ? w + (flip ? -0.09 : 0.09) : w, y0: up + 0.98, width: width - 0.3, height: 1.34, bg: "#14171c", fg: "#dccb93", twoSided: false,
}));
export const REC_FIELD_SLABS: Slab[] = [...trackSite, ...socSite, ...pracSite, ...southSite, ...boardSlabs];
/** Names the full map writes on the open fields (grid u, w), matching the name boards. */
export const REC_FIELD_LABELS: readonly { name: string; u: number; w: number }[] = [
  { name: "Track and Field", u: infield.u, w: infield.w },
  { name: "Soccer and Lacrosse", u: SOC.u, w: SOC.w },
  { name: "John Rich Football Practice", u: (PRAC_U + TF_U) / 2, w: (PRAC_W + TF_W) / 2 },
  { name: "Recreation Fields", u: (SW.u + SE.u) / 2, w: (SW.w + SE.w) / 2 },
];
/** Field centres for camera views (grid u, w). */
export const REC_FIELD_VIEWS: Record<string, Pt> = {
  track: [(TRACK_S + TRACK_N) / 2, TRACK_W], soccer: [SOC.u, SOC.w], practice: [PRAC_U, PRAC_W], turf: [TF_U, TF_W],
  "south-west": [SW.u, SW.w], "south-east": [SE.u, SE.w], "east-lawn": [-960, -300],
};
