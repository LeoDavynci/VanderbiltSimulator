import { noRoofKit, shell, type Wallside } from "./commonsEdge";
import { parts } from "./belcourtEast";
import { arc, tree } from "./kitParts";
import type { Strip } from "./index";
import { awning, box, cornice, hoods, row, shopfront, sills, type Door, type Lot, type Op, type Sign, type Tone, type Win } from "../broadway/kit";

// Elliston Place from 24th Avenue to just past Louise Avenue, one block north of West End. The street runs on a heading of 41.9, but most of its
// buildings stand on the older 58.5 grid of West End, so they are written in frames of their own. Outlines are from the map, heights from the
// lidar scan, looks from Google Earth of October 2025. Tenants were looked up in December 2026, unsure ones say so in their note.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const unit = (x: number, y: number, back: number, w: number, h: number, d: number, tone: Tone = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });
/** Evenly spaced positions. */
const steps = (from: number, count: number, by: number): number[] => Array.from({ length: count }, (_, i) => +(from + i * by).toFixed(2));
/** A post, rail or beam standing free with its face `out` meters off the wall. */
const bar = (x: number, y: number, w: number, h: number, out: number, tone: Tone, d = 0.2): Op => unit(x, y, d / 2 - out, w, h, d, tone);
/** A gable roof with its ridge running back from the street. from: meters behind the front, negative stands before it. */
const roofBack = (x0: number, x1: number, y: number, h: number, from: number, to: number, tone: Tone): Op => ({ k: "poly", pts: [[x0, y], [x1, y], [(x0 + x1) / 2, y + h]], out: -from, thick: to - from, tone });
/** A roof with four slopes, longer along the street than deep. */
const hipRoof = (x0: number, x1: number, y: number, h: number, from: number, to: number, tone: Tone): Op[] => {
  const d = to - from, a = x0 + d / 2, b = x1 - d / 2;
  return [{ k: "ridge", x0: a, x1: b, y, from, to, h, tone }, ...[a, b].map((x): Op => ({ k: "gable", x, y, w: d, h, depth: d, back: from + 0.2, tone }))];
};
const sash = (xs: readonly number[], ys: readonly number[], w: number, h: number, more: Partial<Win> = {}): Win[] => ys.flatMap((y) => xs.map((x): Win => ({ x, y, w, h, cols: 2, panes: "sash", frame: "white", trim: 0.1, ...more })));
const dark: Partial<Win> = { cols: 2, panes: "pane", frame: "iron", trim: 0.08 };
/** Balconies one over the other: a slab with an iron rail at every height. */
const balconies = (x: number, w: number, ys: readonly number[], out: number, tone: Tone = "trimWhite", rail: Tone = "ink"): Op[] => ys.map((y): Op => ({ k: "deck", x0: x - w / 2, x1: x + w / 2, from: -out, to: 0, y, tone, rail }));
const letters = (x: number, y: number, w: number, h: number, line: string, ink: string, out = 0.2, neon = 0.7): Sign => ({ x, y, w, h, lines: [line], shape: "letters", bg: "transparent", ink, out, neon });

// ------------------------------------------------------------------------------------------------ on the line of Elliston Place itself

// 2300 to 2312: Elliston 23. Five floors of white and slate apartments over a brick and glass base, a round corner tower at 23rd Avenue.
const e23Floors = [5.6, 8.95, 12.3, 15.65, 19.0], e23Win = [1.7, 18.1, 24.9, 35.6, 41.6, 97], e23Slate = [48.5, 56, 62.7, 69.7, 76.3, 83.4], e23Recess = [4.0, 15.6, 21.5, 38.8, 44.8, 52.2, 59.3, 66.2, 73.1, 79.8, 87.3];
const e23Doors: Door[] = [{ x: 18.4, w: 1.8, h: 2.7, name: "Elliston 23 Apartments" }, { x: 44.2, w: 1.8, h: 2.6, name: "Massage Envy" }, { x: 49.9, w: 1.8, h: 2.6, name: "West End Nail Salon" }, { x: 67.1, w: 2.0, h: 2.7, name: "Dunkin'" }, { x: 95.7, w: 1.8, h: 2.6, name: "I Love Sushi" }];
const elliston23: Lot = {
  id: "relation/10691763", name: "Elliston 23", side: "N", u: [-113.9, -14.6], front: -13.5, depth: 15.9, height: 22.4, tall: 27.4, wall: "chalk", blocks: [{ x: [3, 17.8], back: [15.9, 23], top: 22.4, wall: "chalk" }, { x: [5, 16.6], back: [16.6, 23.2], y0: 22.4, top: 27.4, wall: "chalk" }],
  outline: [[-113.9, -13.5], [-14.6, -13.5], [-10.4, -15.7], [-7.8, -19.2], [-8.4, -22.4], [-14.6, -29.4], [-113.9, -29.4]],
  ...join(shopfront(26, 4.6, "ink", 5, e23Doors, { x0: 1, x1: 25.4, base: 0.4, beam: 0.4 }), shopfront(99.3, 4.6, "ink", 11, e23Doors, { x0: 35.6, x1: 98.6, base: 0.4, beam: 0.4 }), {
    windows: [...sash(e23Win, e23Floors, 1.5, 1.7, dark), ...sash(e23Slate, e23Floors, 1.9, 1.75, dark), ...sash(e23Recess, e23Floors.map((y) => y - 0.25), 1.6, 2.2, dark), ...sash([8.7, 30.3], e23Floors.map((y) => y - 0.25), 4.6, 2.3, { ...dark, cols: 4 }), ...sash([92.6], e23Floors.map((y) => y - 0.15), 2.8, 2.1, { ...dark, cols: 3 })],
    ops: [noRoofKit,
      // condensers in rows on the roof, brick seats and planting along the walk
      ...[8, 12, 16, 21, 25, 29, 34, 38, 44, 50, 54, 60, 66, 71, 77, 82, 86].flatMap((x, i) => [6.4, 8.2, 10].slice(i % 2).map((b) => unit(x, 22.5, b, 1.5, 1, 1, "steel"))), ...[[24.6, 0.8], [43, 0.15]].flatMap(([x, g]) => [unit(x!, g! - 0.5, -5.2, 8, 1.35, 0.8, "orange"), ...[-4.6, 4.6].map((d) => unit(x! + d, g! - 0.5, -4.2, 1.6, 1.35, 1.8, "orange")), unit(x!, g! - 0.5, -4.2, 7, 1.1, 1.1, "moss")]),
      // patio rails, the curved wall and rail at the round corner, the bed and sign at the south end
      ...[[56, 9, -0.2], [68, 8, -0.5], [94, 8, -1.4]].flatMap(([x, w, g]) => [unit(x!, g! + 1, -2.7, w!, 0.14, 0.14, "slate"), unit(x!, g! + 0.5, -2.7, w!, 0.1, 0.1, "slate"), ...steps(x! - w! / 2, 5, w! / 4).map((q) => unit(q, g! - 0.3, -2.7, 0.14, 1.4, 0.14, "slate"))]), ...steps(5, 12, 8).flatMap((x, i) => (x > 24 && x < 36 ? [] : tree(x, -5.6, 0.1 - i * 0.13, 4.6))),
      ...arc(100.6, 6.4, 9.6, 0.45, -1.5, 0.75, -0.55, 2, "orange"), ...arc(100.6, 6.4, 9.8, 0.08, -1.5, 0.75, 0.4, 0.09, "steel"), ...steps(-1.5, 12, 0.2).map((a) => unit(+(100.6 + 9.84 * Math.cos(a)).toFixed(2), -0.6, +(6.4 + 9.84 * Math.sin(a)).toFixed(2), 0.08, 1, 0.08, "steel")),
      unit(-3.6, 2.2, 4, 4.4, 1.3, 9, "moss"), unit(-3.4, 1.4, -2.6, 5.8, 1.5, 0.5, "orange"), unit(-6.2, 1.8, 3, 0.5, 2, 12, "orange"), unit(29, 1.2, 17.6, 24, 1.4, 3, "slate"),
      // the ribbed crown over the glazed bay
      box(37.8, 21.9, 14, 2.7, 0.3, "trimWhite"), ...steps(31.6, 10, 1.38).map((x) => box(x, 22.1, 0.3, 2.3, 0.42, "slate")), box(37.8, 5.2, 9, 16.6, 0.1, "steel"), ...[6, 14, 36, 53, 61, 69, 78, 88].map((x) => unit(x, -0.4, -3.4, 4.4, 0.9, 1.2, "moss")),
      // brick piers and a brick band over the shops, the wide arched drive to the garage at x 30
      ...[0.5, 14.8, 26.1, 34.8, 46.6, 55, 63.6, 73.2, 81.6, 90, 98.6].map((x) => box(x, 0, 0.9, 4.6, 0.3, "orange")), box(49.65, 4.5, 99.3, 0.6, 0.34, "orange"), cornice(5.0, "trimWhite", 0.18, 0.42),
      box(30.4, 0, 7.4, 3.9, 0.1, "ink"), { k: "arch", x: 30.4, y: 2.2, w: 7.4, band: 0.5, out: 0.4, tone: "red", flat: 1.7 },
      box(66, 5.18, 38.6, 16.7, 0.12, "slate"), ...[1.0, 14.5, 26.1, 34.7, 46.2, 85.8, 90.0, 98.7].map((x) => box(x, 5.18, 1.0, 17.1, 0.26, "trimWhite")),
      ...e23Floors.slice(1).map((y) => box(49.65, y - 0.62, 99.3, 0.12, 0.16, "trimWhite")), cornice(21.9, "trimWhite", 0.55, 0.6),
      ...e23Recess.flatMap((x) => balconies(x, 2.7, e23Floors.map((y) => y - 0.4), 0.9)), ...[8.7, 30.3].flatMap((x) => balconies(x, x < 20 ? 6.0 : 8.4, e23Floors.map((y) => y - 0.4), 1.7)),
      // the round corner with its balconies and the blue metal brim on top
      { k: "tank", x: 100.6, y: 0, back: 6.4, r: 4.5, h: 4.4, tone: "slate" }, { k: "tank", x: 100.6, y: 4.4, back: 6.4, r: 4.3, h: 18.3, tone: "chalk" }, ...e23Floors.flatMap((y): Op[] => [{ k: "tank", x: 100.6, y: y - 0.45, back: 6.4, r: 5.5, h: 0.24, tone: "steel" }, { k: "tank", x: 100.6, y: y + 0.55, back: 6.4, r: 5.45, h: 0.1, tone: "slate" }, { k: "tank", x: 100.6, y: y + 0.65, back: 6.4, r: 4.36, h: 1.3, tone: "slate" }]),
      ...arc(100.6, 6.4, 4.6, 4, -2, 1.2, 20.6, 0.4, "slate", 16), ...steps(-1.95, 20, 0.165).flatMap((a) => arc(100.6, 6.4, 4.6, 4.1, a, a + 0.03, 20.75, 0.6, "steel", 1)), ...arc(100.6, 6.4, 8.5, 0.2, -2, 1.2, 20.75, 0.5, "steel", 16), ...arc(100.6, 6.4, 4.3, 0.4, -2.3, 2, 23.7, 1.5, "concrete", 18), { k: "tank", x: 100.6, y: 22.7, back: 6.4, r: 4.25, h: 0.12, tone: "stone" },
      awning(9, 3.3, 9, "ink", 1.3, 0.6), awning(18.4, 3.3, 4, "steel", 1.6, 0.4), awning(41, 3.3, 8.8, "ink", 1.3, 0.6), awning(51, 3.3, 7.2, "maroon", 1.3, 0.6), awning(68.5, 3.3, 8.2, "ink", 1.3, 0.6), awning(94.3, 3.3, 7.4, "ink", 1.5, 0.6),
      ...row(6, 94, 14, 0, 1, 1).map((w, i) => unit(w.x, 20.75, 6 + (i % 3) * 2.2, 1.5, 1.0, 1.2)),
      ...[[20.6, 5.6], [40.4, 5.6]].flatMap(([x, w]): Op[] => [bar(x!, 0, w!, 0.55, 5.4, "stone", 1.5), bar(x!, 0.5, w! - 0.3, 0.45, 5.3, "green", 1.1)]), ...[79, 83].map((x): Op => ({ k: "umbrella", x, y: 0.05, back: -2.2, r: 1.2, tone: "awningRed" }))],
  }),
  doors: e23Doors,
  signs: [{ x: 18.4, y: 3.85, w: 3.4, h: 0.6, lines: ["ELLISTON 23"], bg: "#20262c", ink: "#ffffff", out: 0.42, neon: 0.6 }, { x: 37.8, y: 22.5, w: 9.6, h: 1.5, lines: ["ELLISTON 23"], bg: "#262b31", ink: "#ffffff", out: 0.5, neon: 0.7 }, { x: -3.4, y: 1.75, w: 5, h: 1.15, lines: ["ELLISTON 23"], bg: "#262b31", ink: "#ffffff", out: 2.95, neon: 0.5 }, letters(41, 4.0, 6.0, 0.55, "MASSAGE ENVY", "#e8e2f4", 0.42), letters(51, 4.0, 5.6, 0.5, "WEST END NAILS", "#f3d6dd", 0.42), letters(69.2, 4.0, 4.6, 0.6, "DUNKIN'", "#ff7a2a", 0.42, 0.9),
    { x: 94.4, y: 3.9, w: 4.6, h: 0.75, lines: ["I LOVE SUSHI"], bg: "#f4f2ec", ink: "#c4222b", out: 1.55, neon: 0.8 }, { x: 34.9, y: 5.6, w: 1.0, h: 5.2, lines: ["ELLISTON 23"], stacked: true, blade: 0.3, bg: "#232a31", ink: "#ffffff", neon: 0.7 }],
  note: "The sushi sign is in the photo. The other shops are from leasing sheets, which one has which bay is a guess",
  flank: { at: "left", windows: [1.2, ...e23Floors].flatMap((y) => [2.6, 6.2, 9.8, 13.4].map((x): Win => ({ x, y, w: x === 6.2 ? 2.2 : 1.6, h: 1.75, ...dark, deep: 0.2 }))), ops: [box(8, 4.9, 15.9, 0.4, 0.2, "trimWhite"), box(8, 21.8, 15.9, 0.6, 0.3, "trimWhite")] },
  extra: { windows: steps(4, 12, 3.6).flatMap((x) => [1.4, ...e23Floors].map((y): Win & { u: number; at: number; face: "S" } => ({ u: -113.9 + x, at: -29.4, face: "S", x: 0, y, w: 1.6, h: 1.75, ...dark, deep: 0.2 }))) },
};

