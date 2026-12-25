import type { Fence, FittedSign, Massing, Ramp, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { SHOP_SITE, apartmentSite } from "./twentyFifthApartmentsSite";
import { box, clockwise, planVolume, type Plan } from "./wallBands";

// Infinity apartments on 25th Avenue at Reidhurst (way/662264299) and the shop strip beside them (way/837512899), grid 58.6: u runs toward
// Reidhurst, w toward West End. Walls from the map outline checked on nine Earth views, heights from the lidar, window columns unprojected from
// the wall views. The pool court lies on the eighth floor over the garage. Court furniture, streets and yard are twentyFifthApartmentsSite.ts.

type Span = [number, number];
type Side = "+u" | "-u" | "+w" | "-w";
/** A wall plane. x runs along it (w for a wall that faces u, u for one that faces w), out is the distance in front of it. */
interface Wall { side: Side; at: number }
const facesU = (f: Wall): boolean => f.side[1] === "u", sign = (f: Wall): 1 | -1 => f.side[0] === "+" ? 1 : -1;
const place = (f: Wall, x: number, out = 0): [number, number] => facesU(f) ? [f.at + sign(f) * out, x] : [x, f.at + sign(f) * out];
const sorted = (a: number, b: number): Span => a < b ? [a, b] : [b, a];
const block = (f: Wall, [a, b]: Span, y0: number, h: number, [near, far]: Span, tone: SlabTone, more: Partial<Slab> = {}): Slab => {
  const [u0, w0] = place(f, a, near), [u1, w1] = place(f, b, far);
  return { u: sorted(u0, u1), w: sorted(w0, w1), y0, h, tone, ...more };
};
const patch = (f: Wall, x: Span, y0: number, h: number, out: number, tone: SlabTone): Slab => block(f, x, y0, h, [out - 0.01, out], tone, { only: f.side });

const FLOOR = Array.from({ length: 8 }, (_, k) => 1.2 + 3.1 * k), DECK = FLOOR[7]!, ROOF = 26.4;
const LOW = FLOOR[2]!, HIGH = FLOOR[6]! - 0.1; // tops of the brick: two floors everywhere, six in the tall panels
const HEAD = 2.25, PORTAL = 6.3; // window heads over the floor, height of the entrance opening
const slabs: Slab[] = [], wallBands: WallBand[] = [], fences: Fence[] = [], tubes: Tube[] = [], ramps: Ramp[] = [], signs: FittedSign[] = [];
const white = { solidWall: "infinityStucco", roofColor: "homewoodRoof", floors: 1 } as const, taupe = { solidWall: "infinityTaupe", roofColor: "homewoodRoof", floors: 1 } as const;
const raw = { solidWall: "towerConcrete", roofColor: "homewoodRoof", floors: 1 } as const, brick = { facade: "brick_infinity", blankFacade: "brick_infinity", roofColor: "homewoodRoof" } as const;

// Openings ----------------------------------------------------------------------------------------------------------------------------------
const glazing = (f: Wall, x: number, width: number, y: number[], h: number, more: Partial<WallBand> = {}): WallBand => {
  const flip = f.side === "-u" || f.side === "+w", a = x - width / 2, b = x + width / 2; // outside on the left of the path
  return { path: flip ? [place(f, b), place(f, a)] : [place(f, a), place(f, b)], y, h, glass: ["mint", "mint", "teal", "mint", "mint"], frame: "iron", pitch: 0.87, calm: 0.9, bar: 0.08, ...more };
};
type Kind = "two" | "three" | "small" | "door";
const SIZE: Record<Kind, [width: number, height: number]> = { two: [1.75, 1.75], three: [2.6, 1.75], small: [0.9, 0.9], door: [1.85, 2.32] };
const column = (f: Wall, x: number, kind: Kind, floors: number[]): void => {
  if (!floors.length) return;
  const [width, h] = SIZE[kind];
  wallBands.push(glazing(f, x, width, floors.map((k) => FLOOR[k]! + HEAD - h + (kind === "door" ? 0.05 : 0)), h, kind === "door" ? { glass: ["smoke", "teal", "smoke"], pitch: 0.92 } : kind === "small" ? {} : { rails: [h / 2] }));
};
const ALL = [0, 1, 2, 3, 4, 5, 6, 7], upTo = (k: number): number[] => ALL.filter((i) => i <= k), from = (k: number): number[] => ALL.filter((i) => i >= k);
/** Double windows that turn into triples at the top and on the two low floors. */
const mixed = (f: Wall, x: number, floors = ALL, lowWide = true): void => {
  const wide = floors.filter((k) => k === 7 || lowWide && k < 2);
  column(f, x, "three", wide); column(f, x, "two", floors.filter((k) => !wide.includes(k)));
};
const railing = (f: Wall, x: Span, out: number, floor: number, bow = 0): void => {
  const [a, b] = x, points: Plan = bow ? [place(f, a), place(f, a, out - bow), place(f, a + 0.7, out), place(f, b - 0.7, out), place(f, b, out - bow), place(f, b)]
    : [place(f, a), place(f, a, out), place(f, b, out), place(f, b)];
  fences.push({ points, height: 1.05, pitch: 0.22, y: floor, tone: "catDark" });
};
/** Pale plate under a slab, whose own underside renders almost black. */
const plate = ({ u, w, y0 = 0 }: Slab): Ramp => ({ u, w, y: [y0, y0], canopyThickness: 0.02, paleSoffit: true, tone: "infinityStucco" }), soffit = (s: Slab): void => { ramps.push(plate(s)); };
const juliet = (f: Wall, x: number, floors: number[]): void => {
  column(f, x, "door", floors);
  for (const k of floors) if (k) railing(f, [x - 1.05, x + 1.05], 0.16, FLOOR[k]! - 0.05);
};
/** Doors set back in a bay with a bowed slab in front. */
const RECESS = 0.6;
const balcony = (f: Wall, [a, b]: Span, floors: number[], out = 0.55, edge: SlabTone = "infinityStucco"): void => {
  const back = { ...f, at: f.at - sign(f) * RECESS }, mid = (a + b) / 2, wide = b - a > 4;
  for (const x of wide ? [mid - 1.7, mid + 1.7] : [mid]) column(back, x, "door", floors);
  for (const k of floors) if (k) {
    const y = FLOOR[k]!, thick = 0.24;
    slabs.push(block(f, [a, b], y - thick, thick, [-RECESS, out - 0.3], edge), block(f, [a + 0.3, b - 0.3], y - thick, thick, [out - 0.32, out - 0.14], edge), block(f, [a + 0.65, b - 0.65], y - thick, thick, [out - 0.16, out + 0.03], edge), block(f, [a + 0.3, b - 0.3], y, 0.02, [-RECESS, out - 0.2], "infinityStrip")); // a dark floor, or the rail glitters against white
    for (const [side, reach, down] of [[0.01, 0.3, thick + 0.01], [0.31, 0.14, thick + 0.02], [0.66, -0.03, thick + 0.03]] as const) soffit(block(f, [a + side, b - side], y - down, 0, [-RECESS, out - reach], edge));
    railing(f, [a + 0.05, b - 0.05], out - 0.03, y, 0.3);
    if (wide) slabs.push(block(f, [mid - 0.08, mid + 0.08], y, 2.6, [-RECESS, out - 0.35], "infinityStucco"));
  }
};

// Walls -------------------------------------------------------------------------------------------------------------------------------------
const volumes: Volume[] = [];
/** A panel that stands RECESS in front of the core: brick up to clay, stucco above it to top, a joint line at every floor. */
const panel = (f: Wall, [a, b]: Span, clay: number, top: number, foot = -1): void => {
  if (clay > foot) { const [u0, w0] = place(f, a, -RECESS), [u1, w1] = place(f, b); volumes.push(box(sorted(u0, u1), sorted(w0, w1), clay, { ...brick, ...(foot > 0 && { y0: foot }) })); }
  const low = Math.max(clay, foot);
  slabs.push(block(f, [a, b], low, top - low, [-RECESS, -0.02], "infinityStucco"));
  if (clay > foot) slabs.push(patch(f, [a, b], clay - 0.16, 0.16, 0.03, "infinityJoint")); // soldier course
  slabs.push(...FLOOR.filter((y) => y > low + 0.5 && y < top - 1).map((y) => patch(f, [a, b], y - 0.22, 0.1, 0.012, "infinityJoint")));
};
const corner = (f: Wall, x: Span): void => { slabs.push(...FLOOR.slice(3).flatMap((y) => [patch(f, x, y - 0.5, 0.36, 0.07, "infinityStucco"), patch(f, x, y - 0.54, 0.05, 0.05, "infinityJoint")])); };
/** Stepped white cornice. Every step is a face that runs up behind the next one, so no black undersides show from the street. */
const cornice = (f: Wall, [a, b]: Span, top = 26.65): void => {
  for (const [out, drop] of [[0.06, 1.05], [0.12, 0.92], [0.24, 0.62], [0.36, 0.42], [0.46, 0.22]] as const) slabs.push(patch(f, [a - out, b + out], top - drop, drop, out, out === 0.12 || out === 0.36 ? "infinityJoint" : "infinityStucco"));
  slabs.push(block(f, [a - 0.44, b + 0.44], top - 0.05, 0.05, [-0.3, 0.44], "infinityStucco"));
};

const AVENUE: Wall = { side: "-u", at: -472.7 }, REID: Wall = { side: "+u", at: -391.1 }, LANE: Wall = { side: "-w", at: -394.3 }, SOUTH: Wall = { side: "+w", at: -337 };
const YARD_W: Wall = { side: "+w", at: -374.9 }, YARD_N: Wall = { side: "-u", at: -410 }, YARD_S: Wall = { side: "+u", at: -428.2 };
const COURT_N: Wall = { side: "-u", at: -430 }, COURT_S: Wall = { side: "-w", at: -356.6 };

volumes.push(
  // North bar behind its panels, open at the entrance; Reidhurst wing.
  box([-421.8, -391.7], [-393.7, -374.9], ROOF, white), box([-440.6, -421.8], [-393.7, -386], ROOF, { ...white, y0: PORTAL }), box([-440.6, -421.8], [-386, -380.6], ROOF, white),
  box([-428.2, -421.8], [-380.6, -374.9], ROOF, white), box([-461.4, -440.6], [-393.7, -380.6], ROOF, white),
  box([-404.6, -391.7], [-374.9, -359.4], ROOF, white), box([-410, -404.6], [-374.9, -360.6], ROOF, white), box([-409.9, -404.2], [-363.7, -360.55], 29.8, white),
  // 25th Avenue wing with the corner tower, inner strip round the court, deck, south wing.
  box([-472.1, -461.4], [-393.7, -382.9], 27.4, white), box([-472.1, -461.4], [-382.9, -369.5], 26.8, white), box([-402, -391.7], [-393.7, -383.4], 27.4, white),
  planVolume(clockwise([[-461.4, -380.6], [-461.4, -372.3], [-445.1, -372.3], [-445.1, -373.1], [-438.1, -373.1], [-438.1, -372.4], [-437.2, -372.4], [-437.2, -373.85], [-430, -373.85], [-430, -380.6]]), 27, white),
  box([-472.1, -461.4], [-369.5, -357.9], DECK, { ...white, roofColor: "loewsDeck" }), box([-461.4, -430], [-373.9, -356.6], DECK, { ...white, roofColor: "loewsDeck" }),
  box([-430, -428.2], [-380.6, -343], 22.4, raw), box([-430, -428.2], [-380.6, -337], 27.2, { ...white, y0: 22.4 }),
  box([-472.1, -460.6], [-357.9, -337], ROOF, taupe), box([-460.6, -430], [-356.6, -343], ROOF, white), box([-460.6, -430], [-343, -337], ROOF, { ...taupe, y0: 22.4 }),
);

// 25th Avenue: corner, tall brick panel, middle under the deck, tall brick panel, end pier.
const TOWER_TOP = 27.4;
panel(AVENUE, [-394.3, -383], 0, TOWER_TOP); corner(AVENUE, [-394.3, -390.4]); corner(AVENUE, [-390.2, -383]);
column(AVENUE, -392, "three", ALL); juliet(AVENUE, -388.5, ALL); column(AVENUE, -385, "three", ALL);
balcony(AVENUE, [-383, -380.1], ALL);
panel(AVENUE, [-380.1, -373.2], HIGH, 26.8); mixed(AVENUE, -378.25); mixed(AVENUE, -375);
balcony(AVENUE, [-373.2, -370], ALL);
panel(AVENUE, [-370, -357.9], LOW, DECK); panel(AVENUE, [-357.9, -351.2], LOW, ROOF);
for (const x of [-368.4, -362.2]) mixed(AVENUE, x, upTo(6), false);
for (const x of [-365.3, -359.2]) juliet(AVENUE, x, upTo(6));
mixed(AVENUE, -356.1, ALL, false); juliet(AVENUE, -353.1, ALL);
balcony(AVENUE, [-351.2, -348.4], ALL);
panel(AVENUE, [-348.4, -341.5], HIGH, ROOF); mixed(AVENUE, -346.5); mixed(AVENUE, -343.2);
balcony(AVENUE, [-341.5, -338.2], ALL); panel(AVENUE, [-338.2, -337], 0, ROOF);
for (const x of [[-383, -380.1], [-373.2, -370], [-351.2, -348.4], [-341.5, -338.2]] as Span[]) slabs.push(block(AVENUE, x, 25.55, 0.9, [-RECESS, -0.02], "infinityStucco")); // head over each bay
cornice(AVENUE, [-382.9, -369.9], 26.95); cornice(AVENUE, [-357.5, -337]);

// Reidhurst.
panel(REID, [-394.3, -379.8], LOW, ROOF); corner(REID, [-394.3, -390.1]); panel(REID, [-373.2, -359.4], LOW, ROOF); corner(REID, [-363.1, -359.4]); corner(REID, [-389.6, -386.4]);
slabs.push(block(REID, [-394.3, -383.4], ROOF, 1, [-RECESS, -0.02], "infinityStucco"), block(REID, [-376.65, -376.35], -1, 27.4, [-RECESS, 0.05], "infinityStucco"));
for (const x of [-361.3, -391.7]) column(REID, x, "three", ALL);
for (const x of [-364.9, -388]) juliet(REID, x, ALL);
for (const x of [-368.3, -371.5, -381.45, -384.7]) mixed(REID, x);
for (const x of [[-379.8, -376.65], [-376.35, -373.2]] as Span[]) { balcony(REID, x, ALL); slabs.push(block(REID, x, 25.55, 0.9, [-RECESS, -0.02], "infinityStucco")); }
cornice(REID, [-383.2, -359.4]);

// Side street.
panel(LANE, [-400.9, -391.1], LOW, TOWER_TOP); corner(LANE, [-400.9, -391.1]); panel(LANE, [-472.7, -464.7], 0, TOWER_TOP); corner(LANE, [-472.7, -464.7]);
column(LANE, -395.2, "three", ALL); column(LANE, -398.1, "small", ALL); column(LANE, -470.1, "three", from(1)); column(LANE, -467.3, "small", from(1)); column(LANE, -470, "door", [0]);
panel(LANE, [-410.9, -404.1], HIGH, ROOF); panel(LANE, [-421, -417.5], LOW, ROOF); panel(LANE, [-421.8, -421], HIGH, ROOF);
panel(LANE, [-424.1, -421.8], HIGH, ROOF, PORTAL); panel(LANE, [-431, -427.5], HIGH, ROOF, PORTAL); panel(LANE, [-434.5, -431], LOW, ROOF, PORTAL);
panel(LANE, [-447.8, -441.2], HIGH, ROOF); panel(LANE, [-461.2, -454.6], HIGH, ROOF);
for (const x of [-405.9, -409.1, -419.3, -442.9, -446.1, -456.2, -459.5]) mixed(LANE, x);
for (const x of [-422.5, -429.2, -432.8]) mixed(LANE, x, from(2));
for (const [x, floors] of [[[-404.1, -400.9], ALL], [[-417.5, -410.9], ALL], [[-427.5, -424.1], from(2)], [[-441.2, -434.5], from(2)], [[-454.6, -447.8], ALL], [[-464.7, -461.2], ALL]] as [Span, number[]][]) {
  balcony(LANE, x, floors, 1.05, "zerfossUnit");
  slabs.push(block(LANE, x, 25.55, 0.9, [-RECESS, -0.02], "infinityStucco"));
}
slabs.push(block(LANE, [-441.2, -440.6], -1, PORTAL + 1, [-RECESS, -0.02], "infinityStucco"), block(LANE, [-441.2, -421.8], PORTAL, 0.35, [-RECESS, 0.03], "infinityStucco"));
cornice(LANE, [-461.4, -402]);
// Raised roof pieces reach out over the two double balconies.
for (const x of [[-418.6, -409.6], [-454.6, -445.6]] as Span[]) {
  slabs.push(block(LANE, x, ROOF - 0.2, 1.05, [-6.3, 1], "infinityStucco"));
  soffit(block(LANE, x, ROOF - 0.21, 0, [0, 1], "infinityStucco"));
}

// Entrance opening: drive into the garage, a pier, then the glazed lobby in a pale frame.
const PORCH: Wall = { side: "-w", at: -386 };
slabs.push(block(LANE, [-432.3, -430.7], -1, PORTAL + 1, [-1.8, -0.02], "infinityStucco"), block(LANE, [-440.6, -432.3], 4.7, PORTAL - 4.7, [-1.4, 0.02], "infinityStucco"), block(LANE, [-440.7, -440.2], -1, 5.7, [-1.4, 0.06], "bakerWhite"), block(LANE, [-432.6, -432.2], -1, 5.7, [-1.4, 0.06], "bakerWhite"), block(LANE, [-440.6, -432.3], 4.5, 0.4, [-1.4, 0.06], "bakerWhite"),
  patch(PORCH, [-430.7, -421.8], 0, PORTAL, 0.03, "olinShade"), block(PORCH, [-440.6, -421.8], PORTAL - 0.25, 0.24, [0, 7.6], "homewoodTrim"));
wallBands.push(glazing(PORCH, -426.2, 6.4, [0.35], 3.6, { open: true, pitch: 6.4 }), glazing({ ...PORCH, at: -388.5 }, -436.4, 7.4, [0.45], 3.7, { glass: "smoke", pitch: 1.2, rails: [2.4] }));
slabs.push(block({ ...PORCH, at: -388.5 }, [-440.6, -432.3], -1, PORTAL + 0.9, [-0.3, -0.03], "infinityTaupe"));

// Corner towers: lights over the top floor, then the wide flat caps with a raised rim.
for (const [f, x, width] of [[AVENUE, -392, 2.6], [AVENUE, -388.5, 1.7], [AVENUE, -385, 2.6], [REID, -384.7, 2.6], [REID, -388, 1.7], [REID, -391.7, 2.6], [LANE, -395.2, 2.6], [LANE, -470.1, 2.6]] as [Wall, number, number][]) wallBands.push(glazing(f, x, width, [25.95], 1.05));
const cap = (u: Span, w: Span, rim: number, wide: number): void => {
  const y = 27.4, under = [1.4, 1, 0.65, 0.32, 0], step = 0.3;
  for (const [i, d] of under.entries()) { // flares out in steps to a thin rim
    const at: Slab = { u: [u[0] + d, u[1] - d * 0.8], w: [w[0] + d, w[1] - d * 0.7], y0: y - 0.5 + i * step, h: i === 4 ? 0.02 : step + 0.02, tone: "infinityStucco" };
    slabs.push(at); if (i) soffit({ ...at, y0: at.y0! - 0.01 });
  }
  slabs.push({ u: [u[0], u[0] + wide], w, y0: y + 0.7, h: rim - y - 0.7, tone: "infinityStucco" }, { u: [u[1] - wide, u[1]], w, y0: y + 0.7, h: rim - y - 0.7, tone: "infinityStucco" });
  for (const x of [[w[0], w[0] + wide], [w[1] - wide, w[1]]] as Span[]) slabs.push({ u: [u[0] + wide, u[1] - wide], w: x, y0: y + 0.7, h: rim - y - 0.7, tone: "infinityStucco" });
};
cap([-474.4, -461], [-396.2, -381.2], 29.2, 1.4); cap([-402.6, -390], [-395.9, -382.6], 28.7, 0.75);

// South wall: blind panels, the sign, doors, then the open garage under the top floor.
for (const [k, y] of FLOOR.entries()) for (const x of [[-472.2, -469.6], [-467.6, -465]] as Span[]) {
  if (k === 0) continue;
  slabs.push(patch(SOUTH, x, y + 0.45, 1.95, 0.05, "infinityStucco"), ...[0, 1, 2, 3].map((i) => patch(SOUTH, [x[0] + i * 0.85, x[0] + i * 0.85 + 0.05], y + 0.45, 1.95, 0.06, "infinityJoint")), patch(SOUTH, [x[0] - 0.03, x[1] + 0.03], y + 0.38, 0.07, 0.06, "infinityJoint"));
}
slabs.push(...FLOOR.slice(1).map((y) => patch(SOUTH, [-472.7, -460.6], y - 0.22, 0.1, 0.012, "infinityJoint")), patch(SOUTH, [-463.6, -463.4], 0.5, 25, 0.03, "bakerWhite"));
signs.push({ u: -468.6, w: -336.85, axis: "w", y0: 13.2, width: 2.1, height: 10.1, text: "INFINITY", layout: "stacked", bg: "transparent", fg: "#38393c", fontScale: 1.35 });
for (let i = 0; i < 12; i++) { // teal ring with a bar across it
  const at = (k: number): [number, number, number] => [-468.6 + Math.cos(k * Math.PI / 6) * 0.8, -336.86, 24.1 + Math.sin(k * Math.PI / 6) * 0.8];
  tubes.push({ from: at(i), to: at(i + 1), radius: 0.14, tone: "verdigris" });
}
tubes.push({ from: [-469.2, -336.84, 24.4], to: [-468, -336.84, 23.6], radius: 0.11, tone: "verdigris" }, { from: [-468.9, -336.84, 23.4], to: [-468.3, -336.84, 24.6], radius: 0.11, tone: "verdigris" });
for (const x of [-464.4, -461.8]) slabs.push(patch(SOUTH, [x - 0.5, x + 0.5], 1.2, 2.2, 0.03, "catDark"));
cornice(SOUTH, [-472.7, -428.2]);
for (const x of [-456.9, -446.7, -443.4, -433.2]) { slabs.push(patch(SOUTH, [x - 1.5, x + 1.5], DECK + 0.3, 2.15, 0.03, "infinityStucco")); column(SOUTH, x, "three", [7]); }
for (const x of [-453.7, -450.4, -440.3, -436.9]) { slabs.push(patch(SOUTH, [x - 1.5, x + 1.5], DECK, 2.5, 0.03, "infinityStucco")); juliet(SOUTH, x, [7]); }
const BAYS: Span[] = [[-459.4, -454.3], [-453.7, -449], [-448.3, -443], [-442.4, -437.2], [-436.6, -429.2]]; // open bays, piers between them
const DECKS = [20.95, 17.4, 14.35, 11.3, 8.25, 5.2, 2.15]; // sills of the garage openings, the top one low
slabs.push({ u: [-460.6, -428.2], w: [-343.1, -342.95], y0: -1, h: 23.4, tone: "loewsLouver" }, { u: [-460.7, -460.4], w: [-343, -337.1], y0: -1, h: 23.4, tone: "infinityWalk" });
for (const sill of DECKS) slabs.push({ u: [-460.6, -428.2], w: [-337.45, -337], y0: sill - 1.35, h: 1.35, tone: "infinityWalk" }, { u: [-428.65, -428.2], w: [-343, -337.45], y0: sill - 1.35, h: 1.35, tone: "infinityWalk" }, { u: [-460.5, -428.6], w: [-343, -337.4], y0: sill - 1.1, h: 0.25, tone: "catPodiumRoof" });
slabs.push({ u: [-460.6, -428.2], w: [-337.45, -337], y0: 22.2, h: 0.3, tone: "infinityWalk" });
for (const x of [[-460.6, BAYS[0]![0]], ...BAYS.slice(1).map((b, i) => [BAYS[i]![1], b[0]]), [BAYS[4]![1], -428.2]] as Span[]) slabs.push({ u: x, w: [-337.55, -336.97], y0: -1, h: 23.4, tone: "infinityWalk" });
slabs.push({ u: [-428.7, -428.17], w: [-343.4, -342.7], y0: -1, h: 23.4, tone: "infinityWalk" });

// Yard side of the south wing: level bay, sloping bay along the ramp, short bay by the corner; small windows above.
const OPEN: Partial<WallBand> = { open: true, plain: true, pitch: 3 }, hole = (a: number, b: number, y: number[], h: number, grade = 0): void => { wallBands.push(glazing(YARD_S, (a + b) / 2, b - a, y, h, { ...OPEN, grade })); };
hole(-349.9, -343.4, DECKS.map((y) => y), 1.2); hole(-349.9, -343.4, [20.5], 1.7);
hole(-364.5, -351.1, [16.1, 13, 9.95, 6.9, 3.85, 0.8], 1.1, 0.116); hole(-364.5, -351.1, [19, 19.85], 1.05, 0.12); hole(-364.5, -357, [20.4], 0.9);
hole(-370.5, -365.5, [19.3], 2.9); hole(-370.5, -365.5, [15.85, 12.8, 9.75, 6.7, 3.6], 1.05, 0.115);
for (const [x, width] of [[-346, 0.9], [-349.1, 1.8], [-352.8, 1.9], [-355.9, 0.9]] as const) wallBands.push(glazing(YARD_S, x, width, [24.9], 0.8));
wallBands.push(glazing(YARD_S, -362.7, 4.4, [23.4], 2.6, { glass: ["bronze", "smoke"], pitch: 1.1 }), glazing(COURT_N, -364, 4.8, [23], 2.2, { glass: ["bronze", "smoke"], pitch: 1.2 }));
// Yard walls of the north bar and the Reidhurst wing.
for (const x of [-427, -423.9, -420.6, -417.5, -414.3]) column(YARD_W, x, "two", from(1));
column(YARD_W, -411.3, "small", from(1)); for (const x of [-373.6, -370.1, -366.8]) column(YARD_N, x, "two", from(1));
column(YARD_W, -424, "door", [0]); column(YARD_N, -368.5, "door", [0]);
slabs.push(...FLOOR.slice(1).flatMap((y) => [patch(YARD_W, [-428.2, -410], y - 0.22, 0.1, 0.012, "infinityJoint"), patch(YARD_N, [-374.9, -363.7], y - 0.22, 0.1, 0.012, "infinityJoint")]));
const END: Wall = { side: "+w", at: -359.4 };
slabs.push(...FLOOR.slice(3).map((y) => patch(END, [-400.5, -391.4], y - 0.35, 0.3, 0.04, "bakerWhite")), ...FLOOR.slice(1).map((y) => patch(END, [-404.6, -391.1], y - 0.42, 0.1, 0.012, "infinityJoint")));

// Court walls.
for (const x of [-456.4, -452.7, -449.2]) wallBands.push(glazing({ side: "+w", at: -372.3 }, x, 2.7, [22.98], 2.6, { glass: ["night", "smoke"], pitch: 1.35 }));
for (const [x, width] of [[-444.5, 1.2], [-442.7, 1.8], [-440.6, 1.7]] as const) wallBands.push(glazing({ side: "+w", at: -373.1 }, x, width, [22.98], 1.8, { glass: "bronze", pitch: 0.9 }));
wallBands.push(glazing({ side: "+w", at: -373.85 }, -436.4, 0.8, [23], 1.95, { glass: "mint" }), glazing({ side: "+w", at: -373.85 }, -434, 0.9, [24], 0.7), glazing({ side: "+w", at: -369.5 }, -463.8, 1.1, [22.98], 2.5, { glass: "night", pitch: 1.1 }));
for (const x of [-436, -439, -442.5, -445.8, -448.6, -451.6, -454.9, -457.5]) wallBands.push(glazing(COURT_S, x, 1.75, [23.5], 1.65, { rails: [0.82] }));

// Roofs -------------------------------------------------------------------------------------------------------------------------------------
const lip = (u: Span, w: Span, y0: number, top: number, tone: SlabTone = "infinityStucco"): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
lip([-428.2, -410.3], [-375.3, -374.95], ROOF, 27.1); lip([-410, -409.6], [-374.9, -363.7], ROOF, 27.1); lip([-404.6, -391.4], [-359.9, -359.42], ROOF, 28.1); lip([-404.6, -404.2], [-360.6, -359.45], ROOF, 28.1);
lip([-428.6, -428.2], [-380.6, -337], 27, 28); lip([-430, -429.6], [-380.6, -337], 27, 28); lip([-430, -428.2], [-381, -380.6], ROOF, 28); lip([-428.65, -428.16], [-366.8, -362.2], 28, 28.25);
lip([-461.6, -445.1], [-372.75, -372.32], 26.9, 28); lip([-445.1, -438.1], [-373.6, -373.12], 26.9, 29); lip([-438.1, -437.2], [-375, -372.42], 26.9, 28.6); lip([-437.2, -430], [-374.3, -373.87], 26.9, 28.1); lip([-461.75, -461.35], [-380.6, -372.3], 26.7, 27.9);
lip([-472.6, -461.7], [-369.95, -369.52], 26.7, 28); lip([-461.7, -461.3], [-372.3, -369.55], 26.7, 28);
lip([-461.4, -430], [-356.58, -356.1], ROOF, 27.6); lip([-461.8, -461.35], [-357.88, -356.1], ROOF, 27.6); lip([-472.6, -461.8], [-357.88, -357.45], ROOF, 27.1); lip([-472.5, -428.6], [-337.5, -337.2], ROOF, 26.6);
lip([-461.4, -402.6], [-394.2, -393.9], ROOF, 26.62); lip([-391.7, -391.3], [-382.6, -359.8], ROOF, 26.62);
// Lift box, open light shaft, smaller boxes, stair head.
const rimmed = (u: Span, w: Span, y0: number, top: number): void => { lip([u[0] + 0.3, u[1] - 0.3], [w[0] + 0.3, w[1] - 0.3], y0, top - 0.25); for (const x of w) lip(u, x === w[0] ? [x, x + 0.3] : [x - 0.3, x], y0, top); for (const x of u) lip(x === u[0] ? [x, x + 0.3] : [x - 0.3, x], w, y0, top); };
rimmed([-447.7, -440.2], [-384.2, -380.9], ROOF, 29.7); lip([-404.9, -401.9], [-382.2, -379.6], ROOF, 28.4); lip([-459, -456.6], [-384.1, -381], ROOF, 28.4);
for (const w of [[-384.2, -383.85], [-381.2, -380.85]] as Span[]) lip([-440.3, -430.4], w, ROOF, 28);
lip([-430.75, -430.4], [-384.2, -380.85], ROOF, 28); lip([-440.3, -430.7], [-383.9, -381.15], ROOF - 0.05, 27, "catDark"); // the shaft's dark mouth
for (const [u, w] of [[[-409.9, -404.2], [-363.7, -363.4]], [[-409.9, -404.2], [-360.85, -360.55]], [[-409.9, -409.6], [-363.7, -360.55]], [[-404.5, -404.2], [-363.7, -360.55]]] as [Span, Span][]) lip(u, w, 29.7, 30);
// Grey strips with their rows of condensers, low white kerbs beside them.
const strip = (u: Span, w: Span, y = ROOF): void => lip(u, w, y, y + 0.05, "infinityStrip");
strip([-440, -402.6], [-388.1, -382.3]); strip([-461.2, -440], [-388.1, -380.7]); strip([-402.6, -399.3], [-382.4, -360]); strip([-464.4, -461.8], [-380.9, -370], 26.8); strip([-464.4, -461.9], [-357.4, -337.7]); strip([-461.9, -428.7], [-348.9, -346.3]); strip([-461.9, -454.6], [-350.3, -344.6]);
lip([-461.2, -402.6], [-388.35, -388.1], ROOF, 26.62); lip([-440, -404.9], [-382.3, -382.05], ROOF, 26.6); lip([-399.3, -399.05], [-382.4, -360], ROOF, 26.6); lip([-402.85, -402.6], [-379.6, -363.7], ROOF, 26.6); lip([-454.6, -428.7], [-346.3, -346.1], ROOF, 26.6);
const unit = (u: number, w: number, y = ROOF): void => { lip([u - 0.37, u + 0.37], [w - 0.37, w + 0.37], y + 0.1, y + 0.98, "medSilver"); lip([u - 0.26, u + 0.26], [w - 0.26, w + 0.26], y + 0.98, y + 1, "catDark"); };
const row = (from: number, to: number, count: number): number[] => Array.from({ length: count }, (_, i) => from + (to - from) * i / (count - 1));
for (const u of row(-404, -429.7, 21)) for (const w of [-386.8, -384.9, -383]) unit(u, w);
for (const u of [...row(-433, -439, 6), ...row(-441.3, -447.3, 6)]) for (const w of [-386.8, -385.4]) unit(u, w);
for (const u of row(-448.4, -460.2, 10)) for (const w of [-386.8, -385.4, ...(u < -455.9 && u > -459.6 ? [] : [-383.6, -382])]) unit(u, w);
for (const w of row(-380.4, -361, 15)) for (const u of [-400, -401.9]) unit(u, w);
for (const w of row(-380.3, -371.4, 9)) for (const u of [-462.2, -463.8]) unit(u, w, 26.8);
for (const w of row(-356.4, -340.2, 13)) for (const u of [-462.3, -463.9]) unit(u, w);
for (const u of [-429.6, -431.2, -432.8, -436.8, -439, -443.3, -445.4, -449.6, -451.8]) unit(u, -347.9);
for (const w of [-349.4, -347.6, -345.6]) for (const u of [-457.7, -458.9, -460.1]) unit(u, w);
for (const w of [-379.1, -377.9, -376.7]) lip([-453.6, -452.7], [w - 0.45, w + 0.45], 27, 27.5, "zerfossUnit");
// Walk pads, roof drains and small vents.
for (const [u, w, y] of [[[-399, -398.2], [-381.5, -364], ROOF], [[-404.2, -403.4], [-378.8, -363.9], ROOF], [[-428, -405.5], [-381.7, -380.9], ROOF], [[-456, -429], [-345.8, -345.1], ROOF], [[-465.3, -464.6], [-380, -374], 26.8], [[-461, -460.2], [-355, -350.5], ROOF], [[-461, -460.2], [-343, -338.6], ROOF]] as [Span, Span, number][]) lip(u, w, y, y + 0.04, "zerfossUnit");
for (const [u, w, y] of [[-406, -393.3, ROOF], [-419.3, -393.3, ROOF], [-431, -393.2, ROOF], [-437.6, -393, ROOF], [-444.2, -389.1, ROOF], [-393.4, -376.5, ROOF], [-393.4, -370.3, ROOF], [-409.2, -371, ROOF], [-466.2, -377.8, 26.8], [-471.2, -350.5, ROOF], [-471.2, -343.8, ROOF], [-436.6, -354.9, ROOF], [-449, -354.9, ROOF], [-455, -354.9, ROOF], [-436, -337.9, ROOF], [-444.2, -337.9, ROOF], [-451, -337.9, ROOF], [-457.7, -337.9, ROOF]] as const) tubes.push({ from: [u, w, y - 0.1], to: [u, w, y + 0.22], radius: 0.2, endRadius: 0.13, tone: "zerfossUnit" });

const site = apartmentSite(DECK);
export const TWENTY_FIFTH_APARTMENTS: Massing = {
  grid: 58.6, baseH: 0, volumes, wallBands, ramps, signs, ...site,
  slabs: [...slabs, ...site.slabs], fences: [...fences, ...site.fences], tubes: [...tubes, ...site.tubes],
};

// Jet's Pizza strip. Heights are above its own base, 0.69 over the apartments'.
const FRONT: Wall = { side: "-u", at: -470.6 }, DRIVE: Wall = { side: "+w", at: -325.8 };
const shopSlabs: Slab[] = [], shopBands: WallBand[] = [], shopTubes: Tube[] = [];
const part = (u: Span, w: Span, y0: number, top: number, tone: SlabTone): void => { shopSlabs.push({ u, w, y0, h: top - y0, tone }); };
part([-470.6, -443.9], [-326.15, -325.8], 3.8, 4.8, "bakerWhite"); part([-470.65, -443.9], [-326.2, -325.72], 4.75, 5.05, "bakerWhite"); part([-470.6, -443.9], [-334.4, -334.15], 3.8, 4.1, "infinityStucco"); part([-444.2, -443.9], [-334.4, -325.8], 3.8, 4.1, "infinityStucco");
part([-470.6, -468.8], [-334.4, -325.8], 3.8, 5.1, "bakerWhite"); part([-470.72, -468.75], [-334.5, -325.7], 5.05, 5.4, "bakerWhite"); part([-470.72, -470], [-333.1, -327.3], 5.4, 5.8, "bakerWhite"); // stepped front parapet
shopSlabs.push(patch(FRONT, [-334.4, -325.8], -0.5, 5.6, 0.03, "infinitySage"), patch(DRIVE, [-470.6, -443.9], 3, 1.1, 0.03, "infinitySage"), patch(DRIVE, [-470.6, -469.9], -0.5, 5.3, 0.035, "infinitySage"));
for (let i = 0; i < 12; i++) { // white arch over the front window
  const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12, at = (t: number): [number, number, number] => [-470.72, -330.2 + Math.cos(t) * 2.3, 3.45 + Math.sin(t) * 1.35];
  shopTubes.push({ from: at(a), to: at(b), radius: 0.13, tone: "bakerWhite" });
}
shopBands.push(glazing(FRONT, -329.7, 3.2, [0.7], 1.7, { glass: "smoke", pitch: 1.6 }), glazing(FRONT, -332.9, 1, [0.05], 2.4, { glass: "smoke", pitch: 1 }), glazing(DRIVE, -467.6, 2.2, [0.75], 1.5, { glass: "night", pitch: 2.2 }), glazing(DRIVE, -463.7, 1.8, [0.1], 2.25, { glass: "night", pitch: 0.9 }));
for (const x of [-460, -458.7, -455.7, -454.5, -451.5, -450.3]) shopBands.push(glazing(DRIVE, x, 0.55, [0.95], 1.45, { glass: "night", pitch: 0.55 }));
for (const [u, w] of [[-446.9, -328.2], [-457.6, -328.2], [-462.9, -328.2], [-466, -328.2]] as const) { part([u - 1.05, u + 1.05], [w - 0.65, w + 0.65], 3.9, 4.95, "medSilver"); shopTubes.push({ from: [u - 0.45, w, 4.9], to: [u - 0.45, w, 5.02], radius: 0.36, tone: "zerfossUnit", mouth: "catDark" }); }
part([-453.9, -449.9], [-328.8, -327.9], 3.9, 4.5, "bakerMetal"); shopTubes.push({ from: [-453.6, -329.8, 3.8], to: [-453.6, -329.8, 4.5], radius: 0.38, tone: "bakerWhite", mouth: "zerfossUnit" });
part([-446.4, -445.4], [-333.8, -332.9], 3.9, 4.15, "zerfossUnit"); part([-446.3, -445.5], [-330.7, -329.9], 3.9, 4.15, "medSilver"); part([-465.9, -444.6], [-331.72, -331.62], 3.92, 4.02, "catDark");
for (const [u, reach] of [[-446.6, -328.8], [-457.3, -328.8], [-462.6, -328.8], [-465.8, -328.8]] as const) part([u - 0.04, u + 0.04], [-331.7, reach], 3.92, 4, "zerfossUnit");
export const TWENTY_FIFTH_SHOPS: Massing = {
  grid: 58.6,
  ramps: shopSlabs.slice(1, 6).filter((s) => s.y0! > 4.5).map((s) => plate({ ...s, y0: s.y0! - 0.01 })),
  volumes: [box([-470.6, -443.9], [-334.4, -325.8], 3.9, { solidWall: "homewoodStucco", roofColor: "homewoodRoof", floors: 1 })],
  wallBands: shopBands, tubes: shopTubes,
  signs: [
    { u: -470.78, w: -330.2, axis: "u", flip: true, y0: 3.05, width: 4.4, height: 0.85, text: "JET'S PIZZA", bg: "transparent", fg: "#c8202e" },
    { u: -465.8, w: -325.66, axis: "w", y0: 3.1, width: 4.4, height: 0.85, text: "JET'S PIZZA", bg: "transparent", fg: "#c8202e" },
  ],
  ...SHOP_SITE, slabs: [...shopSlabs, ...SHOP_SITE.slabs],
};
