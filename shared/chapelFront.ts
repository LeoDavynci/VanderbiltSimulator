// Glazing and doors at the back of Benton Chapel's deep stone portal (opt-in Massing.chapelFront, drawn by src/world/chapelFront.ts).
// (u, w) is the middle of the wall behind the portal, axis and flip pick its outward normal, heights are meters above the building base.
// Everything is read off one photo from the walk (2026-12): outlines and proportions, not a copy of the picture in the glass.
export type LeadLine = { ring: [number, number, number, number] } | { line: [number, number][] }; // ring: centre across and up, half width, half height
export interface ChapelFront {
  u: number; w: number; axis?: "u" | "w"; flip?: boolean;
  window: { y: number; width: number; shoulder: number; apex: number; columns: number; rows: number[]; braces: [number, number][][]; lead: LeadLine[] }; // rows, braces and lead are measured from the window sill
  screen: { y: number; width: number; height: number; depth: number; columns: number; rows: number }; // glazed amber tile box over the doors
  doors: { y: number; width: number; height: number; panels: number[]; pane: [number, number]; kick: number }; // panels: middles of the leaded lights up each leaf
}

const mirror = (points: [number, number][]): [number, number][] => points.map(([a, y]) => [-a, y]);
const both = (points: [number, number][]): LeadLine[] => [{ line: points }, { line: mirror(points) }];
const pair = (a: number, y: number, ra: number, ry: number): LeadLine[] => [{ ring: [a, y, ra, ry] }, { ring: [-a, y, ra, ry] }];

/** Pale lead lines of the tall south window: rings and petals stacked round the middle light. Abstract on purpose. */
export const BENTON_LEAD: LeadLine[] = [
  { ring: [0, 7.15, 0.24, 0.2] }, { line: [[-0.15, 7.06], [0, 7.32], [0.15, 7.06], [-0.15, 7.06]] },
  { ring: [0, 5.95, 0.5, 0.14] }, { ring: [0, 5.75, 0.8, 0.24] }, { ring: [0, 5.52, 1.0, 0.3] },
  { ring: [0, 4.95, 0.16, 0.62] }, { ring: [0, 4.95, 0.3, 0.42] },
  ...both([[-0.24, 6.38], [-0.34, 5.5], [-0.42, 4.6]]), ...both([[-1.16, 5.1], [-0.4, 5.0]]), ...both([[-1.16, 4.75], [-0.78, 4.75], [-0.78, 5.45]]),
  ...pair(0.68, 4.9, 0.13, 0.2), ...pair(0.76, 3.6, 0.2, 0.12), ...pair(0.74, 2.12, 0.22, 0.1),
  { ring: [0, 3.35, 0.13, 0.92] }, ...pair(0.24, 3.25, 0.15, 0.86),
  ...both([[-1.1, 2.4], [-0.72, 3.5], [-0.46, 4.1], [-0.1, 4.14]]), ...both([[-0.96, 3.0], [-0.55, 2.9], [-0.42, 2.34]]),
  { ring: [0, 2.2, 0.12, 0.66] }, { ring: [0, 2.2, 0.32, 0.62] },
  { ring: [0, 1.34, 0.3, 0.3] }, { ring: [0, 1.34, 0.17, 0.17] }, ...pair(0.72, 1.12, 0.42, 0.72), { ring: [0, 1.0, 1.08, 0.86] },
  ...both([[-1.14, 0.06], [-0.84, 0.44], [-0.56, 0.06]]), ...both([[-0.56, 0.06], [-0.3, 0.6], [0, 0.06]]), { line: [[-0.42, 0.98], [0, 0.2], [0.42, 0.98]] },
];