// 2221: a new eight-storey hotel at the corner of Louise Avenue. Two storeys of black brick, then white walls with charcoal frames drawn on them.
const hiUp = [8.9, 12.0, 15.1, 18.2, 21.3, 24.4], hiX = [8.9, 13.2, 17.4, 21.7, 25.9, 30.1], hiGlass: Partial<Win> = { ...dark, frame: "limestone", cols: 3, glass: "stripGlassTeal", deep: 0.22 };
const hiDoors: Door[] = [{ x: 38.6, w: 2.2, h: 2.7, name: "Holiday Inn Express" }];
// the back of the hotel, seen over its pool: white with charcoal panels, a blank white shaft at the far end
const hiK = shell("S", [129.4, 171.7], 13.7), hwK = shell("S", [11, 45], 11.1);
{
  const b = hiK.back(17), w = hwK.back(21), e = hwK.right(34), g = { ...dark, deep: 0.36, glass: "stripGlassTeal" } as const; b.op(4.6, 0, 6, 29, 1.2, "chalk"); b.op(15.4, 5.8, 6.6, 20.8, 0.24, "black"); w.op(16.8, 5.8, 13.6, 20.8, 0.24, "black");
  for (const y of hiUp) { for (const p of [10, 13.8, 17, 20.6]) b.win(p, y, 1.9, 1.5, g); for (const p of [12.4, 16.8, 21.2, 25.8, 29, 32.2]) w.win(p, y, 1.9, 1.5, g); e.win(10.4, y, 0.9, 1.7, { ...dark, cols: 1, deep: 0.12 }); }
  for (const p of [9, 11.8]) e.op(p, 8.2, 0.8, 18, 0.36, "indigo"); e.op(10.4, 25.6, 3.6, 0.8, 0.36, "indigo"); e.op(10.4, 7.8, 3.6, 0.8, 0.36, "indigo"); w.op(28, 0, 10, 4.2, 0.1, "ink"); b.op(20, 0, 40, 5.8, 0.06, "white");
  // the hotel's own end stands in line with the wing: black base on the street, white floors a step back from it, dark frames
  const s = hwK.front(3.4), base = hwK.front(); base.op(-5.6, 0, 12.4, 7.6, 0.06, "charcoal"); base.op(-5.6, 7.4, 12.4, 0.35, 0.2, "steel"); for (const p of [-9.6, -5.8, -2]) { base.win(p, 4.4, 2.4, 2.5, { ...hiGlass, deep: 0.24 }); base.win(p, 0.7, 2.4, 2.8, { ...hiGlass, deep: 0.24 }); for (const y of hiUp) s.win(p, y, p < -9 ? 2.4 : 1.9, 1.6, { ...dark, glass: "stripGlassTeal", deep: 0.36 }); }
  for (const p of [-11.9, -7.7, -3.9]) s.op(p, 7.8, 0.9, 18.6, 0.42, "black"); s.op(-5.8, 23.4, 8, 0.8, 0.42, "black"); s.op(-5.8, 26, 8.6, 0.8, 0.42, "black");
}
const hotel: Lot = {
  id: "strip/2221-elliston", name: "Holiday Inn Express", side: "S", u: [129.4, 171.7], front: 13.7, depth: 17, height: 7.6, wall: "charcoal", blocks: [{ x: [0, 36], back: [0, 17], top: 27.2, wall: "white" }], outline: [[129.4, 13.7], [171.7, 13.7], [168.0, 30.7], [124.6, 30.7]],
  windows: [...sash(hiX, hiUp, 1.9, 1.6, dark), ...sash([3.2], hiUp, 2.2, 1.6, dark), ...sash([37.2], hiUp.slice(0, 5), 2.3, 1.9, { ...dark, cols: 3 }), ...sash([34.4], hiUp.slice(0, 5), 1.5, 1.5, { ...dark, deep: 0.36 }), ...sash([4.4, 8.3, 12.2, 16.1, 20, 23.9, 27.8, 31.7, 35.6], [4.4], 2.4, 2.5, hiGlass), ...sash([8.3, 12.2, 16.1, 20, 23.9, 27.8, 31.7], [0.7], 2.4, 2.8, hiGlass), ...sash([1.1], hiUp, 0.6, 1.5, { ...dark, cols: 1 })], doors: hiDoors,
  ops: [noRoofKit, ...hiK.ops, { k: "ramp", pts: [[35.8, 0], [38.7, 0], [43.5, -17], [35.8, -17]], tops: [27.2, 27.2, 27.2, 27.2], deep: 19.7, tone: "white" }, { k: "ramp", pts: [[38.8, -0.3], [42.1, -0.3], [46.8, -16.8], [43.6, -16.8]], tops: [7.75, 7.75, 7.75, 7.75], deep: 0.2, tone: "turf" }, { k: "ramp", pts: [[35.8, -0.3], [38.5, -0.3], [43.2, -16.7], [35.8, -16.7]], tops: [27.32, 27.32, 27.32, 27.32], deep: 0.14, tone: "trimWhite" },
    // the machine room and coolers at the inner corner
    unit(33, 27.2, 11, 4.2, 3, 4, "white"), unit(33, 30.2, 11, 4.4, 0.2, 4.2, "steel"), unit(37, 27.2, 13, 2.6, 2.2, 2.4, "steel"), unit(29.4, 27.2, 13, 2, 1.8, 2.2, "steel"), unit(19, 27.2, 8.5, 37, 0.12, 16.6, "trimWhite"), unit(5.6, 27, 14.6, 5, 3, 4.6, "chalk"), ...[[12, 5], [20, 12], [27, 5], [35, 11]].map(([x, b]) => unit(x!, 27.3, b!, 0.9, 0.5, 0.9, "steel")), box(3, 7.8, 5.9, 19.4, 0.24, "black"), box(21.15, 0, 42.3, 7.6, 0.05, "charcoal"), box(21.15, 7.5, 42.5, 0.3, 0.6, "steel"),
    // charcoal frames: the left stack, the wide portal in the middle, the corner with the sign
    box(0.35, 8.6, 0.7, 18.8, 0.3, "black"), box(5.6, 8.6, 1.3, 18.8, 0.3, "black"), box(3.0, 26.2, 6.4, 1.2, 0.3, "black"), box(22.6, 23.35, 22.4, 0.8, 0.3, "black"), ...[11.1, 15.3, 19.6, 23.8, 28.0, 32.2].map((x, i) => box(x, 7.8, i === 0 || i === 5 ? 1.0 : 0.8, 15.6, 0.3, "black")), box(34.4, 7.8, 2.7, 19.4, 0.3, "black"), box(38.4, 7.8, 0.5, 19.4, 0.3, "black"), box(36.2, 26.3, 5, 0.9, 0.3, "black"),
    awning(38.6, 3.2, 6.6, "steel", 2.0, 0.3), unit(22, 27.2, 9, 2, 1, 2), unit(30, 27.2, 7, 1.6, 0.9, 1.6)],
  signs: [letters(31.7, 6.6, 1.9, 0.6, "2221", "#d9dde0", 0.5, 0.5), { x: 38.6, y: 3.6, w: 5.0, h: 0.7, lines: ["HOLIDAY INN EXPRESS"], bg: "#12351f", ink: "#ffffff", out: 0.55, neon: 0.7 }, { x: 33.8, y: 24.4, w: 1.3, h: 1.7, lines: ["H"], bg: "#1c7a3e", ink: "#ffffff", out: 0.4, neon: 0.8 }, { x: 36.6, y: 24.4, w: 4.1, h: 1.7, lines: ["Holiday Inn", "Express"], bg: "#17191c", ink: "#ffffff", out: 0.36, neon: 0.8 }],
  // the end away from the corner: white with one column of slots, its street edge charcoal under the sign
  flank: { at: "left", windows: hiUp.map((y): Win => ({ x: 9, y, w: 0.9, h: 1.6, ...dark, cols: 1, deep: 0.1 })), ops: [...hiK.side, box(12, 0, 10, 7.6, 0.05, "white"), box(3, 7.8, 6, 19.4, 0.24, "black"), box(3.4, 0, 6.8, 7.6, 0.4, "charcoal"), box(12, 0, 1.6, 2.6, 0.1, "slate")], signs: [{ x: 1.5, y: 24, w: 1.5, h: 1.7, lines: ["H"], bg: "#1c7a3e", ink: "#ffffff", out: 0.3, neon: 0.8 }, { x: 4.1, y: 23.6, w: 3.6, h: 2.1, lines: ["Holiday Inn", "Express"], bg: "#17191c", ink: "#ffffff", out: 0.3, neon: 0.8 }] },
  extra: { windows: hiK.windows },
};

// The Rock Block. No outline of these is on the map: places and sizes were read off the edges of two photos.
const endDoors: Door[] = [{ x: 7.4, w: 1.2, h: 2.3, name: "The End" }];
const theEnd: Lot = {
  id: "strip/the-end", name: "The End", side: "S", u: [177.2, 187], front: 14.5, depth: 13, height: 4.7, wall: "concrete",
  windows: [{ x: 3.2, y: 1.0, w: 2.6, h: 1.6, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }], doors: endDoors,
  ops: [noRoofKit, // a yard with low walls and weeds, the back room behind it
    unit(4.9, -0.8, 21.8, 9.6, 4.9, 7.4, "ash"), unit(4.9, 4.1, 21.8, 9.8, 0.12, 7.6, "tar"), ...[0.15, 9.65].map((x) => unit(x, -0.8, 15.6, 0.25, 3.2, 5, "concrete")), ...[[2, 14.6], [6.8, 16.6], [4.4, 15.6]].map(([x, b]) => unit(x!, -0.2, b!, 1.6, 1.6, 1.1, "moss")), unit(4.9, 4.2, 22, 2.2, 1, 1.8, "steel"), unit(4.9, 4.7, 6.5, 9.5, 0.1, 12.8, "tar"), ...([[4.9, 0.1, 9.8, 0.3], [4.9, 12.9, 9.8, 0.3], [0.1, 6.5, 0.3, 13], [9.7, 6.5, 0.3, 13]] as const).map(([x, b, q, e]) => unit(x, 4.6, b, q, 0.6, e, "trimWhite")), box(4.9, 3.1, 9.8, 1.6, 0.14, "ink"), box(4.9, 4.6, 9.8, 0.2, 0.24, "steel"), awning(7.4, 2.5, 2.4, "ink", 1.1, 0.5), unit(3, 4.8, 9, 2, 1.1, 1.8), unit(7, 4.8, 4, 1.6, 0.9, 1.6)],
  signs: [{ x: 4.9, y: 3.3, w: 6.4, h: 1.15, lines: ["THE END"], bg: "#141416", ink: "#f4f1e8", tube: "#ff4b3e", out: 0.22, neon: 1 }, { x: 3.2, y: 0.35, w: 2.2, h: 0.5, lines: ["every show is the end"], bg: "#1c1c1f", ink: "#cfc8b6", out: 0.1, neon: 0 }],
  note: "Address 2219 confirmed. Front not in any photo, outline from its roof: a guess",
};
const saDoors: Door[] = [{ x: 4.6, w: 1.1, h: 2.3, name: "Samurai Sushi" }];
const samurai: Lot = {
  id: "strip/samurai-sushi", name: "Samurai Sushi", side: "S", u: [187.1, 196.4], front: 14.5, depth: 13, height: 4.7, wall: "concrete",
  ...join(shopfront(9.3, 3.2, "brown", 3, saDoors, { base: 0.6, x0: 0.35, x1: 8.95 }), { ops: [noRoofKit, // a yard with low walls and weeds, the back room behind it
    unit(4.65, -0.8, 21.8, 9.1, 4.9, 7.4, "ash"), unit(4.65, 4.1, 21.8, 9.3, 0.12, 7.6, "tar"), ...[0.15, 9.15].map((x) => unit(x, -0.8, 15.6, 0.25, 3.2, 5, "concrete")), ...[[2, 14.6], [6.8, 16.6], [4.4, 15.6]].map(([x, b]) => unit(x!, -0.2, b!, 1.6, 1.6, 1.1, "moss")), unit(4.65, 4.2, 22, 2.2, 1, 1.8, "steel"), unit(4.65, 4.7, 6.5, 9, 0.1, 12.8, "tar"), ...([[4.65, 0.1, 9.3, 0.3], [4.65, 12.9, 9.3, 0.3], [0.1, 6.5, 0.3, 13], [9.2, 6.5, 0.3, 13]] as const).map(([x, b, q, e]) => unit(x, 4.6, b, q, 0.6, e, "trimWhite")), box(4.65, 3.2, 9.3, 0.9, 0.16, "trimCream"), cornice(4.4, "steel", 0.25, 0.25), awning(4.65, 2.55, 8.6, "awningRed", 1.0, 0.6), unit(5, 4.8, 12, 2.2, 1.2, 1.8)] }), doors: saDoors,
  signs: [{ x: 4.65, y: 3.3, w: 6.4, h: 0.75, lines: ["SAMURAI SUSHI"], bg: "#f1ead9", ink: "#a3201d", out: 0.24, neon: 0.6 }],
  note: "Listings disagree on its number (2209 or 2215) and no photo shows the front",
};
const exDoors: Door[] = [{ x: 4.2, w: 1.9, h: 2.5, name: "Exit/In" }];
const exitIn: Lot = {
  id: "strip/exit-in", name: "Exit/In", side: "N", u: [146, 161.5], front: -12.8, depth: 25, height: 6.2, wall: "black",
  windows: [{ x: 9.2, y: 0.9, w: 2.4, h: 1.9, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }, { x: 12.8, y: 0.9, w: 2.4, h: 1.9, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }], doors: exDoors,
  ops: [noRoofKit, unit(7.75, 6.2, 12.5, 15.2, 0.1, 24.7, "tar"), ...([[7.75, 0.1, 15.5, 0.3], [7.75, 24.9, 15.5, 0.3], [0.1, 12.5, 0.3, 25], [15.4, 12.5, 0.3, 25]] as const).map(([x, b, q, e]) => unit(x, 6.1, b, q, 0.6, e, "trimWhite")), box(7.75, 5.9, 15.5, 0.3, 0.3, "steel"), box(7.75, 3.2, 15.5, 0.14, 0.12, "steel"), awning(4.2, 2.7, 4.0, "ink", 1.6, 0.4), unit(4.5, 6.2, 12, 5, 3.0, 5, "white"), unit(10, 6.2, 9, 2.6, 1.3, 2), unit(12, 6.2, 16, 2.2, 1.2, 2), unit(9, 6.2, 20, 2.6, 1.2, 2.2),
    // a fenced patio behind with tables for the smokers
    ...([[8.4, 28.3, 15, 0.12], [0.9, 26.7, 0.12, 3.3], [15.9, 26.7, 0.12, 3.3]] as const).map(([x, b, w, d]) => unit(x, 0, b, w, 2.7, d, "plank")), ...[[4, 26.7], [8.4, 26.7], [12.6, 26.7]].flatMap(([x, b], i): Op[] => [unit(x!, 0.8, b!, 1.6, 0.85, 0.9, "plank"), ...(i === 1 ? [] : [{ k: "umbrella", x: x!, y: 0.8, back: b!, r: 1.3, tone: i ? "ink" : "awningRed" } as Op])])],
  signs: [{ x: 8.6, y: 3.7, w: 8.4, h: 1.7, lines: ["EXIT/IN"], shape: "letters", bg: "transparent", ink: "#ffffff", tube: "#ff3b30", out: 0.2, neon: 1.2 }, { x: 6.9, y: 0.7, w: 1.3, h: 1.9, lines: ["TONIGHT", "a band", "you will say", "you saw first"], bg: "#e9e3d2", ink: "#1b1b1b", out: 0.1, neon: 0.2 }],
  note: "Address 2208 confirmed. Earth shows a low black building with a white box on its roof here, but not its front: size and front are a guess",
};

const ELLISTON_PLACE: Strip = {
  id: "Elliston", name: "Elliston Place", frame: { grid: 41.9, x: -243, z: 207, curb: () => 5.6 },
  lots: [elliston23, exitIn, hotel, theEnd, samurai], replaces: ["way/730886700", "way/730886703", "way/1390779603"],
  ground: [{ id: "exit-in-patio", kind: "slab", ring: [[146.9, -37.8], [162, -37.8], [162, -41.1], [146.9, -41.1]] }, 
    { id: "e23-front", kind: "plaza", ring: [[-114, -13.4], [-14.6, -13.4], [-6, -16], [-3, -22], [-3, -5.8], [-114, -5.8]] },
    { id: "f45-parking", kind: "road", ring: [[-136, 11], [-98, 11], [-101.5, 32.5], [-138, 27]] },
    { id: "f45-walk", kind: "plaza", ring: [[-138, 27], [-101.5, 32.5], [-101.9, 36.4], [-139.3, 30.8]] },
    { id: "gravel-lot", kind: "road", ring: [[-94, 20], [-50, 22], [-56, 40], [-62, 66], [-93, 58], [-97, 38]] },
    { id: "big-lot", kind: "road", ring: [[14, 15], [104, 15], [92, 56], [6, 56]] },
    { id: "martins-lot", kind: "road", ring: [[-286, -14], [-263.5, -14], [-263.5, -24], [-256, -26], [-257, -40], [-247, -45], [-212, -38], [-203, -39], [-198, -57], [-271, -57]] },
  ],
  cars: [
    { from: [-134, 13.8], to: [-101, 13.8], every: 2.8, turn: 90, skip: [3, 6, 10] }, { from: [-135, 24.5], to: [-104, 28.8], every: 2.8, turn: 90, skip: [1, 5] },
    { from: [-262, -52], to: [-222, -50], every: 2.9, turn: 90, skip: [1, 2, 6, 9] }, { from: [-279, -18], to: [-273, -39], every: 3, turn: 0, skip: [2, 3, 6] },
    { from: [18, 19], to: [98, 19], every: 2.9, turn: 90, skip: [1, 2, 4, 5, 8, 11, 13, 14, 17, 20, 22, 23, 26] }, { from: [16, 34], to: [90, 34], every: 2.9, turn: 90, skip: [0, 1, 3, 6, 7, 9, 10, 12, 15, 16, 18, 21, 22, 24] }, { from: [12, 51], to: [84, 51], every: 2.9, turn: 90, skip: [2, 3, 5, 6, 8, 11, 14, 16, 17, 19, 22] },
    { from: [-86, 27], to: [-60, 28], every: 3.4, turn: 90, skip: [0, 2, 3, 5] },
  ],
};

// ------------------------------------------------------------------------------------- on the 58.5 grid, turned a sixth of the way from the street

