import { awning, box, row, sills, type Lot, type Op, type Win } from "../broadway/kit";
import { balconies, dark, decks, floors, letters, pitched, stand, steps, unit, vault } from "./kitParts";
import type { Strip } from "./index";

// 25th Avenue North beside Centennial Park: the tennis halls of the Sportsplex (the main building is shared/fitCentennialSportsplex.ts), the apartments and the eye
// surgery center across Brandau Place, and TriStar Centennial with its garage on Patterson Street. Outlines are the map's, looks and heights Google
// Earth's October 2025 scan (the lidar grid stops south of here). Names from the scan's own labels and the lettering on the walls.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });

// ------------------------------------------------------------------- the Sportsplex tennis halls, seen from the park: x runs north to south
const tennis: Lot = {
  id: "way/347331064", name: "Sportsplex indoor tennis", side: "S", u: [121.9, 161.6], front: 31.1, depth: 76.2, height: 6.3, wall: "sky",
  windows: [], doors: [{ x: 30.4, w: 1.9, h: 2.4, name: "Sportsplex indoor tennis" }],
  ops: [...pitched(0, 39.7, 6.3, 3.3, 0, 76.2, "trimWhite", "sky"), ...steps(1.6, 3.04, 13).map((x) => box(x, 0.4, 0.07, 6, 0.07, "slate")), box(19.85, 0, 39.7, 0.5, 0.1, "concrete"), awning(30.4, 2.6, 3, "slate", 1.2, 0.5), ...[8, 31.7].map((x) => box(x, 5.4, 0.6, 0.3, 0.7, "trimCream"))],
  signs: [letters(19.8, 6.7, 11, 1.3, "INDOOR TENNIS", "#f4f1e8", 0.6, 0.8)],
  flank: { at: "right", windows: floors(steps(5.9, 5.85, 12), [4.4], 2.2, 0.7, { cols: 3 }), ops: [box(38, 0, 76.2, 0.5, 0.08, "concrete"), ...steps(3, 5.85, 13).map((x) => box(x, 0.4, 0.07, 5.6, 0.07, "slate")), box(60, 0, 2.4, 2.5, 0.1, "trimWhite")] },
};
const club: Lot = {
  id: "way/347331063", name: "Sportsplex tennis center", side: "S", u: [99.3, 138.7], front: 112.6, depth: 26.8, height: 7.4, wall: "sky", windows: [], doors: [],
  ops: [...steps(2, 2.95, 13).map((x) => box(x, 0.4, 0.07, 6.8, 0.07, "slate")),
    // the stands round the pickleball courts to the north, open steel benches
    ...stand(-35.9, 3.0, 17, 4.3, 5, "back"), ...stand(-16.6, 3.1, 17, 4.4, 5, "back"), ...stand(-52.9, 12.8, 5.2, 14, 5, "right"), ...stand(-53, 28.4, 5.4, 14, 5, "right"), ...stand(-26.4, 37.2, 37, 6.6, 7, "front")],
  signs: [],
  flank: { at: "right", doors: [{ x: 21, w: 2.2, h: 2.4, name: "Sportsplex tennis center" }],
    windows: [{ x: 3.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 9.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 15.6, y: 0.8, w: 4.4, h: 1.7, cols: 4, ...dark }, { x: 6.9, y: 4.3, w: 11.6, h: 0.95, cols: 10, ...dark }, { x: 19.6, y: 4.3, w: 11.6, h: 0.95, cols: 10, ...dark }],
    ops: [...pitched(0, 26.8, 7.4, 2.7, 0, 39.4, "trimWhite", "sky"), box(13.4, 2.75, 26.8, 0.3, 0.2, "trimWhite"), box(13.4, 3.9, 26.8, 0.25, 0.14, "trimWhite"), box(13.4, 5.4, 26.8, 0.25, 0.14, "trimWhite"), box(21, 2.75, 5.6, 0.35, 3.4, "trimWhite"), ...[18.5, 23.5].map((x): Op => ({ k: "tank", x, y: 0, back: -3.1, r: 0.12, h: 2.75, tone: "trimWhite" }))],
    signs: [letters(13.4, 6.0, 12, 1.0, "TENNIS CENTER", "#f4f1e8", 0.14, 0.8)] },
  note: "The stands north of it are drawn as open benches; the map has them as five buildings",
};
export const SPORTSPLEX: Strip = { id: "SportsplexTennis", name: "Sportsplex tennis halls", frame: { grid: 347, x: -678.97, z: 171, curb: () => 0, paved: false }, lots: [tennis, club], replaces: ["way/347331058", "way/347331059", "way/347331060", "way/347331061", "way/347331062"] };
void row; void sills; void balconies; void decks; void floors; void join;
