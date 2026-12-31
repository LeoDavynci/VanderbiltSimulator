// Raked seating round a court, as data. An interior plan carries one of these in `arena`; src/world/arenaPart.ts draws it.
// Court frame, meters: X runs along the building grid's u, Y along its w, Z up from the court floor. The origin is the middle of the court.
export type ArenaSide = "north" | "south" | "east" | "west";
export type P3 = readonly [number, number, number];

export interface ArenaAisle { at: number; width: number; /** Only the rows from..to, for an aisle that ends at a tunnel. */ from?: number; to?: number }

/** One block of rows. `s` runs along the side, `d` is the distance out from the middle of the court. */
export interface ArenaTier {
  name: string;
  side: ArenaSide;
  seat: "chair" | "theatre" | "bench";
  rows: number;
  /** Distance of the first row's front edge, at the middle of the side. */
  front: number;
  tread: number;
  /** Floor height of the first row, and the step up to each next one. */
  z0: number;
  rise: number;
  /** Half the length of the side. */
  half: number;
  /** How far the ends of the first and last rows curve in toward the court. */
  bow: readonly [number, number];
  aisles: readonly ArenaAisle[];
  /** Level floor behind the last row, out to this distance. */
  back: number;
  /** Wall behind that floor, with doorways at these places along it. */
  backWall?: { height: number; doors: readonly number[]; /** Doorways that lead nowhere yet: drawn as lit doors. */ shut?: boolean; /** Lit suite windows between the doors, from and to over the floor. The section pennants hang under them. */ suite?: readonly [number, number] };
  /** The side walls stand this far past the ends of the rows. The back wall runs on to them, and a sloped board closes the gap. */
  past?: number;
  /** A balcony: how far its front hangs below the first row. It gets a parapet, a rail, a soffit and a light ribbon. */
  hang?: number;
  ribbon?: string;
  /** Low walls in front of these rows, open at the aisles. */
  dividers?: readonly number[];
  /** Rows from..to are missing here, for a tunnel with its floor at z. `mouth` closes the gap over a tunnel under row `to`. */
  cut?: { at: number; width: number; from: number; to: number; z: number; mouth?: number };
  yellowRisers?: boolean;
  /** Section names on the pennants over the back doors, in order of s. */
  sections?: readonly string[];
}

/** Middle of the ring from the middle of a college court, along its length. */
export const RIM_X = 14.325 - 1.6;

/** Printed art hung flat: top left and top right corners as the reader sees them, and the drop. */
export interface ArenaSign { art: string; tl: P3; tr: P3; height: number; both?: boolean; /** 0 to 1, for art away from the lights. */ tint?: number }

export interface ArenaTower {
  /** The corner nearest the court, and which way its two faces run (signs of X and Y). */
  corner: readonly [number, number];
  /** Length of the face along X and of the one along Y. */
  faces: readonly [number, number];
  windows?: boolean;
  /** How far the flared top runs from the corner along each face. */
  crown?: readonly [number, number];
  /** A doorway through the face along Y: from, to and floor height. */
  door?: { from: number; to: number; z: number; height: number };
}

export interface ArenaSpec {
  /** Middle of the court on the building grid. */
  centre: readonly [number, number];
  /** Court floor height above the plan's ground floor. */
  floor: number;
  tiers: readonly ArenaTier[];
  hall?: {
    /** Half size of the raised wood floor, and the level of the aisle round it. */
    wood: readonly [number, number];
    pit: number;
    pitWidth: number;
    /** Steps between the two, at these X, on both long sides. */
    steps: readonly number[];
    roof: number;
    /** The deck covers halfX by halfY and, past the ends, endX by endHalfY. The steel under it stops at reachX and reachY, and the deck past reachX is plaster. */
    truss: { bottom: number; top: number; bay: number; halfX: number; halfY: number; endHalfY: number; endX: number; reachX: number; reachY: number };
    /** Plaster ceiling over the south top tier, between these Y, with a bulkhead from its near edge up to the roof. */
    ceiling: { z: number; from: number; to: number };
    towers: readonly ArenaTower[];
    /** Flared tower tops: where they start, where they are widest, their top, and how far they lean out. */
    crown: { from: number; wide: number; to: number; out: number };
    /** Plain wall panels: two corners on the ground plan, bottom and top. */
    walls: readonly { from: readonly [number, number]; to: readonly [number, number]; z: readonly [number, number]; dark?: boolean; panels?: boolean }[];
    gallery: { front: number; bow: number; half: number; depth: number; z: number; ceiling: number; /** How far the front hangs below the floor. */ drop: number };
    spots: { y: number; z: number; count: number; half: number };
    speakers: readonly P3[];
    signs: readonly ArenaSign[];
  };
}

/** Distance out of the front edge of row k (k = rows gives the back edge of the last one). */
export const rowDepth = (t: ArenaTier, k: number, s: number): number =>
  t.front + t.tread * k - (t.bow[0] + ((t.bow[1] - t.bow[0]) * k) / t.rows) * (s / t.half) ** 2;
export const rowFloor = (t: Pick<ArenaTier, "z0" | "rise">, k: number): number => t.z0 + t.rise * k;

/** From along-the-side and out to court X and Y. */
export function sidePoint(side: ArenaSide, s: number, d: number): [number, number] {
  return side === "north" ? [s, -d] : side === "south" ? [s, d] : side === "east" ? [d, s] : [-d, s];
}

/** The stretches of row k that hold seats: the side less its aisles and any tunnel. */
export function rowSpans(t: ArenaTier, k: number): [number, number][] {
  const gaps = t.aisles.filter((a) => k >= (a.from ?? 0) && k < (a.to ?? t.rows)).map((a) => [a.at - a.width / 2, a.at + a.width / 2] as const);
  if (t.cut && k >= t.cut.from && k < t.cut.to) gaps.push([t.cut.at - t.cut.width / 2, t.cut.at + t.cut.width / 2]);
  const spans: [number, number][] = [];
  let from = -t.half;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a - from > 0.4) spans.push([from, a]);
    from = Math.max(from, b);
  }
  if (t.half - from > 0.4) spans.push([from, t.half]);
  return spans;
}

/** Middles of the seats in one stretch, evenly spread, none narrower than `width`. */
export function seatsAlong([a, b]: readonly [number, number], width: number): number[] {
  const n = Math.floor((b - a) / width + 1e-6);
  return Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n);
}

/** Cuts a stretch into chords short enough to follow the curve. A straight side needs only one. */
export function chords(t: Pick<ArenaTier, "bow">, [a, b]: readonly [number, number], longest: number): [number, number][] {
  const n = t.bow[0] || t.bow[1] ? Math.max(1, Math.ceil((b - a) / longest)) : 1;
  return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]);
}