// 2400: Martin's, a low brick barbecue hall with a dark steel front, a red mulch bed at the corner and parking behind.
const maDoors: Door[] = [{ x: 16.2, w: 2.0, h: 2.5, name: "Martin's Bar-B-Que Joint" }];
const maWin = row(1, 14, 4, 0.9, 2.3, 2.3, { cols: 2, panes: "grid", frame: "iron", trim: 0.1 }).concat(row(19, 27.6, 3, 0.9, 2.0, 2.3, { cols: 2, panes: "grid", frame: "iron", trim: 0.1 }));
const martins: Lot = {
  id: "way/347331057", name: "Martin's Bar-B-Que Joint", side: "N", u: [-242.4, -214], front: -21.1, depth: 22.1, height: 5.8, wall: "dark", outline: [[-248.2, -21.1], [-214, -21.1], [-214, -23.6], [-209.6, -23.6], [-209.6, -34.7], [-214, -34.7], [-214, -43.2], [-242.4, -43.2], [-242.4, -35.2], [-248.2, -35.2]],
  blocks: [{ x: [-5.8, 0], back: [0, 14.1], top: 4.2, wall: "wood" }, { x: [28.4, 32.8], back: [2.5, 13.6], top: 4.1, wall: "dark" }],
  windows: maWin, doors: maDoors,
  ops: [noRoofKit, unit(14.2, 5.8, 11, 28, 0.1, 21.6, "blush"), ...[[3, 5], [8, 17], [13, 6], [13, 18], [18, 4.6], [19, 16], [23, 12], [4, 13], [16, 9], [9, 3.6]].map(([x, b]) => unit(x!, 5.88, b!, 1.1, 0.7, 1, "steel")), ...tree(30, 18, -0.2, 9), ...tree(-7, 16, -0.2, 7.6), ...tree(-9, 4, -0.2, 6), ...tree(52, -3, -0.2, 4.6),
    // the patio at the corner: a deck in its fence with picnic tables; mulch and shrubs at the other end
    unit(-6.6, -1.6, -5.4, 13.6, 1.9, 11.4, "deckWood"), ...[-11.4, -8.2, -5, -1.8].flatMap((x) => [-9.2, -5.6, -2].flatMap((b) => [unit(x, 0.3, b, 1.9, 0.75, 0.8, "plank"), ...[-0.8, 0.8].map((d) => unit(x, 0.3, b + d, 1.9, 0.42, 0.3, "plank"))])), ...[[-6.6, -11, 13.6, 0.12], [-13.3, -5.4, 0.12, 11.4]].flatMap(([x, b, w, d]) => [0.5, 0.9, 1.25].map((h) => unit(x!, 0.3 + h - 0.3, b!, w!, 0.08, d!, "ink"))), ...[-13.3, -10, -6.6, -3.3, 0.1].map((x) => unit(x, 0.3, -11, 0.14, 1.05, 0.14, "ink")), ...([[-10, -3.8], [-3.4, -7.4]] as const).map(([x, b]): Op => ({ k: "umbrella", x, y: 0.3, back: b, r: 1.3, tone: "awningRed" })),
    unit(33.2, -0.1, 0.6, 7.4, 0.7, 3.2, "maroon"), ...[31, 33.2, 35.4].map((x): Op => ({ k: "tank", x, y: 0.5, back: 0.6, r: 0.8, h: 0.9, tone: "moss" })), box(14.2, 4.6, 28.6, 1, 0.16, "maroon"), unit(28.3, 4.6, 11, 0.2, 1, 22, "maroon"), unit(14.2, 4.6, 22.1, 28.6, 1, 0.2, "maroon"), unit(27.6, 5.8, 11, 0.2, 0.9, 20, "steel"),
    box(14.2, 0, 28.4, 0.8, 0.12, "maroon"), box(14.2, 3.5, 28.4, 1.0, 0.2, "ink"), cornice(5.4, "steel", 0.4, 0.3), ...sills(maWin, "stone"), box(16.2, 0, 5.2, 6.4, 0.5, "slate"), bar(16.2, 3.0, 5.6, 0.3, 3.4, "ink", 3.4), ...[13.7, 18.7].map((x) => bar(x, 0, 0.25, 3.0, 3.3, "ink", 0.25)), ...[[7, 4.6], [22.5, 4.6]].map(([x, d]) => bar(x!, 0, 7.6, 0.35, d!, "copperRed", 3.4)), ...[4.5, 7, 9.5, 20.4, 22.7, 25].map((x) => bar(x, 0.3, 1.1, 0.7, 3.9, "green", 1.1)),
    unit(6, 5.85, 8, 2.6, 1.4, 2.2), unit(10, 5.85, 13, 1.4, 1, 1.4), unit(16, 5.85, 12, 1.2, 0.9, 1.2), unit(22, 5.85, 7, 3, 1.6, 2.4), { k: "tank", x: 25.5, y: 5.8, back: 16, r: 0.35, h: 2.4, tone: "steel" }, { k: "tank", x: 24, y: 5.8, back: 17, r: 0.35, h: 2.4, tone: "steel" }],
  signs: [{ x: 16.2, y: 4.3, w: 4.4, h: 1.7, lines: ["MARTIN'S", "BAR-B-QUE JOINT"], bg: "#7c1f1b", ink: "#fbf3df", tube: "#ffd27a", out: 0.6, neon: 1 }, { x: 7, y: 3.65, w: 6.4, h: 0.65, lines: ["WHOLE HOG, ALL DAY"], shape: "letters", bg: "transparent", ink: "#f3e8cf", out: 0.28, neon: 0.5 }],
  flank: { at: "right", windows: [{ x: 18, y: 1.0, w: 2.0, h: 2.0, cols: 2, panes: "grid", frame: "iron", trim: 0.1 }], ops: [box(11, 5.4, 22.1, 0.4, 0.2, "steel")] },
  note: "Trees and a wire hide most of the front in the photos: the window count is a guess",
};

// 2330: the Hampton Inn. White walls on a brick foot, a rim of white metal roof with gables down both sides round a flat brown roof, a blue panel over the
// lobby and a blue corner at the pool behind. A brick lobby and a drive-under with a pale gable roof stand in front.
const haDoors: Door[] = [{ x: 11.6, w: 2.2, h: 2.6, name: "Hampton Inn & Suites" }], haY = steps(4.9, 6, 2.9), HT = 22.4, haK = shell("N", [-164.3, -139.4], -56.4);
/** Gables down the two long sides, and the ones that stand on a bay of their own. */
const haWest = [24.1, 40.1, 56.1], haEast = [20.6, 44.6], haBays = [[0, 40.1], [1, 20.6], [1, 44.6]] as const;
{
  const pane = { ...dark, cols: 2, deep: 0.2 };
  for (const side of [0, 1] as const) {
    const flat = side ? haK.right(20.4) : haK.left(0), cols = side ? [8, 11, 15.4, 26.2, 29.2, 35.4, 38.4, 50.6, 53.6, 57] : [7, 10, 16.4, 19.4, 22.7, 25.5, 31, 34.2, 46.2, 49.2, 54.7, 57.5];
    flat.op(36.6, 0, 69, 3.8, 0.1, "red"); flat.op(36.6, 3.8, 69, 0.25, 0.2, "trimWhite"); for (const b of cols) for (const y of side && b < 14 ? haY : [1.1, ...haY]) flat.win(b, y, 1.25, 1.5, pane);
  }
  // bays with a cut corner on each side and glass on all three faces
  for (const [side, b] of haBays) { const w = side ? haK.right(21.5) : haK.left(-1.1); for (const y of [1.1, ...haY]) for (const d of [-0.75, 0.75]) w.win(b + d, y, 1.2, 1.7, { ...dark, cols: 1, deep: 0.12 }); }
  // the gables' white ends with a round vent
  for (const side of [0, 1] as const) for (const b of side ? haEast : haWest) { haK.side.push({ k: "poly", pts: [[b - 3.2, HT - 0.5], [b + 3.2, HT - 0.5], [b, HT + 2.5]], out: side ? -21.45 : 1.55, thick: 0.22, tone: "chalk" }, { k: "poly", pts: Array.from({ length: 8 }, (_, q): [number, number] => [b + 0.45 * Math.cos((q * Math.PI) / 4), HT + 0.7 + 0.45 * Math.sin((q * Math.PI) / 4)]), out: side ? -21.7 : 1.62, thick: 0.08, tone: "steel" }); }
  // the pool end: brick foot, windows, blue corner panels on both sides of it
  const b = haK.back(71.2); for (const x of [6.6, 8.8, 14, 16.8]) for (const y of haY.slice(0, 5)) b.win(x, y, 1.25, 1.5, pane); for (const x of [6.4, 9.6, 13, 16.4]) b.win(x, 19, 1.9, 2, { ...pane, deep: 0.3 }); b.op(12.3, 18.4, 15.9, 3, 0.16, "trimWhite"); b.op(12.6, 0, 15.6, 3.8, 0.1, "red"); haK.left(-0.4).op(67.6, 0, 7.4, 3.8, 0.1, "red"); haK.back(71.6).op(1.9, 0, 4.6, 3.8, 0.1, "red"); b.op(12.6, HT - 1.4, 15.6, 0.3, 0.2, "trimWhite");
  haK.right(20.4).op(65.6, 0.3, 9.6, 19, 0.14, "azure"); haK.right(20.4).op(7.4, 20.2, 4.6, 0.65, 0.12, "maroon"); haK.right(20.4).op(7, 19.4, 3.6, 0.5, 0.12, "maroon"); haK.left(0).door(28.3, 1.6, 2.4, "Hampton Inn, parking side"); haK.left(0).op(28.3, 2.9, 3, 0.4, 1.6, "trimWhite");
}
/** One stretch of the sloping rim: from its outer edge up to the flat roof. */
const haRim = (pts: readonly (readonly [number, number])[], tops: readonly number[], tone: Tone): Op => ({ k: "ramp", pts: pts.map(([x, b]): [number, number] => [x, -b]), tops: [...tops], deep: 0.5, tone });
const hampton: Lot = {
  id: "way/770804615", name: "Hampton Inn & Suites Nashville Vanderbilt Elliston Place", side: "N", u: [-164.3, -139.4], front: -56.4, depth: 71.5, frontDepth: 2.1, height: 5.2, tall: 25, wall: "red", cover: 0, outline: [[-164.3, -56.4], [-139.4, -56.4], [-139.4, -70.3], [-143.9, -70.3], [-143.9, -127.6], [-161.8, -127.6], [-164.3, -124]],
  blocks: [{ x: [0, 20.4], back: [2.1, 71.2], top: HT - 0.6, wall: "chalk" }, { x: [20.4, 24.9], back: [2.1, 13.9], top: 4.9, wall: "red" }, { x: [-0.4, 4.2], back: [64, 71.6], top: HT + 0.6, wall: "indigo" }],
  windows: [...sash([4.3, 6.7, 13.7, 16.3], haY.slice(0, 5), 1.1, 1.5, { cols: 2, deep: -1.9 }), ...sash([4.3, 6.9, 13.5, 16.1], [19], 1.7, 2, { cols: 2, deep: -1.9 }), ...row(13.6, 20.4, 3, 0.8, 1.8, 2.5, { cols: 2, panes: "grid", frame: "white", bar: 0.7 }), { x: 22.8, y: 1.0, w: 1.6, h: 1.9, cols: 2, panes: "sash", frame: "white" }], doors: haDoors,
  ops: [noRoofKit, ...haK.ops,
    ...haBays.flatMap(([side, b]): Op[] => { const X = (q: number): number => (side ? 20.3 + q : 0.1 - q); return [{ k: "ramp", pts: [[X(0), -(b - 2.5)], [X(1.2), -(b - 1.6)], [X(1.2), -(b + 1.6)], [X(0), -(b + 2.5)]], tops: [21.7, 21.7, 21.7, 21.7], deep: 17.8, tone: "chalk" }, { k: "ramp", pts: [[X(0), -(b - 2.5)], [X(1.2), -(b - 1.6)], [X(1.2), -(b + 1.6)], [X(0), -(b + 2.5)]], tops: [3.9, 3.9, 3.9, 3.9], deep: 4.6, tone: "red" }, ...[1.1, ...haY].flatMap((y) => [-1, 1].map((e): Op => ({ k: "ramp", pts: [[X(0.3), -(b + e * 2.36)], [X(1.02), -(b + e * 1.82)], [X(1.1), -(b + e * 1.86)], [X(0.38), -(b + e * 2.4)]], tops: [y + 1.7, y + 1.7, y + 1.7, y + 1.7], deep: 1.7, tone: "slate" })))]; }),
    // a brick vestibule on the parking side, a skirt roof round the lobby, hatched bays
    unit(-1.1, -0.4, 24.4, 2.3, 3.7, 4.6, "red"), unit(-1.1, 3.3, 24.4, 2.7, 0.35, 5, "trimWhite"), unit(-2.3, 0, 24.4, 0.1, 2.3, 2, "glass"), { k: "ramp", pts: [[10.8, 0.9], [25.3, 0.9], [24.2, -2], [10.8, -2]], tops: [3.9, 3.9, 5, 5], deep: 0.3, tone: "trimWhite" }, { k: "ramp", pts: [[25.4, 0.9], [25.4, -14], [24, -13], [24, -2]], tops: [3.9, 3.9, 5, 5], deep: 0.3, tone: "trimWhite" },
    ...steps(15.4, 5, 0.9).map((b): Op => ({ k: "ramp", pts: [[-10.6, -b], [-5.8, -(b + 1.6)], [-5.8, -(b + 1.76)], [-10.6, -(b + 0.16)]], tops: [-0.33, -0.24, -0.24, -0.33], deep: 0.2, tone: "trimWhite" })), box(10.1, 7.4, 9.6, 11.6, -1.95, "azure", 2.1), unit(-0.5, 0.4, 67.8, 0.12, 21.4, 7.8, "azure"), unit(1.9, 0.4, 71.7, 4.8, 21.4, 0.12, "azure"), ...steps(2, 9, 10).flatMap((b) => tree(-26, b, -0.8, 7.5)), ...steps(-24, 6, 10).flatMap((x) => tree(x, 99, -1.2, 8)), ...[[-4, 20, 5], [-4, 44, 5.4], [-4, 60, 5], [27.6, 30, 5.4], [27.4, 50, 5], [36, 3, 7], [44, 10, 6], [34, -9, 5], [-8, -9, 5]].flatMap(([x, b, s]) => tree(x!, b!, -0.5, s!)), ...[1.0, 4.3, 15.9, 19.4].map((x) => box(x, 5.2, 0.35, 16.4, -1.9, "trimWhite", 2.1)), box(10.2, HT - 1.2, 20.8, 0.6, -1.7, "trimWhite", 2.1), box(12.45, 0, 24.9, 0.7, 0.14, "stone"), box(12.45, 4.3, 24.9, 0.9, 0.18, "trimWhite"), awning(17, 5.1, 9.4, "trimWhite", 0.5, 1.3), roofBack(13.6, 17.0, 5.2, 1.5, -0.5, 2.1, "trimWhite"), roofBack(17.0, 20.4, 5.2, 1.5, -0.5, 2.1, "trimWhite"),
    // the drive-under
    roofBack(-0.8, 10.4, 4.3, 2.9, -15.0, -1.2, "trimWhite"), ...[-0.2, 9.8].flatMap((x): Op[] => [bar(x, 3.7, 0.5, 0.7, 14.6, "trimWhite", 13.2), ...[14.4, 8.2, 2.4].flatMap((o): Op[] => [bar(x, 0, 0.8, 1.3, o, "red", 0.8), bar(x, 1.3, 0.55, 2.5, o - 0.1, "trimWhite", 0.55)])]), bar(4.8, 3.7, 9.6, 0.7, 14.6, "trimWhite", 0.4),
    // the sloping rim with its gables, the flat brown roof sunk behind it, its machines in rows
    haRim([[-0.7, 1.4], [21.1, 1.4], [17.2, 5.4], [3.2, 5.4]], [HT - 0.4, HT - 0.4, 25, 25], "trimWhite"), haRim([[-0.7, 1.4], [3.2, 5.4], [3.2, 66.6], [-0.7, 66.6]], [HT - 0.4, 25, 25, HT - 0.4], "trimWhite"), haRim([[21.1, 1.4], [17.2, 5.4], [17.2, 66.6], [21.1, 71.8]], [HT - 0.4, 25, 25, HT - 0.4], "trimWhite"), haRim([[4.2, 71.8], [21.1, 71.8], [17.2, 66.6], [4.2, 66.6]], [HT - 0.4, HT - 0.4, 25, 25], "trimWhite"),
    ...haWest.map((b): Op => ({ k: "ridge", x0: -1.4, x1: 3.4, y: HT - 0.2, from: b - 3.3, to: b + 3.3, h: 2.9, tone: "trimWhite" })), ...haEast.map((b): Op => ({ k: "ridge", x0: 17, x1: 21.8, y: HT - 0.2, from: b - 3.3, to: b + 3.3, h: 2.9, tone: "trimWhite" })), ...[[10, 34], [7, 14], [13, 60]].map(([x, b]) => unit(x!, HT - 0.6, b!, 1.2, 3.4, 1, "trimWhite")),
    // toward Elliston Place: a walled patio by the lobby, shrub beds on the lawn, a sign in brick
    unit(15.3, -0.9, -0.4, 8, 1.05, 4, "stone"), ...([[15.3, -2.5, 8.3, 0.3], [11.2, -0.6, 0.3, 4], [19.4, -0.6, 0.3, 4]] as const).map(([x, b, w, d]) => unit(x, -0.9, b, w, 2.1, d, "red")), ...[13.4, 17].flatMap((x): Op[] => [{ k: "tank", x, y: 0.15, back: -0.6, r: 0.6, h: 0.75, tone: "slate" }]), ...arc(13, -4.6, 9.6, 2.4, -1.75, -0.1, 0.35, 1.7, "moss", 9), ...arc(13, -4.6, 9.4, 2.8, -1.75, -0.1, -0.25, 1.1, "stone", 9), ...arc(-3.6, -5.6, 6.2, 2.4, -2.9, -1.3, 0.5, 1.5, "moss", 7), ...arc(-3.6, -5.6, 6, 2.8, -2.9, -1.3, 0, 1, "stone", 7), unit(-5.7, -0.6, -17.9, 4.4, 1.7, 0.7, "red"), unit(-5.7, 0.2, -18.3, 3.8, 0.7, 0.1, "trimWhite"),
    // a brick gate and fence to the west, the pen for the bins, a pergola by the pool, stall lines
    ...[[-20, 17], [-20, 25], [-27, 17], [-27, 25]].map(([x, b]) => unit(x!, -1.4, b!, 0.8, 2.9, 0.8, "red")), ...[16.6, 25.4].map((b) => unit(-23.5, -1.3, b, 6.4, 2, 0.12, "ink")), ...([[28.5, 83.8, 5.4, 0.3], [28.5, 89.2, 5.4, 0.3], [25.8, 86.5, 0.3, 5.4], [31.2, 86.5, 0.3, 5.4]] as const).map(([x, b, w, d]) => unit(x, -1.2, b, w, 2.5, d, "red")), ...[18.4, 21.8].flatMap((x) => [72.6, 76.8, 81].map((b) => unit(x, -0.5, b, 0.25, 3.2, 0.25, "plank"))), ...steps(72.4, 10, 1).map((b) => unit(20.1, 2.7, b, 4.4, 0.16, 0.2, "plank")),
    unit(10.2, HT - 0.6, 36, 14, 0.12, 61.2, "brown"), unit(2, HT + 0.6, 67.8, 4.4, 0.14, 7.4, "brown"), ...steps(10, 14, 4).flatMap((b, i) => [unit(7 + (i % 3) * 2.4, HT - 0.5, b, 1.5, 1, 1.3, i % 4 ? "roofTin" : "trimWhite"), unit(13.4 - (i % 2) * 1.6, HT - 0.5, b + 1.6, 1.1, 0.8, 1.1, "steel")]), ...steps(12, 6, 9).map((b) => unit(10.2, HT - 0.5, b, 9, 0.35, 0.5, "steel")),
    // the pool behind, in its brick wall; hedges and beds along both parking lots
    unit(10, -0.2, 82, 20, 0.4, 19.6, "trimWhite"), unit(11.6, 0.2, 83, 7.8, 0.06, 13.8, "water"), unit(6.6, 0.2, 79, 4.2, 0.06, 5.2, "water"), unit(16, 0.2, 87.4, 2.4, 0.06, 3, "water"), unit(10, -0.2, 91.8, 20.6, 1.7, 0.5, "red"), ...[-0.2, 20.2].map((x) => unit(x, -0.2, 82, 0.5, 1.7, 19.6, "red")), ...steps(75, 6, 2.6).map((b) => unit(17.6, 0.2, b, 1.9, 0.4, 0.7, "slate")), ...[3, 17].map((x) => unit(x, 0.2, 74, 1.6, 0.8, 1.6, "plank")),
    ...steps(16, 9, 6).flatMap((b, i) => [unit(-2.6, -0.3, b, 2, 1.2 + (i % 3) * 0.5, 4.2, "moss"), unit(23.4, -0.3, b + 1, 2, 1.1 + (i % 2) * 0.6, 4.2, "moss")]), unit(27.4, -0.3, 6, 1.6, 1, 12, "moss"), unit(16, -0.3, -2.6, 9, 0.9, 1.3, "red"), unit(16, 0.6, -2.6, 8.4, 0.6, 0.9, "moss")],
  signs: [{ x: 4.8, y: 4.75, w: 4.6, h: 0.95, lines: ["HAMPTON INN"], bg: "#1d3f74", ink: "#ffffff", out: 15.1, neon: 0.8 }, { x: 17, y: 4.4, w: 5.0, h: 0.65, lines: ["INN & SUITES"], shape: "letters", bg: "transparent", ink: "#20406f", out: 0.26, neon: 0.6 }],
  flank: { at: "left", windows: [], ops: haK.side, signs: [{ x: 7, y: 19.3, w: 5.2, h: 1.9, lines: ["Hampton", "Inn & Suites"], shape: "letters", bg: "transparent", ink: "#8a1c2b", tube: "#ff6f7d", out: 0.24, neon: 0.7 }] }, extra: { windows: haK.windows, doors: haK.doors },
};

// 2222: one tall blank floor of red brown brick under a flat gravel roof. The corner, the lawn side and the back carry a deep white band on white columns
// with the brick set back under it, between them the brick goes up to a thin coping. x and back are measured from the middle brick part of the front.
const b22K = shell("N", [19.5, 36.5], -99.7), B22 = { roof: 9.5, band: 5.6, rim: 10.4 } as const;
{
  const l = b22K.left(-3.8), f = b22K.front(0), e = b22K.right(39.3);
  l.op(7.8, 0, 2.6, 5.6, 0.12, "black"); l.win(7.8, 0.3, 1.8, 4.2, { ...dark, deep: 0.3, cols: 2, bar: 0.5 }); l.op(7.8, 3.1, 2.8, 0.9, 1.3, "navy"); f.op(5.2, 0, 2.6, 5.6, 0.12, "black"); f.win(5.2, 2.7, 1.8, 2, { ...dark, deep: 0.3, cols: 2, bar: 0.5 }); f.door(5.2, 1.6, 2.5, "2222 Elliston Place"); f.op(5.2, 3.1, 2.8, 0.9, 1.6, "navy");
  for (const p of [7.4, 13.6, 20.5, 27.4, 34.3]) e.op(p, 0, 6, 0.4, 0.1, "dark");
}
/** A run of the band or of the thin coping along the roof edge, between two corners in x and back. */
const b22Edge = (x0: number, b0: number, x1: number, b1: number, band: boolean): Op[] => { const w = Math.abs(x1 - x0) + 0.4, d = Math.abs(b1 - b0) + 0.4, x = (x0 + x1) / 2, b = (b0 + b1) / 2; return [unit(x, B22.rim - 0.45, b, w + 0.12, 0.45, d + 0.12, "trimWhite"), ...(band ? [unit(x, B22.band, b, w, B22.rim - B22.band - 0.4, d, "trimWhite")] : [unit(x, B22.roof - 0.4, b, w, 1, d, "umber")])]; };
const b2222: Lot = {
  id: "strip/2222-elliston", name: "2222 Elliston Place", side: "N", u: [19.5, 36.5], front: -99.7, depth: 37.1, height: B22.roof, tall: B22.rim, wall: "umber", cover: 0,
  outline: [[14.5, -98.2], [23.3, -98.2], [23.3, -99.7], [42.2, -99.7], [42.2, -104.1], [60.8, -104.1], [60.8, -138.8], [20.7, -138.8], [20.7, -120.8], [15.7, -120.8], [15.7, -109.4], [14.5, -109.4]],
  blocks: [{ x: [-4.7, 3.8], back: [-1.2, 6.4], top: B22.roof, wall: "umber" }, { x: [-3.8, 0], back: [6.4, 21.1], top: B22.roof, wall: "umber" }, { x: [17, 22.7], back: [-0.02, 6.4], top: B22.roof, wall: "umber" }, { x: [22.7, 40.9], back: [4.7, 6.4], top: B22.roof, wall: "umber" }, { x: [17, 39.3], back: [6.4, 37.1], top: B22.roof, wall: "umber" }],
  windows: [], doors: [],
  ops: [noRoofKit, ...b22K.ops,
    // the gravel roof, cut to the walls, and what goes round its edge
    ...([[-4.9, 22.7, -1.3, 4.6], [-4.9, 41.1, 4.6, 9.6], [-3.7, 41.1, 9.6, 21], [1.3, 41.1, 21, 38.9]] as const).map(([a, e, b, d]) => unit((a + e) / 2, B22.roof, (b + d) / 2, e - a, 0.12, d - b, "rust")),
    ...([[-4.9, -1.4, 3.8, -1.4, true], [-4.9, -1.4, -4.9, 6.2, true], [3.8, -1.4, 3.8, 0, false], [3.8, 0.1, 22.6, 0.1, false], [22.6, 0.1, 22.6, 4.6, false], [22.6, 4.6, 29.4, 4.6, false], [29.4, 4.5, 41.2, 4.5, true], [41.2, 4.5, 41.2, 39, true], [1.3, 39, 41.2, 39, true], [1.3, 21, 1.3, 39, true], [-3.7, 21, 1.3, 21, false], [-3.7, 9.7, -3.7, 21, false], [-4.9, 9.7, -3.7, 9.7, false], [-4.9, 6.2, -4.9, 9.7, true]] as const).flatMap(([a, b, c, d, w]) => b22Edge(a, b, c, d, w)),
    ...([[24, 24], [2, 6], [3, 14], [33, 8]] as const).map(([x, b]) => unit(x, B22.roof + 0.1, b, 1, 0.6, 1, "steel")),
    // columns under the band, flaring into it
    ...([[-4.8, -1.3], [3.5, -1.3], [-4.8, 6]] as (readonly [number, number])[]).concat([29.8, 35.4].map((x) => [x, 4.6] as const), [4.7, 10.2, 17.1, 24, 30.9, 38.6].map((b) => [40.9, b] as const), [2, 7.6, 13.2, 18.8, 24.4, 30, 35.6].map((x) => [x, 38.6] as const)).flatMap(([x, b]) => [unit(x, -2.2, b, 0.7, B22.band + 2.2, 0.7, "trimWhite"), unit(x, B22.band - 0.9, b, 1.0, 0.9, 1.0, "trimWhite")]),
    // machines on the west side
    ...[23.4, 27.2, 31].map((b) => unit(-1.4, 0.2, b, 2.2, 2.6, 3, "trimWhite")), unit(-4.2, 0, 27, 0.2, 1.6, 13, "steel"),
    // the garden wall along the sidewalk with beds behind it, steps and planters at the corner, hedges and trees
    ...([[42.5, -0.2, 21.5, -6.2, -0.85, -0.3], [21.5, -6.2, 7.6, -6.2, -0.3, 0.55]] as const).flatMap(([a, b, c, d, y, z]): Op[] => [{ k: "ramp", pts: [[a, -b], [c, -d], [c, -(d + 0.4)], [a, -(b + 0.4)]], tops: [y, z, z, y], deep: 1.4, tone: "stone" }, { k: "ramp", pts: [[a, -(b + 0.4)], [c, -(d + 0.4)], [c, -(d + 2)], [a, -(b + 2)]], tops: [y - 0.15, z - 0.15, z - 0.15, y - 0.15], deep: 1.2, tone: "brown" }]),
    ...[0, 1, 2, 3].map((i) => unit(5.6, -0.6, -5.6 + i * 0.5, 3.4, 0.35 + i * 0.15, 0.5, "trimCream")), unit(3.6, -0.6, -4.4, 0.4, 1.3, 4.6, "stone"), unit(-0.6, -0.6, -6.5, 8.4, 1.2, 0.4, "stone"), unit(-4.8, -0.6, -4.4, 0.4, 1.2, 4.4, "stone"), unit(-0.6, -0.6, -4.4, 8, 0.9, 3.8, "brown"), ...[-3, 0.4].map((x): Op => ({ k: "tank", x, y: 0.2, back: -3.6, r: 0.8, h: 0.8, tone: "moss" })),
    unit(-7.6, -0.4, -4, 1.8, 1.5, 11, "moss"), ...[10.6, 26, 32, 38].map((x): Op => ({ k: "tank", x, y: -1.4, back: x < 20 ? -4.6 : -0.6 + (32 - x) * -0.12, r: 1.1, h: 1.9, tone: "moss" })), ...[[13.4, -2.2, 6.6], [19.4, -1.6, 5.4], [25.6, 2, 5.4]].flatMap(([x, b, s]) => tree(x!, b!, -0.3, s!)), ...tree(45.6, 2, -1, 10), ...tree(49, 6, -0.6, 8), ...tree(-4, 37, 2.4, 9.5), ...tree(-1, 41, 2.2, 7),
    // the fence across the lawn
    { k: "ramp", pts: [[42, -34.8], [65, -34.8], [65, -34.9], [42, -34.9]], tops: [2, 0.95, 0.95, 2], deep: 0.12, tone: "steel" }, { k: "ramp", pts: [[42, -34.8], [65, -34.8], [65, -34.9], [42, -34.9]], tops: [1.4, 0.35, 0.35, 1.4], deep: 0.08, tone: "steel" }, ...parts(42, 65, 10).map((x) => unit(x, 0, 34.85, 0.1, 2 - (x - 42) * 0.045, 0.1, "steel"))],
  signs: [letters(9.4, 7.4, 3.4, 0.8, "2222", "#e9e6de", 0.14, 0.4)], flank: { at: "left", windows: [], ops: b22K.side }, extra: { windows: b22K.windows, doors: b22K.doors },
  note: "The wall carries a round logo and a word that cannot be read in the photo, and no tenant was found: a plain address instead",
};

// 2214: three storeys of red brick medical offices from 2004 at the corner of Louise, cream piers, arched windows on top and a big glass corner.
const meTop = [1.95, 4.5, 8.3, 11.1, 15.2], meUp = sash(meTop, [9.2], 1.2, 2.2, { round: true, arch: 0.6, panes: "colonial" }), meMid = sash(meTop, [5.0], 1.2, 2.2), meDoors: Door[] = [{ x: 9.7, w: 1.8, h: 2.5, name: "2214 Elliston Place" }, { x: 18.8, w: 1.8, h: 2.5, name: "2214 Elliston Place shops" }];
const mePiers = [0.4, 6.4, 13.2, 17.3, 27.8];
// The lawn side and the back: tall strips of windows, round on the top floor, between flat piers.
const meK = shell("N", [88.9, 117.1], -115.8);
{ const l = meK.left(), a = meK.back(33.4), b = meK.back(31.8), up = (w: ReturnType<typeof meK.back>, p: number): void => { w.win(p, 4.6, 1.2, 2.3, { cols: 1, trim: 0.1, deep: 0.1 }); w.win(p, 8.6, 1.2, 2.3, { cols: 1, trim: 0.1, deep: 0.1, round: true, arch: 0.6 }); };
  for (let i = 0; i < 8; i++) up(l, 2.7 + i * 4); for (const p of [2.6, 6.4, 10.4]) up(a, p); for (const p of [15.4, 19.2, 23, 26]) up(b, p); for (const p of [0.4, 4.5, 8.4, 12.6]) a.op(p, 0, 0.7, 12, 0.3, "trimCream"); for (const p of [13.4, 17.3, 21.1, 24.6, 27.8]) b.op(p, 0, 0.7, 12, 0.3, "trimCream"); b.op(18, 0.2, 2.4, 2.8, 0.1, "ink"); }
const medical: Lot = {
  id: "way/662615015", name: "2214 Elliston Place", side: "N", u: [88.9, 117.1], front: -115.8, depth: 33.4, height: 13.2, wall: "red", outline: [[88.9, -115.8], [117.1, -115.8], [117.1, -147.6], [101.9, -147.6], [101.9, -149.2], [88.9, -149.2]],
  ...join(shopfront(28.2, 3.8, "navy", 4, meDoors, { x0: 13.6, x1: 27.4, base: 0.5, frame: "white" }), {
    windows: [...meUp, ...meMid, { x: 19.0, y: 5.2, w: 2.2, h: 6.2, cols: 2, panes: "grid", frame: "white", bar: 0.33 }, { x: 24.0, y: 5.2, w: 6.4, h: 6.2, cols: 6, panes: "grid", frame: "white", bar: 0.33 }, ...sash([3.4], [0.9], 2.6, 2.2)],
    ops: [noRoofKit, ...meK.ops, ...[0.4, 8.7, 16.7, 24.7, 33].map((b) => unit(-0.12, 0, b, 0.4, 12, 0.7, "trimCream")), { k: "ramp", pts: [[-3.8, -1], [-0.9, -1], [-0.9, -41], [-3.8, -41]], tops: [6.4, 6.4, 9.6, 9.6], deep: 7, tone: "moss" }, { k: "gable", x: 4, y: 3.4, w: 5.6, h: 1.7, depth: 3.2, back: -2.6, tone: "copperRed" }, ...[[10, -4.4], [1.4, -5]].flatMap(([x, b]): Op[] => [{ k: "tank", x: x!, y: 0, back: b!, r: 1.6, h: 0.5, tone: "stone" }, { k: "tank", x: x!, y: 0.4, back: b!, r: 1.3, h: 0.5, tone: "moss" }]), unit(6, 0, -5.2, 2, 0.5, 0.5, "wood"), unit(5.4, 0.1, 40, 11, 0.6, 3.4, "moss"), unit(14.1, 13.2, 15.9, 28, 0.1, 31.6, "tar"), unit(6.5, 13.2, 32.5, 12.8, 0.1, 1.7, "tar"), ...([[14.1, 0, 28.4, 0.3], [6.5, 33.4, 13.2, 0.3], [20.6, 31.8, 15.2, 0.3], [13, 32.6, 0.3, 1.6], [0, 16.7, 0.3, 33.4], [28.2, 15.9, 0.3, 31.8]] as const).map(([x, b, w, d]) => unit(x, 12.6, b, w, 1.1, d, "trimWhite")), ...([[8, 8], [11, 8], [14, 8.4], [17, 9], [8, 14.6], [20, 17], [22, 12], [14, 21], [17, 22], [11, 23], [8, 21], [20.6, 21], [4, 27], [25, 29], [24, 6]] as const).map(([x, b]) => unit(x, 13.3, b, 1.7, 1.2, 1.5, "trimWhite")), ...[12, 16].map((b) => unit(13, 13.3, b, 9, 0.5, 0.5, "steel")), unit(17.7, 4, 35, 9.4, 0.4, 3, "tar"), unit(17.7, 3.6, 36.4, 9.6, 0.5, 0.2, "trimWhite"), ...[13.4, 22].map((x) => unit(x, 0, 36.2, 0.4, 3.7, 0.4, "trimWhite")), ...Array.from({ length: 12 }, (_, i) => 3 + i * 3.3).flatMap((b, i) => tree(-2.4, b, 2 + b * 0.08, 5.4 + (i % 3) * 0.5)), ...mePiers.map((x) => box(x, 0, 0.7, 12.0, 0.3, "trimCream")), ...hoods(meUp, "trimCream"), ...sills([...meUp, ...meMid], "trimCream"), box(14.1, 12.0, 28.2, 0.5, 0.3, "trimCream"), cornice(12.4, "trimWhite", 0.9, 0.8), box(21.6, 4.6, 12, 0.4, 0.3, "trimCream"), box(21.6, 11.5, 12, 0.3, 0.3, "trimCream"), awning(18.2, 3.1, 7.4, "navy", 1.8, 1.2), awning(24.7, 3.1, 5.2, "navy", 1.8, 1.2), box(14.1, 0, 28.2, 0.6, 0.12, "stone"),
      bar(4, 0, 5, 0.5, 3.4, "red", 0.4), bar(4, 0.4, 4.6, 0.5, 2.6, "green", 1.0), { k: "umbrella", x: 1.6, y: 0.05, back: -2.4, r: 1.2, tone: "awningRed" }, { k: "umbrella", x: 7.2, y: 0.05, back: -2.2, r: 1.2, tone: "awningRed" },
      unit(20, 13.2, 14, 3.6, 2.0, 2.6), unit(9, 13.2, 11, 2.2, 1.3, 1.8), unit(12, 13.2, 14, 2.0, 1.3, 1.8), unit(15.5, 13.2, 10, 1.8, 1.2, 1.6), unit(10.5, 13.2, 19, 5.5, 0.9, 1.0), unit(18, 13.2, 19, 2, 1.2, 1.6), unit(6, 13.2, 17, 1.6, 1.6, 1.6)] }),
  doors: meDoors,
  signs: [{ x: 9.4, y: 7.55, w: 11.2, h: 1.25, lines: ["AVAILABLE", "medical office space, the waiting room is ready"], bg: "#1f4c9a", ink: "#ffffff", out: 0.42, neon: 0.2 }, letters(9.7, 4.0, 3.4, 0.55, "2214", "#5a1f18", 0.14, 0.2), { x: 21.6, y: 3.95, w: 6.4, h: 0.6, lines: ["ELLISTON SHOPS"], bg: "#14294d", ink: "#ffffff", out: 0.36, neon: 0.5 }],
  flank: { at: "right", windows: [1.5, 5.0, 8.8].flatMap((y) => sash(parts(0.8, 31.2, 8), [y], 1.2, 2.3, y > 8 ? { round: true, arch: 0.6, deep: 0.1 } : { deep: 0.1 })), ops: [...[0.4, 8.4, 16, 23.6, 31.4].map((x) => box(x, 0, 0.7, 12.0, 0.3, "trimCream")), ...parts(0.8, 31.2, 8).map((x) => box(x, 1.3, 1.5, 9.9, 0.04, "gray")), box(15.9, 12.0, 31.8, 0.5, 0.3, "trimCream")] }, extra: { windows: meK.windows },
  note: "The banner on the front says the offices are for lease. Shop tenants on the ground floor could not be confirmed",
};
// 2412 to 2424: Elliston Point, a strip of eight shops behind an arcade of orange brick, its parapet stepping up at both ends and in the middle.
const poPier = [0.6, 6.9, 13.2, 19.4, 25.6, 31.9, 38.2, 44.4, 49.7], poBay = poPier.slice(1).map((x, i) => (x + poPier[i]!) / 2);
const poName = ["Wild Berry Acai Bowls", "Elliston Point shop", "Smoothie King", "Elliston Point shop", "Elliston Point shop", "Satay", "Elliston Point shop", "Elliston Point shop"], poDoors = poBay.map((x, i): Door => ({ x, w: 1.6, h: 2.4, name: poName[i]! }));
const point: Lot = {
  id: "way/662264297", name: "Elliston Point", side: "N", u: [-341.3, -291], front: -17.6, depth: 20, height: 5.2, wall: "orange", follow: true,
  windows: poBay.flatMap((x) => [-1.95, 1.95].map((d): Win => ({ x: x + d, y: 0.4, w: 1.7, h: 2.4, cols: 1, panes: "pane", frame: "iron", trim: 0.08 }))), doors: poDoors,
  ops: [...poPier.map((x) => bar(x, 0, 0.9, 3.4, 2.4, "orange", 0.8)), bar(25.15, 3.3, 50.1, 1.9, 2.5, "orange", 0.5), bar(25.15, 5.15, 50.3, 0.16, 2.56, "steel", 0.62), unit(25.15, 3.2, -1.0, 50, 0.15, 2.2, "trimCream"),
    // stepped ends and the rounded middle with its small round window
    ...[5.2, 44.6].flatMap((x) => [bar(x, 5.2, 9.6, 0.6, 2.5, "orange", 0.5), bar(x, 5.8, 6.6, 0.5, 2.5, "orange", 0.5), bar(x, 6.28, 6.8, 0.14, 2.56, "steel", 0.62)]),
    { k: "poly", pts: [[19.4, 5.2], [31.4, 5.2], [31.4, 5.7], [28.6, 6.1], [26.8, 6.7], [25.4, 6.9], [24.0, 6.7], [22.2, 6.1], [19.4, 5.7]], out: 2.5, thick: 0.5, tone: "orange" }, bar(25.4, 5.75, 0.7, 0.7, 2.54, "brown", 0.1),
    unit(9, 5.25, 8, 2.6, 1.2, 1.8), unit(14, 5.25, 12, 1.8, 1.0, 1.6), unit(19, 5.25, 9, 4.2, 0.9, 1.6), unit(24, 5.25, 15, 1.6, 1.0, 1.4), unit(36, 5.25, 8, 2.0, 1.0, 1.6), unit(43, 5.25, 12, 2.4, 1.3, 2.0)],
  signs: [letters(poBay[0]!, 3.75, 4.8, 0.75, "WILD BERRY ACAI", "#f4efe6", 2.6), letters(poBay[1]!, 3.75, 3.4, 0.7, "OPEN LATE", "#b3202a", 2.6), letters(poBay[2]!, 3.75, 4.6, 0.75, "SMOOTHIE KING", "#b3202a", 2.6), letters(poBay[3]!, 3.75, 4.8, 0.7, "ELLISTON POINT", "#f4efe6", 2.6), letters(poBay[4]!, 3.75, 3.6, 0.7, "TAKE OUT", "#b3202a", 2.6), letters(poBay[5]!, 3.75, 3.2, 0.8, "SATAY", "#f4efe6", 2.6), letters(poBay[6]!, 3.75, 3.0, 0.7, "NAILS", "#f4efe6", 2.6), letters(poBay[7]!, 3.75, 4.4, 0.7, "CORNER SHOP", "#f4efe6", 2.6)],
  flank: { at: "right", windows: [], ops: [box(10, 4.9, 20, 0.35, 0.2, "steel")] },
  note: "Three tenants come from the map. The other five signs cannot be read in the photo and are generic",
};
// Behind 2214: a cream parking deck of three floors with murals on its tower and its street end, and the old white house with the dark roofs beside it.
// The map has neither. Outlines are from the 2026 aerial, heights are judged against 2214 in Google Earth.
const MD = { w: 43, d: 27, deck: [0.2, 3.1, 6.0], top: 8.9 } as const, mdK = shell("N", [72, 115], -163.5), mdDoors: Door[] = [{ x: 26.6, w: 1.1, h: 2.2, name: "Elliston parking deck" }];
{
  const open = (w: Wallside, a: number, b: number): void => { for (const y of MD.deck) { w.op((a + b) / 2, y + 1.1, b - a, 1.15, 0.05, "ink"); w.op((a + b) / 2, y + 2.25, b - a, 0.2, 0.16, "trimWhite"); } for (const p of steps(a, Math.round((b - a) / 5.4) + 1, (b - a) / Math.round((b - a) / 5.4))) w.op(p, 0, 0.35, MD.top, 0.12, "cream"); };
  const f = mdK.front(), r = mdK.right(MD.w); open(f, 4, 25.6); open(f, 35, 42.6); open(mdK.back(MD.d), 0.4, 42.6); open(mdK.left(), 7, 26.6);
  // clouds on the stair tower, big soft shapes on the street end
  f.op(31.2, 0, 5.6, 11.2, 0.5, "sky"); for (const [x, y, w, h, c] of [[30, 1.2, 2.6, 1.2, "turf"], [32.6, 2.4, 2, 1.4, "tan"], [30.2, 4.4, 2.8, 1.3, "white"], [32.2, 6.2, 3, 1.1, "white"], [29.8, 7.8, 2, 1.4, "trimWhite"], [32.4, 9, 2.2, 0.9, "white"]] as const) f.op(x, y, w, h, 0.54, c);
  for (const y of MD.deck) { r.op(13.5, y + 1.1, 26, 0.9, 0.05, "ink"); r.op(13.5, y + 2.0, 26.6, 1.7, 0.2, "steel"); for (const [x, w, c] of [[4, 5, "sky"], [10.6, 4.4, "navy"], [17.4, 5.6, "sky"], [23.6, 3.6, "violet"]] as const) r.op(x + (y % 1) * 2, y + 2.3, w, 1.0, 0.24, c); }
  mdK.left().op(3, 0, 6, 11.4, 0.3, "red"); mdK.left().win(3, 5, 1, 1.5, { ...dark, deep: 0.36 }); for (const x of [27.6, 34.8]) f.win(x, 9.2, 0.6, 1, { ...dark, cols: 1 });
}
const mdRoof = (x: number, b: number, w: number, d: number, h = 1): Op => unit(x, MD.top - 0.2, b, w, h, d, "trimWhite");
const muralDeck: Lot = {
  id: "strip/elliston-mural-deck", name: "Elliston parking deck", side: "N", u: [72, 115], front: -163.5, depth: MD.d, height: MD.top, wall: "cream", cover: 0, blocks: [{ x: [28.4, 34], back: [0, 5.4], y0: MD.top, top: 11.2, wall: "white" }, { x: [0, 3.6], back: [0, 6], y0: MD.top, top: 11.4, wall: "white" }],
  windows: [{ x: 38.6, y: 6.9, w: 1.4, h: 1, ...dark }], doors: mdDoors,
  ops: [noRoofKit, ...mdK.ops, unit(21.5, MD.top, 13.5, 42.8, 0.08, 26.8, "chalk"), mdRoof(21.5, 0.15, 43, 0.3), mdRoof(21.5, 26.85, 43, 0.3), mdRoof(0.15, 13.5, 0.3, 27), mdRoof(42.85, 13.5, 0.3, 27), mdRoof(22, 19.4, 33, 0.3, 1.1), unit(31.2, 11.2, 2.7, 5.8, 0.25, 5.6, "slate"), unit(1.8, 11.4, 3, 3.8, 0.25, 6.2, "slate"),
    // the ramp down at the back edge, stalls and two blue bays on the roof
    { k: "ramp", pts: [[10, -19.7], [40, -19.7], [40, -26.6], [10, -26.6]], tops: [9, 9.12, 9.12, 9], deep: 0.05, tone: "stone" }, ...steps(5, 13, 2.8).filter((x) => x < 27 || x > 35).flatMap((x) => [unit(x, MD.top + 0.09, 3, 0.12, 0.03, 5, "steel"), unit(x, MD.top + 0.09, 16.6, 0.12, 0.03, 5, "steel")]), ...[36.4, 40].map((x) => unit(x, MD.top + 0.09, 4 + (x - 36) * 1.6, 1.4, 0.03, 1.4, "blue")),
    ...steps(4, 5, 5.2).flatMap((x, i) => tree(x, -4.6 - (i % 2), -1, 6 + (i % 3)))],
  signs: [], flank: { at: "left", windows: [], ops: mdK.side }, extra: { windows: mdK.windows, doors: mdK.doors }, note: "Not on the map. Heights are read from pictures",
};
const ohK = shell("N", [79, 112], -200.5), ohDoors: Door[] = [{ x: 25, w: 1.2, h: 2.3, name: "The old house on 23rd" }];
{ const s: Partial<Win> = { panes: "sash", frame: "white", trim: 0.14, cols: 2 }; for (const [w, ps] of [[ohK.front(), [3, 7.4, 12, 17, 21, 29]], [ohK.back(14), [3, 9, 15, 21, 27, 31]], [ohK.left(), [3, 7, 11]], [ohK.right(33), [3, 7, 11]]] as const) for (const p of ps) for (const y of [1, 4.4]) w.win(p, y, 1.2, 1.9, s); }
const oldHouse: Lot = {
  id: "strip/elliston-old-house", name: "The old house on 23rd", side: "N", u: [79, 112], front: -200.5, depth: 14, height: 7, wall: "white", cover: 0, windows: [], doors: ohDoors,
  ops: [noRoofKit, ...ohK.ops, unit(16.5, 6.8, 7, 34, 0.3, 15, "trimWhite"), ...hipRoof(-0.5, 33.5, 7.1, 4.2, -0.5, 14.5, "slate"), { k: "gable", x: 8, y: 7.1, w: 8, h: 3.6, depth: 7, back: -0.5, tone: "slate" }, { k: "poly", pts: [[4.4, 7.1], [11.6, 7.1], [8, 10.2]], out: 0.4, thick: 0.1, tone: "white" },
    // the round corner bay with its pointed roof, a chimney, the low wing behind
    { k: "tank", x: 19, y: -0.8, back: -0.4, r: 2.6, h: 8, tone: "white" }, { k: "tank", x: 19, y: 7.2, back: -0.4, r: 3, h: 4.6, tone: "slate", top: 0.1 }, unit(26, 9, 9, 1, 3.6, 0.8, "red"), unit(-7, -0.6, 7, 14, 4.4, 14, "white"), ...hipRoof(-14.4, 0.4, 3.8, 2, -0.4, 14.4, "slate"), unit(25, 2.7, -1.2, 6, 0.25, 2.4, "slate"), ...[22.4, 27.6].map((x) => unit(x, -0.4, -2.2, 0.2, 3.1, 0.2, "trimWhite")), unit(33.8, -0.6, 5, 0.9, 1.3, 10, "moss"), ...tree(36, 11, -0.2, 5)],
  signs: [], flank: { at: "left", windows: [], ops: ohK.side }, extra: { windows: ohK.windows, doors: ohK.doors }, note: "Not on the map. Its outline is from the aerial, simplified to a rectangle and a wing",
};
const BLOCKS: Strip = { id: "EllistonBlocks", name: "Elliston Place, 58.5 grid", frame: { grid: 58.5, x: -206.43, z: 147.32, curb: () => 6, paved: false }, lots: [point, martins, hampton, b2222, medical, muralDeck, oldHouse], replaces: ["way/770635720"],
  ground: [
    { id: "hampton-drive", kind: "road", ring: [[-188, -58], [-122, -58], [-122, -34], [-131, -34], [-131, -46], [-188, -46]] }, { id: "hampton-lawn", kind: "lawn", ring: [[-184, -46], [-131.2, -46], [-131.2, -37], [-184, -37]] }, { id: "hampton-lot-west", kind: "road", ring: [[-188, -58], [-169.4, -58], [-169.4, -166], [-188, -166]] }, { id: "hampton-walk-west", kind: "plaza", ring: [[-169.4, -62], [-167.6, -62], [-167.6, -128], [-169.4, -128]] },
    { id: "hampton-lot-back", kind: "road", ring: [[-169.4, -148.6], [-120, -148.6], [-120, -166], [-169.4, -166]] }, { id: "hampton-walk-east", kind: "plaza", ring: [[-138.4, -72], [-136.4, -72], [-136.4, -132], [-138.4, -132]] }, { id: "hampton-lot-east", kind: "road", ring: [[-136.4, -58], [-122, -58], [-122, -148.6], [-136.4, -148.6]] },
    { id: "point-lot", kind: "road", ring: [[-341, -15.8], [-291, -15.8], [-291, 1], [-341, 11]] }, { id: "point-walk", kind: "plaza", ring: [[-341.3, -17.5], [-291, -17.5], [-291, -15.8], [-341.3, -15.8]] },
    { id: "2222-lawn", kind: "lawn", ring: [[8, -84], [58, -99.6], [58, -102], [43, -102], [43, -97.8], [8, -97.8]] }, { id: "2222-walk", kind: "plaza", ring: [[22, -88.3], [27, -89.8], [26, -97.9], [22, -97.9]] },
    { id: "2214-forecourt", kind: "plaza", ring: [[88.5, -108.8], [110.5, -115.6], [88.5, -115.6]] }, { id: "2222-back-lot", kind: "road", ring: [[10, -140], [82, -140], [82, -158], [10, -158]] }, { id: "2222-far-lot", kind: "road", ring: [[30, -158], [62, -158], [62, -186], [30, -186]] }, { id: "mural-lot", kind: "road", ring: [[28, -186], [64.4, -186], [64.4, -236], [28, -236]] }, { id: "mural-lane", kind: "road", ring: [[64.4, -190.8], [118, -190.8], [118, -197.4], [64.4, -197.4]] }, { id: "mural-drive", kind: "road", ring: [[64.4, -216], [118, -216], [118, -236], [64.4, -236]] }, { id: "mural-walk", kind: "plaza", ring: [[79, -158.6], [118, -158.6], [118, -163], [79, -163]] }, { id: "2222-corner-walk", kind: "plaza", ring: [[10, -92.6], [22, -92.6], [22, -98], [10, -98]] }, { id: "2214-walk", kind: "plaza", ring: [[117.2, -114], [122, -114], [122, -150], [117.2, -150]] },
  ],
  stalls: [{ from: [-120.5, -70], to: [-120.5, -126], turn: 0, every: 2.7 }],
  cars: [{ from: [-172.4, -74], to: [-172.4, -126], every: 2.8, turn: 0, skip: [2, 3, 7, 11, 15] }, { from: [-133.6, -76], to: [-133.6, -126], every: 2.8, turn: 0, skip: [0, 4, 5, 9, 13] }, { from: [-185, -70], to: [-185, -126], every: 2.8, turn: 0, skip: [1, 2, 5, 8, 9, 12, 16, 18] }, { from: [-336, 4], to: [-296, -4], every: 2.9, turn: 90, skip: [1, 4, 5, 8, 11] }, { from: [-332, -5], to: [-300, -5], every: 2.9, turn: 90, skip: [0, 2, 3, 6, 9] }, { from: [20, -142.6], to: [55, -142.6], every: 2.9, turn: 90, skip: [2, 7] }, { from: [34, -162], to: [58, -162], every: 2.9, turn: 90, skip: [1, 5] }, { from: [34, -196], to: [58, -196], every: 2.9, turn: 90, skip: [2, 3, 7] }, { from: [34, -212], to: [58, -212], every: 2.9, turn: 90, skip: [1, 4, 5] }, { from: [70, -232], to: [108, -232], every: 2.9, turn: 90, skip: [0, 3, 4, 8, 10] }, { from: [34, -176], to: [58, -176], every: 2.9, turn: 90, skip: [0, 4, 6] }] };

// ------------------------------------------------------------------------------------------------------------------ 2325 and 2317, each on its own line

// 2325: small condominiums of 1985. A long dark roof with four slopes over four floors of deep balconies, parking in the open ground floor.
const coY = [2.9, 5.3, 7.7, 10.1], coBay = [3.9, 11.7, 19.5, 27.2, 35.0, 42.8], coDoors: Door[] = [{ x: 45.6, w: 1.1, h: 2.2, name: "2325 Elliston Place" }];
// the back and the uphill end: balconies on every floor between posts, white walls either side of an open stair under a teal awning
const coK = shell("S", [-21.6, 25.2], 16);
{
  const b = coK.back(19.4), r = coK.right(46.8), l = coK.left(0); l.op(4.6, 0, 4, 11.4, 0.1, "ink"); for (const y of coY) { l.op(4.6, y - 0.5, 4, 0.25, 0.7, "trimWhite"); l.op(4.6, y + 0.5, 4, 0.08, 0.7, "steel"); } for (const y of coY) { for (const x of coBay) b.win(x, y, 3.4, 2, { ...dark, cols: 3 }); b.op(23.4, y - 0.5, 46.4, 0.22, 1.5, "trimWhite"); b.op(23.4, y + 0.6, 46.4, 0.08, 1.5, "steel", 1.42); b.op(23.4, y + 0.15, 46.4, 0.05, 1.5, "steel", 1.44); }
  for (const p of [0.2, 7.8, 15.6, 23.4, 31.1, 38.9, 46.6]) b.op(p, 0, 0.35, 12.3, 1.5, "chalk"); r.op(9.6, 0, 4.4, 11.6, 0.1, "ink"); for (const y of coY) { r.op(9.6, y - 0.5, 4.4, 0.25, 0.5, "trimWhite"); r.op(9.6, y + 0.5, 4.4, 0.08, 0.5, "steel"); } r.op(9.6, 10.4, 5, 0.3, 1.8, "teal");
}
const condo: Lot = {
  id: "way/766335462", name: "2325 Elliston Place", side: "S", u: [-21.6, 25.2], front: 16.0, depth: 18, height: 12.5, wall: "chalk", outline: [[-21.6, 16], [25.2, 16], [25.2, 35.4], [-21.6, 35.4]],
  windows: coY.flatMap((y) => coBay.flatMap((x): Win[] => [{ x: x - 1.7, y, w: 2.4, h: 2.0, cols: 2, panes: "pane", frame: "iron", trim: 0.08 }, { x: x + 1.7, y: y + 0.6, w: 1.5, h: 1.3, cols: 2, panes: "sash", frame: "iron", trim: 0.08 }])), doors: coDoors,
  ops: [noRoofKit, ...coK.ops, ...tree(-8, -3, -0.3, 11), ...tree(50, 16, -0.4, 6), ...tree(53, 4, -0.2, 5), unit(23.4, -1.2, 21.6, 44, 1.2, 1, "moss"), unit(51, -0.6, 8, 5, 0.75, 12, "turf"),
    box(22.2, 0, 44.4, 2.4, 0.06, "ink"), ...balconies(23.4, 46.6, coY.map((y) => y - 0.25), 1.5, "trimWhite", "steel"), ...[0.2, 7.8, 15.6, 23.4, 31.1, 38.9, 46.6].map((x) => bar(x, 0, 0.35, 12.3, 1.5, "chalk", 0.35)), ...[3.9, 11.7, 19.5, 27.2, 35.0].map((x) => bar(x, 0, 0.5, 2.5, 1.3, "chalk", 0.5)), bar(23.4, 0, 40, 0.8, 1.6, "concrete", 0.2),
    ...hipRoof(-0.7, 47.5, 12.4, 3.6, -2.2, 20, "steel"), bar(23.4, 12.25, 48.2, 0.22, 2.25, "trimWhite", 0.2),
    unit(23.4, 15.8, 8.9, 26, 0.3, 0.5, "steel"),
    // a wall of posts and rails with a strip of grass and a walk at one end, an angled wall, an apron and a bed at the other
    { k: "ramp", pts: [[-8.2, 3.9], [2.8, -30], [3.1, -29.9], [-7.9, 4]], tops: [0.6, 0.1, 0.1, 0.6], deep: 1.6, tone: "stone" }, ...parts(0, 1, 9).map((q) => unit(-8 + 11 * q, -1.4, -3.9 + 33.9 * q, 0.4, 2.3 - 0.4 * q, 0.4, "stone")), { k: "ramp", pts: [[44.8, 3.9], [55.8, -5.1], [55.6, -5.4], [44.6, 3.6]], tops: [0.95, 0.75, 0.75, 0.95], deep: 1.6, tone: "stone" }, unit(56.4, -0.9, 23, 9, 0.75, 8, "stone"), unit(56.4, -0.15, 23, 8.4, 0.3, 7.4, "moss"), ...tree(57, 23, 0, 5.4),
    // the stair and lift tower on the uphill end
    unit(-2.3, -0.6, 7.2, 3.6, 14.3, 3.4, "trimWhite"), ...[2.6, 5.4, 8.2, 11].map((y) => unit(-4.12, y, 7.2, 0.08, 1.7, 1, "ink")), unit(-2.3, 13.6, 7.2, 4.3, 0.2, 4.1, "trimWhite"), { k: "gable", x: -2.3, y: 13.8, w: 4.3, h: 1.7, depth: 4.1, back: 5.35, tone: "steel" }, unit(-1.2, 10.4, 5.2, 2.2, 0.25, 2.8, "teal")],
  signs: [{ x: 23.4, y: 1.1, w: 4.4, h: 0.6, lines: ["2325 ELLISTON PLACE"], bg: "#2c3a3d", ink: "#efe9da", out: 1.75, neon: 0.3 }],
  flank: { at: "left", windows: [], ops: coK.side }, extra: { windows: coK.windows },
};
const CONDO: Strip = { id: "Elliston2325", name: "2325 Elliston Place", frame: { grid: 46, x: -359, z: 76, curb: () => 7 }, lots: [condo], replaces: [], ground: [{ id: "end-walk", kind: "plaza", ring: [[26, 11], [28.4, 11], [28.4, 44], [26, 44]] }, { id: "corner-walk", kind: "plaza", ring: [[-21.6, 22], [-34, 22], [-34, 26.4], [-21.6, 26.4]] }, { id: "corner-apron", kind: "plaza", ring: [[-21.6, 29], [-29, 29], [-29, 35], [-21.6, 35]] }, { id: "back-parking", kind: "road", ring: [[-21, 36], [25, 36], [25, 42], [-21, 42]] }], cars: [{ from: [-18, 39], to: [22, 39], every: 2.8, turn: 90, skip: [1, 4, 5, 9, 10, 12] }] };

// 2317: a low gray strip with a ribbed metal roof behind its own small car park.
const f4Doors: Door[] = [{ x: 4.6, w: 1.8, h: 2.4, name: "Jimmy John's" }, { x: 14.6, w: 1.8, h: 2.4, name: "F45 Training Midtown Nashville" }, { x: 29.6, w: 1.8, h: 2.4, name: "2317 Elliston Place" }];
// its other sides: a row of windows on the end, piers, plain doors and one wide dark opening on the alley
const f4K = shell("S", [-19, 21.4], 33.4);
{ const r = f4K.right(40.4), b = f4K.back(22); for (const p of parts(1, 21, 6)) r.win(p, 1, 1.2, 2, { ...dark, cols: 1 }); for (const p of parts(0, 40.4, 10)) b.op(p, 0, 0.5, 4.5, 0.25, "trimWhite"); for (const p of [8, 20, 32]) b.op(p, 0, 1.1, 2.2, 0.08, "slate"); b.op(26, 0, 3.4, 3, 0.08, "ink"); for (const p of [4, 12]) b.win(p, 1.6, 1.4, 1, { ...dark, cols: 2 }); }
const f45: Lot = {
  id: "way/766335464", name: "F45 Training and shops", side: "S", u: [-19, 21.4], front: 33.4, depth: 22, height: 4.6, wall: "chalk", follow: true, outline: [[-19, 33.4], [21.4, 33.4], [18, 58.4], [-21.8, 52.8]],
  ...join(shopfront(40.4, 3.1, "ink", 2, f4Doors, { x0: 1.6, x1: 7.8, base: 0.4 }), shopfront(40.4, 3.1, "ink", 4, f4Doors, { x0: 9.6, x1: 22.4, base: 0.4 }), shopfront(40.4, 3.1, "ink", 4, f4Doors, { x0: 24.4, x1: 38.8, base: 0.4 }), {
    ops: [...f4K.ops, unit(9.6, 4.6, 12, 8.4, 0.66, 14, "trimWhite"), unit(24, -1, -21.4, 40, 1.35, 1.2, "moss"), ...[14, 27].map((x) => unit(x, -0.5, 24, 1.6, 1.5, 1.2, "steel")), unit(32, -0.5, 24.4, 2.4, 1.7, 1.6, "green"), ...tree(6, -15, -0.2, 5), ...tree(22, -15, -0.2, 5), ...tree(38, -4, -0.2, 5.6), ...tree(41, 14, -0.4, 5), box(20.2, 3.1, 40.4, 1.4, 0.2, "trimWhite"), box(20.2, 4.45, 40.8, 0.2, 0.35, "steel"), { k: "ridge", x0: -0.2, x1: 40.6, y: 4.6, from: -0.3, to: 22.2, h: 0.5, tone: "silver" }, ...row(0, 40.4, 20, 0, 1, 1).map((w) => unit(w.x, 4.62, 11, 0.07, 0.53, 21.6, "trimWhite")), unit(33.5, 4.9, 6, 2.0, 1.1, 1.6), unit(36, 4.9, 12, 1.6, 1.0, 1.4), unit(5, 4.9, 15, 2.6, 0.8, 1.4),
      // the pole sign at the entrance
      bar(29, 0, 0.35, 7.6, 18.2, "steel", 0.35)] }),
  doors: f4Doors, flank: { at: "left", windows: [], ops: f4K.side }, extra: { windows: f4K.windows },
  signs: [letters(4.7, 3.4, 5.6, 0.75, "JIMMY JOHN'S", "#e7e3da", 0.28, 0.7), { x: 14.6, y: 3.3, w: 3.4, h: 0.95, lines: ["F45"], bg: "#1a2a6c", ink: "#ffffff", tube: "#ff4040", out: 0.28, neon: 0.9 }, letters(18.8, 3.5, 4.2, 0.5, "TRAINING", "#ffffff", 0.28, 0.5), { x: 31, y: 3.35, w: 5.2, h: 0.8, lines: ["2317 ELLISTON"], bg: "#2a2c30", ink: "#f0ece2", out: 0.28, neon: 0.4 }, { x: 29, y: 4.7, w: 1.6, h: 3.0, lines: ["F45", "SUBS", "2317"], blade: 18.6, bg: "#1b1d22", ink: "#ffffff", neon: 0.6 }],
  note: "F45 at 2317 is confirmed. The sandwich shop is read from a blurred sign in the photo, the third shop is not known",
};
const SHOPS: Strip = { id: "Elliston2317", name: "2317 Elliston Place", frame: { grid: 50.3, x: -320, z: 120, curb: () => 7, paved: false }, lots: [f45], replaces: [], ground: [{ id: "f45-alley", kind: "road", ring: [[-20, 55.2], [22, 55.2], [22, 60.4], [-20, 60.4]] }] };

// ----------------------------------------------------------------------------------------------------- 23rd Avenue North, on both sides of Elliston

// The rest of Elliston 23, set square to 23rd Avenue: a ring of flats round a pool court, three wings toward Brandau Place, and a garage whose top deck
// is a playground: a ball court, two lawns and a sun deck. The Elliston front closes the ring on its east side.
const wiX = [4, 9.2, 14.4, 25, 30.2, 35.4, 46, 51.2, 63], wiRecess = [19.7, 40.7, 57.2], wiDoors: Door[] = [{ x: 14.4, w: 1.6, h: 2.5, name: "Elliston 23 Apartments, 23rd Avenue" }], WT = 22.3;
const wk = shell("N", [24.2, 90.5], -11);
/** Windows on one inner wall of the ring, floor by floor, with a balcony at every third. */
const wiWall = (w: Wallside, a: number, b: number, ground = true): void => { const n = Math.max(1, Math.round((b - a) / 3.7)); for (let i = 0; i < n; i++) { const p = a + ((i + 0.5) * (b - a)) / n; for (const y of ground ? [1.4, ...e23Floors] : e23Floors) { w.win(p, y - (i % 3 === 1 ? 0.25 : 0), i % 3 === 1 ? 2.1 : 1.6, i % 3 === 1 ? 2.2 : 1.75, { ...dark, deep: 0.2 }); if (i % 3 === 1 && y > 2) { w.op(p, y - 0.5, 2.9, 0.18, 1.1, "trimWhite"); w.op(p, y - 0.3, 2.9, 0.95, 1.1, "steel", 1.02); } } } };
function grid23(w: Wallside, ps: readonly number[]): void { for (const p of ps) for (const y of [1, ...e23Floors]) w.win(p, y, 1.8, 1.75, { ...dark, deep: 0.2 }); }
wiWall(wk.back(21.5), -1, 28, false); wiWall(wk.front(53), -1, 28, false); wiWall(wk.left(28), 21.5, 53, false); wiWall(wk.right(-1), 21.5, 53, false);
wiWall(wk.back(22.6), 49, 66); wiWall(wk.front(34.9), 49, 66); wiWall(wk.back(58), 49, 66); wiWall(wk.front(69.5), 49, 66); wiWall(wk.back(92.7), 38.4, 66); wiWall(wk.left(37.7), 74, 92);
for (const [a, b] of [[0.4, 22.2], [35.2, 57.8], [69.8, 92.4]] as const) wiWall(wk.right(66.3), a, b);
for (const [a, b] of [[22.6, 34.9], [58, 69.5]] as const) wiWall(wk.right(48.4), a, b);
for (const [w, a, b] of [[wk.right(66.3), 6, 16.4], [wk.right(66.3), 41.4, 51.6], [wk.right(66.3), 76, 86.2], [wk.back(22.6), 48.6, 66], [wk.front(34.9), 48.6, 66], [wk.back(58), 48.6, 66], [wk.front(69.5), 48.6, 66], [wk.right(48.4), 22.8, 34.7], [wk.right(48.4), 58.2, 69.3]] as const) w.op((a + b) / 2, 0.4, b - a, 21, 0.1, "slate");
{ // the garage: open decks with pale rails on its two outer sides
  const out = wk.back(103), end = wk.right(35.6); for (const [w, a, b] of [[out, -16.6, 35.6], [end, 92.8, 103]] as const) { w.op((a + b) / 2, 0.4, b - a, WT - 1.4, 0.03, "slate"); for (const y of [2.6, 5.9, 9.2, 12.5, 15.8, 19.1]) w.op((a + b) / 2, y, b - a, 1.35, 0.3, "stone"); w.op((a + b) / 2, WT - 1.2, b - a, 1.9, 0.34, "chalk"); const n = Math.max(2, Math.round((b - a) / 8.6)); for (let i = 0; i <= n; i++) w.op(a + (i * (b - a)) / n, 0, 0.7, WT, 0.42, "chalk"); }
  out.op(28.6, 0.05, 6.4, 3.4, 0.36, "slate");
}
grid23(wk.front(1.4), [-6.6, -2.6]);
const wing23: Lot = {
  id: "strip/elliston-23-wing", name: "Elliston 23, 23rd Avenue side", side: "N", u: [24.2, 90.5], front: -11, depth: 21.5, height: WT, wall: "chalk",
  outline: [[24.2, -11], [90.5, -11], [90.5, -103.7], [58.8, -103.7], [58.8, -114], [7.6, -114], [7.6, -78], [24.2, -23]],
  blocks: [{ x: [-9, 0], back: [1.4, 18], top: WT, wall: "chalk" }, { x: [9, 21], back: [21.5, 23.2], top: WT, wall: "chalk" }, { x: [26, 28], back: [33, 45], top: WT, wall: "chalk" }, { x: [-1, 1], back: [30, 42], top: WT, wall: "chalk" }, { x: [6, 20], back: [51, 53], top: WT, wall: "chalk" }, { x: [28, 48.4], back: [21.5, 73], top: WT, wall: "chalk" }, { x: [48.4, 66.3], back: [21.5, 22.6], top: WT, wall: "chalk" }, { x: [-16, -1], back: [18, 66], top: WT, wall: "chalk" }, { x: [-16, 28], back: [53, 66], top: WT, wall: "chalk" }, { x: [48.4, 66.3], back: [34.9, 58], top: WT, wall: "chalk" }, { x: [37.7, 66.3], back: [69.5, 92.7], top: WT, wall: "chalk" }, { x: [-16.6, 35.6], back: [66, 103], top: WT - 0.4, wall: "stone" }],
  windows: [...sash(wiX, e23Floors, 1.7, 1.7, dark), ...sash(wiRecess, e23Floors.map((y) => y - 0.25), 2.2, 2.2, dark), ...sash([4, 9.2, 25, 30.2, 35.4, 46, 51.2, 63], [1.0], 2.0, 2.4, dark)], doors: wiDoors,
  ops: [noRoofKit, ...wk.ops, box(33.15, 0, 66.3, 4.9, 0.12, "orange"), cornice(4.9, "trimWhite", 0.35, 0.3), box(31, 5.3, 41, 16.2, 0.12, "slate"), ...[0.5, 10.6, 17, 22.4, 38, 43.4, 52, 59.4, 65.8].map((x) => box(x, 5.25, 0.9, 16.6, 0.24, "trimWhite")), cornice(21.8, "trimWhite", 0.55, 0.5), ...wiRecess.flatMap((x) => balconies(x, 3.6, e23Floors.map((y) => y - 0.4), 1.1)), awning(14.4, 3.0, 3.4, "steel", 1.4, 0.35),
    // rows of condensers and a few larger units on the white roof
    ...([[8, 12, 3, 3], [18, 10, 3, 3], [29, 9, 5, 3], [40, 11, 4, 2], [56, 8, 2, 4], [32, 27, 3, 4], [38.6, 27, 2, 3], [33, 40, 4, 4], [55, 42, 3, 4], [42, 60, 2, 4], [52, 76, 3, 4], [44, 78, 3, 3], [2, 57, 5, 3], [15, 57.6, 3, 2], [-8, 30, 2, 5], [-8, 44, 2, 4]] as const).flatMap(([x, b, nx, nb]) => steps(x, nx, 1.9).flatMap((p) => steps(b, nb, 1.6).map((q) => unit(p, WT + 0.05, q, 1, 1, 0.95, "steel")))), ...([[14, 6], [46, 15], [58, 50], [35, 58], [46, 88], [20, 60]] as const).map(([x, b]) => unit(x, WT, b, 1.9, 1.4, 1.7, "roofTin")),
    unit(34.4, WT, 68.4, 6, 2.9, 5, "trimWhite"),
    // the deck over the garage: parking to the north, the ball court in its fence, a gray terrace with two round lawns, chairs and boulders
    unit(6, WT - 0.4, 75, 45, 0.1, 17.6, "stone"), ...steps(-15, 7, 2.7).flatMap((x) => [70, 80].map((b) => unit(x, WT - 0.3, b, 0.12, 0.03, 5, "trimWhite"))), unit(9.4, WT - 0.4, 93.2, 51.6, 0.14, 19, "roofTin"), unit(31.8, WT - 0.4, 77, 7, 0.14, 14, "roofTin"), unit(27.4, WT - 0.28, 69.4, 7, 0.14, 5.6, "turf"),
    unit(14, WT - 0.3, 72, 19, 0.06, 11, "slate"), unit(14, WT - 0.24, 72, 14.6, 0.06, 6.6, "sky"), unit(14, WT - 0.2, 72, 4.4, 0.06, 6.6, "blue"), unit(14, WT - 0.2, 72, 0.12, 1.1, 6.6, "ink"), ...[66.6, 77.4].flatMap((b) => [0.9, 2].map((h) => unit(14, WT - 0.3 + h, b, 19, 0.06, 0.06, "ink"))), ...steps(4.6, 8, 2.7).flatMap((x) => [66.6, 77.4].map((b) => unit(x, WT - 0.3, b, 0.08, 2.4, 0.08, "ink"))),
    { k: "tank", x: 5, y: WT - 0.3, back: 93.6, r: 8.7, h: 0.3, tone: "stone" }, { k: "tank", x: 5, y: WT - 0.2, back: 93.6, r: 8.2, h: 0.3, tone: "turf" }, ...[-13, -9.4].flatMap((x): Op[] => [{ k: "tank", x, y: WT - 0.3, back: 89, r: 4.7, h: 0.28, tone: "stone" }, { k: "tank", x, y: WT - 0.2, back: 89, r: 4.3, h: 0.3, tone: "turf" }]),
    ...([[20, 90], [24, 96], [28, 93], [22, 100], [29, 99], [-5, 98], [-9, 99], [-3, 86], [17, 86]] as const).map(([x, b]) => unit(x, WT - 0.26, b, 1.6, 0.5, 0.7, "awningRed")), ...([[31, 74], [32, 78], [30.6, 82], [33, 85]] as const).flatMap(([x, b]) => [unit(x, WT - 0.26, b, 1.1, 0.75, 1.1, "slate"), unit(x, WT + 1.9, b, 2.6, 0.12, 2.6, "slate"), unit(x, WT, b, 0.08, 2, 0.08, "steel")]), unit(-6, WT - 0.3, 98, 7, 0.22, 3, "stone"), unit(16.6, WT - 0.3, 86, 3, 0.22, 4, "stone"), unit(-3.6, WT - 0.3, 83.6, 4, 0.22, 2, "stone"),
    ...([[5, 93.6, 8.7], [-11.2, 89, 6.3]] as const).flatMap(([x, b, q]) => [...arc(x, b, q, 0.07, 0, Math.PI * 2, WT + 0.85, 0.07, "steel", 28), ...arc(x, b, q, 0.05, 0, Math.PI * 2, WT + 0.4, 0.05, "steel", 28), ...steps(0, 10, 0.6283).map((a) => unit(+(x + q * Math.cos(a)).toFixed(2), WT - 0.3, +(b + q * Math.sin(a)).toFixed(2), 0.08, 1.15, 0.08, "steel"))]), ...arc(-2, 100, 11.4, 1.5, -2.2, -0.5, WT - 0.2, 0.1, "trimWhite", 12),
    // round tables and chairs on the terrace and in the two notches
    ...([[22, 92], [27, 98], [19, 99], [31, 90], [25, 87]] as const).flatMap(([x, b]): Op[] => [{ k: "tank", x, y: WT - 0.26, back: b, r: 0.75, h: 0.72, tone: "trimWhite" }, ...[-1.2, 1.2].map((d) => unit(x + d, WT - 0.26, b, 0.55, 0.45, 0.55, "slate"))]), ...([[52, 26], [60, 31], [52, 61], [60, 66]] as const).flatMap(([x, b]): Op[] => [{ k: "tank", x, y: 1.7, back: b, r: 0.8, h: 0.8, tone: "trimWhite" }, ...[-1.3, 1.3].map((d) => unit(x + d, 1.7, b, 0.6, 0.5, 0.6, "awningRed"))]), ...[28.8, 63.8].map((b) => unit(64.6, 1.7, b, 0.08, 1.1, 10, "steel")),
    unit(31, WT + 0.1, 16, 9, 0.7, 0.9, "steel"), ...([[20, 12, 4, 3], [48, 12, 3, 4], [60, 14, 2, 4], [40, 44, 2, 5], [58, 80, 3, 3], [40, 86, 3, 3], [0, 60, 4, 2]] as const).flatMap(([x, b, nx, nb]) => steps(x, nx, 1.9).flatMap((p) => steps(b, nb, 1.6).map((q) => unit(p, WT + 0.05, q, 1, 1.05, 0.95, "steel")))), ...([[17, 88.5], [22, 95], [26, 90.6], [30, 97]] as const).flatMap(([x, b]) => [unit(x, WT - 0.27, b, 2.6, 0.12, 2, "gray")]), ...arc(-3.2, 84, 9, 1.4, 0.3, 1.7, WT - 0.2, 0.12, "trimWhite", 12), ...[74, 88, 102].map((b) => unit(35.3, WT + 0.75, b, 0.1, 0.1, 13, "steel")), ...steps(68, 13, 2.8).map((b) => unit(35.3, WT - 0.3, b, 0.1, 1.1, 0.1, "steel")), unit(2, WT, 13, 8, 2, 3.4, "roofTin"), unit(26, WT + 0.1, 57.6, 1, 0.7, 6, "steel"),
    // the pool court, one floor up over the shops
    unit(13.5, 0, 37.2, 29, 5, 31.6, "stone"), { k: "tank", x: 15.4, y: 5, back: 38, r: 6, h: 0.1, tone: "sky" }, unit(13, 5, 42, 9, 0.1, 6.4, "sky"), ...steps(8, 8, 1.7).map((x, i) => unit(x, 5, 29.6 - Math.abs(i - 3.5) * -0.35, 0.8, 0.4, 1.8, "trimWhite")), ...([[2, 26], [2, 47], [25.6, 27], [25.6, 47], [14, 50.4]] as const).map(([x, b]) => unit(x, 5, b, 3, 1.2, 3.6, "moss")), unit(3, 5, 38, 4, 2.6, 7, "plank"), unit(24, 5, 38, 2, 0.9, 5, "red"),
    // planting between the wings and along the avenue
    ...([[57, 28.8], [57, 63.8]] as const).flatMap(([x, b]) => [unit(x, 0, b, 15, 1.7, 9, "stone"), unit(x + 4, 1.7, b, 5, 1.1, 7, "moss"), unit(x - 4, 1.7, b, 3, 0.8, 3, "slate")]), unit(38, -0.5, -2.4, 52, 1.2, 1.1, "moss"), ...[6, 24, 32, 44, 60].map((x) => unit(x, -0.4, -1, 5, 1, 1, "moss"))],
  signs: [{ x: 14.4, y: 3.5, w: 3.2, h: 0.55, lines: ["ELLISTON 23"], bg: "#20262c", ink: "#ffffff", out: 0.3, neon: 0.5 }],
  flank: { at: "left", windows: [], ops: wk.side }, extra: { windows: wk.windows, doors: wk.doors },
  note: "The inner walls are seen from above only: their windows follow the Elliston front",
};
// 2305: a big old brick house in the trees, dark roofs with four slopes and tall chimneys, now apartments.
const hoY = [1.6, 5.6], hoWin = sash([2.4, 5.0, 10.4, 13.2], hoY, 1.3, 2.0), hoDoors: Door[] = [{ x: 7.8, w: 1.3, h: 2.4, name: "2305 Elliston Place Apartments" }];
const house: Lot = {
  id: "way/770804611", name: "2305 Elliston Place", side: "N", u: [-34.4, -18.9], front: -12.6, depth: 26.4, frontDepth: 11.9, height: 9.4, wall: "red", outline: [[-34.4, -12.6], [-18.9, -12.6], [-18.9, -24.4], [-23, -24.4], [-23, -39], [-34.4, -39]],
  blocks: [{ x: [0, 11.4], back: [11.9, 26.4], top: 9.4, wall: "red" }], windows: hoWin, doors: hoDoors,
  ops: [...sills(hoWin, "stone"), ...hoods(hoWin, "stone", 0.16, 0.1), box(7.75, 0, 15.5, 0.9, 0.14, "stone"), cornice(9.0, "trimWhite", 0.4, 0.5), { k: "gable", x: 7.75, y: 9.35, w: 16.6, h: 4.8, depth: 13.0, back: -0.4, tone: "steel" }, { k: "gable", x: 5.7, y: 9.35, w: 12.4, h: 4.2, depth: 16.5, back: 10.6, tone: "steel" }, unit(11.6, 9, 5.5, 0.9, 5.6, 0.9, "red"), unit(1.4, 9, 20, 0.9, 5.6, 0.9, "red"), unit(7.8, 14.0, 6.5, 1.4, 0.3, 1.2, "trimWhite"),
    bar(7.8, 3.0, 6.4, 0.35, 2.4, "trimWhite", 2.4), ...tree(-5, 6, 0.3, 12), ...tree(-4, 20, 0.4, 9), ...tree(19, -3, -0.2, 7.4), ...tree(14, 31, -0.2, 7), ...[5.0, 10.6].map((x) => bar(x, 0, 0.35, 3.0, 2.3, "trimWhite", 0.35))],
  signs: [{ x: 10.0, y: 2.2, w: 1.1, h: 0.4, lines: ["2305"], bg: "#efe9dc", ink: "#5a1f18", out: 0.12, neon: 0.2 }],
  flank: { at: "right", windows: sash([2.6, 6, 9.4], hoY, 1.7, 2.0, { cols: 3 }), ops: [box(5.95, 0, 11.9, 0.9, 0.14, "stone")] },
  note: "The address is from an apartment listing on this side of the street, the front on 23rd stands behind trees: door and porch are a guess",
};
const boDoors: Door[] = [{ x: 1.6, w: 1.0, h: 2.2, name: "107 23rd Avenue North" }];
const booth: Lot = {
  id: "way/770804610", name: "107 23rd Avenue North", side: "N", u: [-91.4, -84.2], front: -29.4, depth: 2.4, height: 3.1, wall: "white",
  windows: [{ x: 4.7, y: 1.0, w: 2.4, h: 1.3, cols: 2, panes: "pane", frame: "iron" }], doors: boDoors,
  ops: [unit(3.6, 3.1, 3.2, 7.4, 0.7, 7.0, "trimWhite"), ...[0.4, 6.8].map((x) => bar(x, 0, 0.45, 3.1, -6.0, "trimWhite", 0.45))],
  signs: [{ x: 3.6, y: 3.2, w: 1.6, h: 0.5, lines: ["107"], bg: "#e8e4da", ink: "#30343a", out: 0.36, neon: 0.2 }], note: "A flat white canopy over a drive at the back of a small car park. The booth under it is a guess",
};
const AVENUE: Strip = { id: "Avenue23", name: "23rd Avenue North", frame: { grid: 328.5, x: -243, z: 207, curb: () => 5, paved: false }, lots: [booth, house, wing23], replaces: [],
  ground: [{ id: "e23-walk", kind: "plaza", ring: [[13, -7], [90, -7], [90, -10.9], [24, -10.9], [15, -10.9]] }, { id: "e23-lane", kind: "road", ring: [[-14, -114.4], [60, -114.4], [60, -132], [-14, -132]] }, { id: "e23-ramp", kind: "plaza", ring: [[60, -104.6], [88, -104.6], [88, -132], [60, -132]] }, { id: "e23-brandau", kind: "plaza", ring: [[90.7, -11], [93.6, -11], [93.6, -104], [90.7, -104]] }] };

// ------------------------------------------------------------------------------------------------------------------ Louise Avenue and Hayes Street

// The long wing of the hotel down Louise Avenue, over a strip of lawn on the roof of its base.
const hwX = [3, 7.6, 12.2, 16.8, 21.4, 26, 30.6], hwDoors: Door[] = [{ x: 24, w: 1.5, h: 2.5, name: "Holiday Inn Express, Louise Avenue" }];
const hotelWing: Lot = {
  id: "strip/2221-elliston-wing", name: "Holiday Inn Express, Louise Avenue side", side: "S", u: [11, 45], front: 11.1, depth: 25, frontDepth: 3.4, height: 7.6, wall: "charcoal", outline: [[11, 11.1], [39, 11.1], [44.4, 29.6], [44.4, 36.1], [11, 36.1]],
  blocks: [{ x: [0, 34], back: [3.4, 21], top: 27.0, wall: "white" }, { x: [0, 34], back: [21, 25], top: 7.6, wall: "charcoal" }],
  windows: [...sash(hwX, [4.4], 2.4, 2.5, hiGlass), ...sash(hwX.filter((x) => Math.abs(x - 24) > 2.8), [0.7], 2.4, 2.8, hiGlass), ...sash(hwX, hiUp, 1.9, 1.6, { ...dark, deep: -3.4 })], doors: hwDoors,
  ops: [noRoofKit, ...hwK.ops, unit(17, 27, 12.2, 33.4, 0.12, 17.2, "trimWhite"), unit(-5.6, 7.52, 1.75, 12.6, 0.2, 3.1, "turf"), unit(-5.6, 7.3, 0.1, 12.8, 0.45, 0.3, "steel"), ...[[6, 8], [14, 16], [22, 8], [29, 15]].map(([x, b]) => unit(x!, 27.1, b!, 0.9, 0.5, 0.9, "steel")),
    // the pool on its deck one floor up, over the drive to the garage
    { k: "ramp", pts: [[-5, -22], [13, -22], [13, -42.4], [2, -42.4]], tops: [5.8, 5.8, 5.8, 5.8], deep: 7, tone: "white" }, { k: "ramp", pts: [[-4.2, -24.5], [1.4, -40.6], [1.3, -40.63], [-4.3, -24.53]], tops: [4.2, 4.2, 4.2, 4.2], deep: 4.6, tone: "ink" }, ...[26, 31.6, 37.2].map((b) => unit(13.02, 1, b, 0.1, 3.2, 4.4, "ink")), unit(7.6, 0, 42.42, 8.4, 3.8, 0.1, "ink"), unit(5.4, 5.8, 30, 6, 0.08, 12.6, "stone"), unit(5.4, 5.84, 30, 5.2, 0.08, 11.8, "water"), unit(12.9, 5, 32.2, 0.3, 1.9, 20.6, "chalk"), unit(7.5, 5, 42.3, 11.2, 1.9, 0.3, "chalk"), ...[27, 30, 33, 36].map((b) => unit(11.2, 5.8, b, 1.9, 0.4, 0.7, "slate")),
    // beds and lawn at the Hayes Street end and along the walk, a white pen for the bins
    unit(36.8, 0.8, 18, 4.6, 1.4, 36, "stone"), unit(36.8, 2, 18, 4, 0.5, 35.4, "moss"), ...[[22.5, 36, 10, 0.3], [22.5, 41.6, 10, 0.3], [17.5, 38.8, 0.3, 5.6]].map(([x, b, w, d]) => unit(x!, 0.8, b!, w!, 2.4, d!, "trimWhite")), ...[[19.6, 38.6], [22.8, 39], [25.6, 38.4]].map(([x, b]) => unit(x!, 1, b!, 1.8, 1.5, 1.6, "steel")),
    // islands with a slanted edge that turn the walk into a zigzag along the parking bays
    ...[-8, 5, 18, 31].flatMap((x): Op[] => { const g = (q: number): number => -1.3 + (q + 1) * 0.063, a = x - 4, b = x + 4; return [[0, 0.34, "stone"], [0.25, 0.5, "moss"]].map(([m, y, tone]) => ({ k: "ramp", pts: [[a + +m!, 6.2 - +m! * 0.6], [b - +m!, 6.2 - +m! * 0.6], [b - 2.2 - +m!, 3.4 + +m! * 0.6], [a + 2.2 + +m!, 3.4 + +m! * 0.6]], tops: [g(a) + +y!, g(b) + +y!, g(b) + +y!, g(a) + +y!], deep: 0.7, tone: tone as Tone })); }), ...tree(38, 30, -0.4, 4.6), ...tree(1, 47, 0.2, 5),
    box(17, 7.3, 34, 0.35, 0.2, "steel"), { k: "deck", x0: 0.4, x1: 33.6, from: 0.4, to: 3.2, y: 7.65, tone: "turf", turf: true }, ...[0.6, 9.9, 19.1, 28.3].map((x) => box(x, 7.8, 0.9, 18.6, -3.15, "black", 3.4)), box(14.5, 23.3, 10.1, 0.8, -3.15, "black", 3.4), awning(24, 3.0, 3, "steel", 1.4, 0.3), unit(10, 27, 10, 2, 1, 2), unit(22, 27, 12, 2.4, 1.2, 2)],
  signs: [],
  flank: { at: "left", windows: [], ops: hwK.side }, extra: { windows: hwK.windows },
};
const LOUISE: Strip = { id: "Louise", name: "Louise Avenue", frame: { grid: 328.5, x: -126, z: 240, curb: () => 4.6 }, lots: [hotelWing], replaces: [],
  ground: [{ id: "hotel-court", kind: "slab", ring: [[10, 32.2], [32, 32.2], [32, 58], [10, 58]] }, { id: "hotel-walk", kind: "plaza", ring: [[4, 5.6], [48, 5.6], [48, 11], [4, 11]] }, { id: "hotel-end-walk", kind: "plaza", ring: [[2, 5.6], [5, 5.6], [5, 56], [2, 56]] }],
  cars: [{ from: [28.6, 39], to: [28.6, 45], every: 2.8, turn: 0 }, { from: [14, 39], to: [14, 48], every: 2.9, turn: 0, skip: [2] }] };

// Five townhouses on Hayes Street under one long dark roof: cream stone and wide windows on the street, dark glazed bays behind, terraces cut into both
// slopes with a gable behind each. The driveways and small planted beds are at the back.
const toBay = [3.4, 9.5, 15.6, 21.7, 27.8], toDoors: Door[] = toBay.map((x, i) => ({ x: x - 1.9, w: 1.1, h: 2.3, name: `Hayes Street townhouse ${i + 1}` })), toK = shell("N", [52, 83.2], -8.9), TO = { eave: 9.5, rise: 2.8 } as const;
{
  const f = toK.front(), b = toK.back(23.8); f.op(15.6, 0, 31.2, TO.eave, 0.06, "ivory");
  for (const x of toBay) {
    f.win(x + 1, 0.8, 2.6, 1.9, { cols: 3, panes: "sash", frame: "white", deep: 0.14 }); for (const y of [3.7, 6.8]) { f.win(x, y, 4.2, 2, { cols: 4, panes: "pane", frame: "iron", deep: 0.14 }); f.op(x, y - 0.4, 4.8, 0.2, 0.9, "trimCream"); f.op(x, y - 0.2, 4.8, 0.08, 0.9, "ink", 0.8); f.op(x, y + 0.55, 4.8, 0.08, 0.9, "ink", 0.8); f.op(x, y + 0.15, 4.8, 0.05, 0.9, "ink", 0.8); }
    b.op(x, -2, 5, TO.eave + 1.6, 0.5, "slate"); b.op(x, -2, 3.2, 2.4, 0.56, "trimWhite"); for (const y of [1, 4, 7]) b.win(x, y, 4.2, 2, { cols: 4, panes: "pane", frame: "iron", deep: 0.62 });
  }
}
/** A terrace edge: a low pale curb with a thin rail on posts standing on it. */
const terraceRail = (x: number, b: number, w: number): Op[] => [unit(x, TO.eave + 0.9, b, w, 0.4, 0.2, "concrete"), unit(x, TO.eave + 1.85, b, w, 0.07, 0.07, "slate"), ...[-0.5, -0.25, 0, 0.25, 0.5].map((k) => unit(x + k * (w - 0.1), TO.eave + 1.2, b, 0.07, 0.7, 0.07, "slate"))];
const town: Lot = {
  id: "way/662618641", name: "Hayes Street townhouses", side: "N", u: [52, 83.2], front: -8.9, depth: 23.8, height: TO.eave, wall: "red", windows: [], doors: toDoors,
  ops: [noRoofKit, ...toK.ops, box(15.6, 0, 31.2, 0.6, 0.16, "stone"), cornice(9.1, "trimWhite", 0.4, 0.3), ...[0.4, 6.4, 12.5, 18.6, 24.7, 30.8].map((x) => box(x, 0, 0.5, 9.4, 0.4, "stone")), { k: "ridge", x0: -0.3, x1: 31.5, y: TO.eave, from: -0.5, to: 24.3, h: TO.rise, tone: "steel" }, ...[0.05, 31.15].flatMap((x) => Array.from({ length: 8 }, (_, i) => unit(x, TO.eave - 0.1 + i * 0.33, 11.9, 0.3, 0.35, 23.4 * (1 - (i + 1.6) / 9), "red"))),
    // terraces: a pale floor in the slope with a rail in front and the gable end with its glass behind
    ...[8.3, 18.8, 28.6].flatMap((x): Op[] => [unit(x, TO.eave - 0.1, 2.3, 4.6, 1.1, 4.6, "concrete"), ...terraceRail(x, 0.5, 4.4), unit(x, TO.eave + 0.6, 5.6, 4.6, 2.2, 1.8, "slate"), unit(x, TO.eave + 1.1, 4.68, 3.4, 1.5, 0.1, "glass")]),
    ...[3.4, 13.8, 23.8].flatMap((x): Op[] => [unit(x, TO.eave - 0.1, 21.4, 5.8, 1.1, 4.4, "concrete"), ...terraceRail(x, 23.3, 5.6), unit(x, TO.eave + 0.6, 16, 5.8, 1.5, 6.6, "slate"), roofBack(x - 3.2, x + 3.2, TO.eave + 2, 1.5, 12, 19.6, "steel"), unit(x, TO.eave + 1.05, 19.36, 4, 1.3, 0.1, "glass")]),
    // behind: a driveway to every house, a bed with a small tree between them
    ...toBay.map((x): Op => ({ k: "ramp", pts: [[x - 1.75, -24], [x + 1.75, -24], [x + 1.75, -37], [x - 1.75, -37]], tops: [-1.95 + x * 0.014, -1.9 + x * 0.014, -2.2, -2.25], deep: 0.6, tone: "stone" })), ...[0.6, 6.45, 12.55, 18.65, 24.75, 30.6].flatMap((x) => [unit(x, -3, 29, 1.6, 1.25, 8, "stone"), unit(x, -1.8, 29, 1.3, 0.3, 7.6, "brown"), ...tree(x, 30, -1.6, 4.2)])],
  signs: [], flank: { at: "left", windows: sash([5, 12, 19], [1.0, 4.2, 7.2], 1.2, 1.8), ops: [] }, extra: { windows: toK.windows },
  note: "The street front is seen only at a slant between its neighbors: the window count there is a guess",
};
// A seven-storey brick apartment block of the twenties with two wings coming forward, white windows and a pale stone base and crown.
const apY = [1.3, 4.2, 7.05, 9.9, 12.75, 15.6, 18.0], apX = [2.6, 5.6, 22.8, 26.4, 30.6, 33.4, 39.6, 43.2, 46.4, 63.6, 67.4], apOut = [11.4, 14.5, 17.6, 52.4, 55.5, 58.6], apDoors: Door[] = [{ x: 35.2, w: 1.8, h: 2.5, name: "Hayes Street apartments" }];
// the back of the apartments: dull brick, small white windows and pairs in turn, white downpipes, gray panels beside the stairs, a pale foot
const apK = shell("N", [86.7, 157.1], -18.7);
{
  const b = apK.back(12.6), r = apK.right(70.4), sashes = { cols: 2, panes: "sash", frame: "white", trim: 0.12 } as const; b.op(35.2, 0, 70.4, 1.6, 0.14, "stone"); b.op(35.2, 19.9, 70.4, 0.7, 0.3, "trimCream");
  for (const y of apY) { for (const p of steps(2.4, 11, 6)) { b.win(p, y, 0.9, 1.6, { ...sashes, cols: 1 }); b.win(p + 2.4, y, 1.9, 1.7, sashes); } b.win(68, y, 0.9, 1.6, { ...sashes, cols: 1 }); for (const p of [3.2, 6.4, 9.6]) r.win(p, y, 1.1, 1.6, { ...sashes, cols: 1 }); }
  for (const p of steps(7.2, 9, 7)) b.op(p, 0.4, 0.16, 19.4, 0.2, "trimWhite"); for (const p of [13.4, 31.6, 38.8, 57]) for (const y of apY) b.op(p, y + 1.9, 1.7, 1, 0.08, "slate");
}
const apartments: Lot = {
  id: "way/662618644", name: "Hayes Street apartments", side: "N", u: [86.7, 157.1], front: -18.7, depth: 12.6, height: 20.6, wall: "red", outline: [[86.7, -18.7], [96.3, -18.7], [96.3, -11.7], [106.1, -11.7], [106.1, -18.7], [137.3, -18.7], [137.3, -11.4], [147.3, -11.4], [147.3, -18.7], [157.1, -18.7], [157.1, -31.3], [86.7, -31.3]],
  windows: [...sash(apX, apY.slice(1), 1.3, 1.6), ...sash(apX.filter((x) => Math.abs(x - 35.2) > 3), [1.3], 1.3, 1.6)], doors: apDoors,
  ops: [noRoofKit, ...apK.ops, unit(35.2, 20.6, 6.3, 70, 0.1, 12.2, "gray"), ...[14.5, 55.5].flatMap((x) => [unit(x, 20.8, -3.4, 9.8, 0.08, 7, "gray")]),
    // two white roof houses with pointed caps, a brick chimney, vents
    ...[17.5, 52.6].flatMap((x): Op[] => [unit(x, 20.6, 5, 4, 2.2, 4, "trimWhite"), { k: "gable", x, y: 22.8, w: 4.6, h: 1.9, depth: 4.6, back: 2.8, tone: "steel" }]), unit(33.4, 20.6, 10.6, 1.4, 3.6, 1.2, "red"), ...[4, 10, 24, 29, 38, 44, 61, 66].map((x, q) => unit(x, 20.6, 3 + (q % 3) * 3, 0.8, 0.9, 0.8, "trimWhite")),
    // cream bays in the corners beside both wings, cream strips and crests
    ...[8.6, 20.4, 49.6, 61.4].flatMap((x): Op[] => [{ k: "ramp", pts: [[x - 1.5, 0], [x + 1.5, 0], [x + 0.8, 1.6], [x - 0.8, 1.6]], tops: [20.6, 20.6, 20.6, 20.6], deep: 22, tone: "trimCream" }, ...apY.flatMap((y) => [unit(x, y - 0.12, -1.62, 1.5, 1.9, 0.12, "trimWhite"), unit(x, y, -1.68, 1.15, 1.6, 0.12, "glass"), unit(x, y + 0.77, -1.74, 1.15, 0.08, 0.1, "trimWhite")])]), ...[14.5, 55.5].flatMap((x) => [-4.3, 4.3].map((d) => unit(x + d, 3.4, -7.35, 1, 17, 0.2, "trimCream"))), ...[3, 28, 42, 67].map((x) => box(x, 18.3, 4.6, 2.4, 0.16, "trimCream")),
    // a low wall along the sidewalk, open at the walks; a planted bed at the north end, a fence behind the car park
    ...([[0, 22, -0.1, 0.55], [28.4, 32, 0.5, 0.4], [38.6, 42.6, 0.15, 0], [50.6, 69.2, -0.35, -0.75]] as const).map(([a, e, y, z]): Op => ({ k: "ramp", pts: [[a, 8.6], [e, 8.6], [e, 8.2], [a, 8.2]], tops: [y + 0.1, z + 0.1, z + 0.1, y + 0.1], deep: 1.3, tone: "stone" })), unit(74.4, -2, 6.4, 6, 0.85, 11.6, "stone"), unit(74.4, -1.15, 6.4, 5.4, 0.25, 11, "moss"), ...tree(74.4, 4, -1, 6), ...tree(75, 9.6, -1, 5), { k: "ramp", pts: [[0, -43.2], [80, -39.6], [80, -39.7], [0, -43.3]], tops: [-1.3, 0.2, 0.2, -1.3], deep: 1.3, tone: "slate" }, ...[8, 22, 36, 50, 64].flatMap((x) => [unit(x, 0, 12.7, 1.1, 2.2, 0.16, "slate"), unit(x, 2.5, 13.2, 1.8, 0.15, 1.2, "ink")]),
    // lawn, hedges and trees along the walk, a path to the door
    unit(35, -0.9, -8.4, 28, 1, 1.2, "moss"), unit(26, -0.6, -4, 12, 0.7, 5, "turf"), unit(44.4, -0.6, -4, 12, 0.7, 5, "turf"), unit(35.2, -0.6, -4.4, 2.4, 0.75, 8.4, "stone"), ...[4, 25, 45, 66].map((x) => unit(x, -1.2, -1.4, 5, 2, 1.4, "moss")), ...tree(-3.6, -7, -0.8, 13), ...tree(27, -3, 0, 5.4), ...tree(43.6, -3, -0.2, 6), ...tree(8, -10, 0.2, 5), ...tree(63, -8, -1.2, 5),
    box(35.2, 0, 70.4, 3.4, 0.12, "stone"), box(35.2, 3.4, 70.4, 0.3, 0.24, "trimCream"), box(35.2, 17.1, 70.4, 0.35, 0.22, "trimCream"), cornice(20.0, "trimCream", 0.6, 0.45), { k: "arch", x: 35.2, y: 2.6, w: 2.6, band: 0.4, out: 0.3, tone: "trimCream", flat: 2.6 }, { k: "poly", pts: [[31.6, 20.6], [38.8, 20.6], [38.8, 21.4], [35.2, 22.8], [31.6, 21.4]], out: 0.3, thick: 0.6, tone: "trimCream" },
    // the two wings
    ...[14.5, 55.5].flatMap((x): Op[] => [unit(x, 0, -3.6, 9.8, 20.5, 7.2, "red"), unit(x, 0, -3.7, 10.0, 3.4, 7.3, "stone"), unit(x, 3.4, -3.7, 10.2, 0.3, 7.4, "trimCream"), unit(x, 17.1, -3.7, 10.1, 0.35, 7.4, "trimCream"), unit(x, 20.2, -3.7, 10.4, 0.6, 7.6, "trimCream"), roofBack(x - 2.6, x + 2.6, 20.8, 1.4, -7.4, -6.8, "trimCream")]),
    ...apOut.flatMap((x) => apY.flatMap((y): Op[] => [bar(x, y - 0.12, 1.6, 1.9, 7.42, "trimWhite", 0.1), bar(x, y, 1.3, 1.6, 7.46, "glass", 0.1), bar(x, y + 0.77, 1.3, 0.08, 7.5, "trimWhite", 0.1)]))],
  signs: [{ x: 35.2, y: 3.75, w: 5.6, h: 0.5, lines: ["HAYES STREET APARTMENTS"], bg: "#d9cfb8", ink: "#4a2018", out: 0.28, neon: 0.3 }],
  flank: { at: "left", windows: sash([3.2, 6.4, 9.6], apY, 1.2, 1.6), ops: [box(6.3, 0, 12.6, 3.4, 0.1, "stone")] },
  extra: { windows: apK.windows },
  note: "Its real name was not found. The back is in the photos, on the street side only the wings and the pale crown can be made out",
};
const HAYES: Strip = { id: "Hayes", name: "Hayes Street", frame: { grid: 58.5, x: -120, z: 244, curb: () => 4.4, paved: false }, lots: [town, apartments], replaces: [],
  ground: [{ id: "town-walk", kind: "plaza", ring: [[52, -4.6], [83.2, -4.6], [83.2, -8.8], [52, -8.8]] }, { id: "apartment-walk", kind: "plaza", ring: [[120.4, -5], [123.4, -5], [123.4, -18.6], [120.4, -18.6]] }, { id: "apartment-walk-a", kind: "plaza", ring: [[129, -10.6], [136.8, -10.6], [135, -14], [131.6, -18.6], [129.4, -18.6], [130.4, -14]] }, { id: "apartment-walk-b", kind: "plaza", ring: [[108.4, -10.6], [115, -10.6], [113.6, -14.4], [111, -18.6], [108.6, -18.6], [110, -14.4]] }, { id: "apartment-forecourt", kind: "plaza", ring: [[118.4, -11.2], [125.4, -11.2], [126.6, -14.4], [124.6, -17.8], [119.2, -17.8], [117.2, -14.4]] }, { id: "apartment-lot", kind: "road", ring: [[84, -32.4], [175, -31.4], [175, -58.4], [84, -61.6]] }, { id: "apartment-north-drive", kind: "road", ring: [[164.6, -8], [175, -8], [175, -31.4], [164.6, -31.4]] }],
  cars: [{ from: [90, -36], to: [152, -36], every: 2.9, turn: 75, skip: [2, 3, 7, 8, 12, 15, 16, 20] }, { from: [92, -58], to: [160, -55.4], every: 2.9, turn: 92, skip: [1, 4, 5, 9, 13, 14, 18, 22] }, { from: [139, -49.4], to: [160, -48.6], every: 2.9, turn: 92, skip: [1, 5] }, { from: [139, -44.2], to: [160, -43.4], every: 2.9, turn: 92, skip: [2, 3, 6] }, { from: [171.6, -56], to: [171.6, -30], every: 2.9, turn: 0, skip: [0, 3, 4, 7] }] };

export const ELLISTON: readonly Strip[] = [ELLISTON_PLACE, BLOCKS, CONDO, SHOPS, AVENUE, LOUISE, HAYES];
