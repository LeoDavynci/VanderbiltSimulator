import type { Fence, FittedBeam, FittedSign, Massing, PanelWall, Ramp, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { onWall, quad, type Wall } from "./garlandKit";
import { TOWER_SITE } from "./twentyFifthTowerSite";
import { box, type Plan } from "./wallBands";

// White office tower on its parking podium between 25th Avenue North and Reidhurst (way/662264300), grid 58.7: u runs toward Reidhurst, w toward
// West End. Plan from the 2026 aerial, heights from the lidar, openings read off Earth wall views unprojected with the render cameras. Streets,
// stairs and planting are in twentyFifthTowerSite.ts.

type Span = [number, number];
const volumes: Volume[] = [], slabs: Slab[] = [], ramps: Ramp[] = [], wallBands: WallBand[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [], signs: FittedSign[] = [], fences: Fence[] = [];
const white = { solidWall: "infinityStucco", roofColor: "homewoodRoof", floors: 1 } as const, podium = { ...white, roofColor: "loewsLouver" } as const; // the podium's floors lie in deep shade
const part = (u: Span, w: Span, y0: number, top: number, tone: SlabTone = "infinityStucco", more: Partial<Slab> = {}): void => { slabs.push({ u, w, y0, h: top - y0, tone, ...more }); };
const spot = (f: Wall, x: number, out = 0): Plan[number] => f.axis === "u" ? [f.at + f.out * out, x] : [x, f.at + f.out * out];
/** Path along a wall with outside on its left. */
const along = (f: Wall, [a, b]: Span, out = 0): Plan => (f.axis === "u") === (f.out > 0) ? [spot(f, a, out), spot(f, b, out)] : [spot(f, b, out), spot(f, a, out)];
const glazing = (f: Wall, x: Span, y: number[], h: number, more: Partial<WallBand> = {}, out = 0): void => { wallBands.push({ path: along(f, x, out), y, h, glass: "onyx", frame: "iron", pitch: 0.9, calm: 0.9, bar: 0.07, ...more }); };
const hole = (f: Wall, x: Span, y: number[], h: number): void => glazing(f, x, y, h, { open: true, plain: true, pitch: 9 });

// Open parking levels -------------------------------------------------------------------------------------------------------------------------
const DEEP = 3; // m from the wall face to the dark core
const slopes = (ya: number, yb: number): boolean => Math.abs(ya - yb) > 0.01;
/** A straight piece of wall whose foot runs from ya at the low coordinate to yb at the high one. */
const strip = (f: Wall, x: Span, depth: Span, ya: number, yb: number, h: number, tone: SlabTone): void => {
  const at = onWall(f, x, depth, ya, h, { tone });
  if (slopes(ya, yb)) ramps.push({ u: at.u, w: at.w, axis: f.axis === "u" ? "w" : "u", y: [ya + h, yb + h], canopyThickness: h, paleSoffit: true, tone }); else slabs.push(at);
};
/** Ribbed panel over a smooth foot, with the floor behind it, whose underside is the ceiling of the level below. */
const spandrel = (f: Wall, x: Span, ya: number, yb: number, h: number, thick = 0.05): void => { // a slim sill, or it hides the dark slot from above
  const LIP = 0.5, grade = (yb - ya) / (x[1] - x[0]), ahead = (f.axis === "u") === (f.out > 0);
  strip(f, x, [-thick, 0], ya, yb, h, "infinityStucco");
  glazing(f, x, [(ahead ? ya : yb) + LIP + 0.02], h - LIP - 0.1, { ribs: true, pitch: 0.3, bar: 0.05, grade: ahead ? grade : -grade });
  const at = onWall(f, x, [-DEEP, 0], 0, 0, {});
  const plate = { u: at.u, w: at.w, axis: f.axis === "u" ? "w" : "u" } as const;
  ramps.push({ ...plate, y: [ya, yb], canopyThickness: 0.01, paleSoffit: true, tone: "catPodiumRoof" }, { ...plate, y: [ya + 0.04, yb + 0.04], canopyThickness: 0.02, tone: "loewsLouver" }); // pale ceiling, shaded floor
};
const columns = (f: Wall, xs: number[], y0: number, top: number, width = 0.62): void => { for (const x of xs) slabs.push(onWall(f, [x - width / 2, x + width / 2], [-1.4, -0.13], y0, top - y0, { tone: "infinityStucco" })); };

const AVENUE: Wall = { axis: "u", at: -468.6, out: -1 }, SOUTH: Wall = { axis: "w", at: -273.4, out: 1 }, YARD: Wall = { axis: "w", at: -310.5, out: -1 };
const REID: Wall = { axis: "u", at: -394.6, out: 1 }, REID_LOW: Wall = { axis: "u", at: -395.4, out: 1 }; // the front steps back beside the ramp
const COURT: Wall = { axis: "u", at: -424.2, out: -1 }, END: Wall = { axis: "w", at: -353.7, out: -1 };
const DECK = 14.75, HIGH = 15.2;
const ROWS = [13.05, 10.3, 7.55] as const, OPEN = 1; // sills of the open levels in the main podium
const FALL = -1.6, TOP_OF_FALL = -432.5, FOOT_OF_FALL = -404.5, CLIMB = 1.15; // the levels follow the ramps: down the south-east wall, up again on Reidhurst

// Solid lower storeys. Their tops are the sills of the lowest open row.
volumes.push(
  box([-468.6, TOP_OF_FALL], [-310.5, -273.4], 7.25, podium), box([TOP_OF_FALL, -414.2], [-310.5, -290], 7.25, podium), box([TOP_OF_FALL, -414.2], [-290, -273.4], 7.5, { ...podium, slopeU: -1.05 }),
  box([-414.2, -394.6], [-310.5, -296], 7.55, podium), box([-414.2, -395.4], [-296, -287.6], 7.55, { ...podium, slopeW: CLIMB }), box([-414.2, -398.4], [-287.6, -273.4], 8.7, podium), box([-398.4, -395.4], [-287.6, -273.4], 5.95, podium),
  box([-424.2, -394.6], [-353.7, -310.5], 9.1, podium), box([-424.2, -423.7], [-320.8, -310.5], 16.2, white), box([-395.2, -394.5], [-313.1, -310.4], 16.25, white),
  // Dark cores behind the open levels, each ending just under the deck above it.
  ...([[-465.6, -420, -307.5, -276.4, 14.07], [-420, -398.4, -307.5, -295.8, 14.07], [-420, -398.4, -285, -276.4, 12.5], [-420, -404.5, -295.8, -285, 12.5], [-404.5, -398.4, -295.8, -285, 11.7], [-421.2, -397.6, -350.7, -313.1, 14.77]] as const)
    .map(([u0, u1, w0, w1, top]) => box([u0, u1], [w0, w1], top, { ...podium, solidWall: "loewsLouver" })),
);
part([-398.4, -395.4], [-273.85, -273.4], 5.9, 8.7);

const level = [[-468.6, TOP_OF_FALL, 0, 0], [TOP_OF_FALL, FOOT_OF_FALL, 0, FALL], [FOOT_OF_FALL, -395.4, FALL, FALL]] as const;
ROWS.forEach((sill, k) => {
  const foot = sill + OPEN, h = k ? 1.55 : 1.45, thick = k ? undefined : 0.35; // the top one is the deck parapet, the rows below it open 1.2 m
  spandrel(AVENUE, [-310.5, -273.4], foot, foot, h, thick); spandrel(YARD, [-468.6, -424.2], foot, foot, h, thick); spandrel(REID, [-310.4, -295.5], foot, foot, k ? 1.55 : 1.65, thick);
  for (const [a, b, ya, yb] of level) spandrel(SOUTH, [a, b], foot + ya, foot + yb, h, thick);
  if (k) for (const [a, b, ya, yb] of [[-295.5, -287.6, 0, CLIMB], [-287.6, -273.4, CLIMB, CLIMB]] as const) spandrel(REID_LOW, [a, b], foot + ya, foot + yb, k === 1 ? 1.65 : 1.55, k === 1 ? 0.35 : undefined);
});
spandrel(REID_LOW, [-287.6, -273.4], 6.95, 6.95, 1.75); part([-398.4, -395.75], [-287.6, -273.85], 8.6, 8.69, "loewsLouver");
columns(AVENUE, [-310.1, -305.5, -296.3, -287.25, -278, -273.8], 7.2, 14.07); columns(SOUTH, [-468.2, -460, -450.8, -441.6, -432.5], 7.2, 14.07); for (const [x, top] of [[-423.3, 13.53], [-414, 13], [-404.8, 12.48], [-395.8, 12.47]] as const) columns(SOUTH, [x], 6.4, top);
columns(YARD, [-468.2, -459.5, -450.3, -441.1, -432], 7.2, 14.07); columns(REID, [-310, -305.6, -296.7], 7.5, 14.07); columns(REID_LOW, [-287.6, -278.6, -274], 5.9, 12.47); columns(REID_LOW, [-296.3], 7.5, 11.6);
slabs.push(onWall(YARD, [-444.5, -441.2], [-0.4, 0], 7.2, 1.4, { tone: "infinityStucco" })); // one bay beside the annex is walled up

// North-west block: two high rows.
for (const [f, x, piers] of [[REID, [-353.7, -313.1], [-344.65, -336.45, -328.4, -320.25]], [COURT, [-353.7, -320.8], [-344.65, -336.45, -328.4]], [END, [-424.2, -394.6], [-415.5, -406.6, -398]]] as [Wall, Span, number[]][]) { // end wall bays are estimated, neighbours hide most of it
  spandrel(f, x, 14.75, 14.75, 1.45, 0.35); spandrel(f, x, 11.1, 11.1, 1.65);
  columns(f, [...piers, x[1] - 0.5], 9, 14.77, 0.8); slabs.push(onWall(f, [x[0], x[0] + 1.4], [-1.4, 0], 9, 6, { tone: "infinityStucco" }));
}

// Decks and roofs ----------------------------------------------------------------------------------------------------------------------------
const deck = (u: Span, w: Span, top: number, roofColor: Volume["roofColor"], more: Partial<Volume> = {}): void => { volumes.push(box(u, w, top, { solidWall: "infinityStucco", floors: 1, y0: Math.min(top, top + (more.slopeU ?? 0)) - 0.3, roofColor, ...more })); };
deck([-468.3, -420], [-310.2, -273.7], DECK, "loewsDeck"); deck([-420, -403.7], [-310.2, -291.2], DECK, "catDeck"); deck([-403.7, -394.9], [-310.2, -295.6], DECK, "catDeck");

// The falling decks are plates, so that their undersides follow the open rows.
const plates = { canopyThickness: 0.3, paleSoffit: true } as const;
ramps.push({ ...plates, u: [-420, -403.7], w: [-291.2, -273.7], y: [DECK, 13.2], tone: "catDeck" }, { ...plates, u: [-403.7, -395.7], w: [-285, -273.7], y: [13.2, 13.2], tone: "deckMembrane" }, { ...plates, u: [-403.7, -395.7], w: [-295.6, -285], y: [12.35, 13.2], axis: "w", tone: "deckMembrane" });
ramps.push({ u: [-407.2, -403.7], w: [-285, -273.8], y: [13.6, 13.26], canopyThickness: 0.02, tone: "recUnit" });
deck([-423.9, -394.9], [-353.4, -310.6], HIGH, "loewsDeck");
const rail = (u: Span, w: Span, y0: number, top: number): void => part(u, w, y0, top);
rail([-406.5, -394.8], [-310.7, -310.3], 14.6, 16.2); rail([-417.9, -410.5], [-310.7, -310.3], 14.6, 16.2); rail([-406.6, -406.2], [-310.3, -305.8], 14.6, 15.8); rail([-410.8, -410.4], [-310.3, -305.8], 14.6, 15.8);
rail([-403.9, -394.8], [-295.8, -295.4], 12.2, 15.75); rail([-403.9, -403.5], [-295.8, -291], 13.3, 15.75); rail([-413.4, -403.5], [-291.4, -291], 13.1, 15.75); rail([-413.6, -413.2], [-295.4, -286.9], 14, 15.6); rail([-404.7, -404.3], [-291.2, -286.8], 12.8, 14.6);
for (const [u, w, y] of [[-406.4, -305.6, DECK], [-410.6, -305.6, DECK], [-406.4, -310.5, DECK], [-410.6, -310.5, DECK], [-404.5, -286.6, 13.2], [-413.4, -286.7, 14.1], [-417.7, -310.5, DECK], [-395.1, -310.5, DECK]] as const) tubes.push({ from: [u, w, y], to: [u, w, y + 1.45], radius: 0.28, tone: "medSilver" }); // round post at the end of every deck wall
slabs.push(quad({ axis: "u", at: -403.5, out: 1 }, [-295.3, -291.3], 0.03, 11.9, 1.5, "garlandInside")); // way down under the high deck
ramps.push({ u: [-410.4, -406.6], w: [-310.6, -305.8], y: [HIGH + 0.02, DECK + 0.02], axis: "w", tone: "catDeck", canopyThickness: 0.3 });
// Painted stalls along both long sides of the high deck and the hatched corner by the stair.
for (let w = -351; w < -314; w += 2.68) { part([-423.6, -418.9], [w - 0.05, w + 0.05], HIGH, HIGH + 0.02, "limestone"); part([-399.7, -395.1], [w - 0.05, w + 0.05], HIGH, HIGH + 0.02, "limestone"); }
for (let i = 0; i < 5; i++) beams.push({ from: [-413.2 - i * 0.95, -312.9, HIGH + 0.03], to: [-414.1 - i * 0.95, -311, HIGH + 0.03], width: 0.1, depth: 0.02, tone: "limestone" });
part([-417.8, -413], [-313, -312.9], HIGH, HIGH + 0.02, "limestone"); part([-413.1, -413], [-313, -311], HIGH, HIGH + 0.02, "limestone");
/** Weathered patch: overlapping flat discs along its longer side. */
const stain = (u: number, w: number, du: number, dw: number, top: number, tone: SlabTone): void => {
  const r = Math.min(du, dw) / 2, reach = Math.max(du, dw) / 2 - r, n = 1 + Math.ceil(reach / r * 1.6);
  for (let i = 0; i < n; i++) { const t = n > 1 ? (i / (n - 1) * 2 - 1) * reach : 0, side = (i % 2 ? 1 : -1) * r * 0.18, size = r * (0.8 + (i * 7 % 4) * 0.07), a = u + (du > dw ? t : side), b = w + (du > dw ? side : t); tubes.push({ from: [a, b, top - 0.05], to: [a, b, top + 0.02], radius: size, tone }); }
};
// Read off the 2026 aerial: dark puddle marks on the pale deck, tyre-black and worn lanes on the high deck, soot on the 25th side, grey on the gravel.
for (const [u, w, du, dw] of [[-417, -302.4, 2.4, 3.6], [-417.1, -299.2, 1.9, 4.2], [-408.6, -301.3, 2.4, 2.1], [-404.5, -300.8, 0.4, 0.4]] as const) stain(u, w, du, dw, DECK, "deckStain");
for (const [u, w, du, dw] of [[-400, -276.3, 3.6, 1.6], [-400.8, -282.1, 0.6, 0.9], [-400.6, -278.9, 0.8, 0.5]] as const) stain(u, w, du, dw, 13.2, "deckStain");
for (const [u, w, du, dw] of [[-398.2, -304.5, 3.4, 5], [-411.5, -306.3, 3, 4.5], [-405.8, -297.8, 2.6, 3]] as const) stain(u, w, du, dw, DECK, "deckWorn");
for (const [u, w, du, dw] of [[-408.8, -346, 1.7, 7], [-408, -337.5, 1.5, 5.5], [-399.7, -344.5, 1.8, 1.4], [-413, -349.5, 3.4, 2.6], [-416.5, -339, 2.2, 6], [-402, -323, 3.6, 7], [-398.4, -317.2, 2, 4.4], [-416.3, -322.5, 2.2, 5]] as const) stain(u, w, du, dw, HIGH, "deckStain");
for (const [u, w, du, dw] of [[-404, -334, 3.2, 8], [-412.2, -332, 2.6, 8.5], [-408.5, -318.5, 3.4, 6], [-404.8, -348, 2.4, 5]] as const) stain(u, w, du, dw, HIGH, "deckWorn");
for (const [u, w, du, dw] of [[-464.6, -303, 3.6, 7], [-464.2, -293.5, 2.6, 6.5], [-465.6, -283.5, 2, 5]] as const) stain(u, w, du, dw, DECK, "deckStain");
stain(-464.9, -278, 3, 4.4, DECK, "deckWorn");
for (const [u, w, du, dw] of [[-455.2, -291, 3, 6], [-458.6, -297, 2, 5], [-425.4, -293.5, 4, 5.5], [-423, -302.5, 2.2, 3.4]] as const) stain(u, w, du, dw, 44.2, "gravelDark");
// Light poles.
for (const [u, w, y] of [[-410.6, -331, HIGH], [-413.4, -286.9, 14.3]] as const) { tubes.push({ from: [u, w, y], to: [u, w, y + 7], radius: 0.1, endRadius: 0.07, tone: "catDark" }); part([u - 0.2, u + 0.2], [w - 0.5, w + 0.5], y + 6.95, y + 7.15, "catDark"); }
// Stair box.
volumes.push(box([-423.5, -417.9], [-313.1, -310.1], 17.3, { ...white, roofColor: "loewsLouver", y0: 14 }));
for (const [u, w] of [[[-423.5, -417.9], [-313.1, -312.85]], [[-423.5, -417.9], [-310.35, -310.1]], [[-423.5, -423.25], [-313.1, -310.1]], [[-418.15, -417.9], [-313.1, -310.1]]] as [Span, Span][]) part(u, w, 17.2, 17.75);
part([-422.2, -421], [-311.8, -310.9], 17.3, 18.1, "bakerWhite"); part([-420.3, -419.3], [-310.08, -310.04], DECK, 16.9, "catDark");
// At the tower door: brick pad, pipe frame, crates; two condensers on the parapet, two meter boxes lower on the wall.
part([-427.8, -423.8], [-276.9, -274.1], DECK, DECK + 0.1, "homewoodCourt");
for (const [a, b] of [[[-431.2, -276.3, 14.8], [-431.2, -276.3, 17.2]], [[-431.2, -276.3, 17.2], [-424.6, -276.3, 17.2]], [[-424.6, -276.3, 17.2], [-424.6, -276.3, 14.8]]] as const) tubes.push({ from: [...a], to: [...b], radius: 0.06, tone: "catDark" });
for (const [u, w, du, dw, h, tone] of [[-438.2, -274.8, 1.2, 0.8, 0.7, "zerfossUnit"], [-428.6, -274.9, 0.9, 0.9, 0.8, "medSilver"], [-426, -274.8, 1, 0.7, 0.85, "medSilver"], [-423.4, -274.8, 1, 0.7, 0.85, "medSilver"], [-450.6, -275.2, 2.6, 0.25, 0.12, "catFin"], [-450.9, -274.7, 2.6, 0.25, 0.12, "catFin"]] as const) part([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], DECK, DECK + h, tone);
for (const u of [-413.9, -412.2]) part([u - 0.55, u + 0.55], [-273.4, -272.75], 4.8, 6.7, "bakerWhite"); tubes.push({ from: [-413, -273.2, 3], to: [-413, -273.2, 4.9], radius: 0.07, tone: "zerfossUnit" });

// Tower ----------------------------------------------------------------------------------------------------------------------------------------
const T = { u: [-460.9, -420.4] as Span, w: [-305.8, -276.9] as Span }, SKIN = 0.2, BASE = 18.1, ROOF = 44.2, RIM = 44.4;
const SILLS = Array.from({ length: 7 }, (_, k) => 19.3 + 3.64 * k);
volumes.push(box(T.u, T.w, BASE, { ...white, y0: 14 }), box([T.u[0] + SKIN, T.u[1] - SKIN], [T.w[0] + SKIN, T.w[1] - SKIN], ROOF, { ...white, y0: BASE, roofColor: "gravel" }));
const T_AVE: Wall = { axis: "u", at: T.u[0], out: -1 }, T_REID: Wall = { axis: "u", at: T.u[1], out: 1 }, T_SOUTH: Wall = { axis: "w", at: T.w[1], out: 1 }, T_NORTH: Wall = { axis: "w", at: T.w[0], out: -1 };
const panels = (f: Wall, x: Span, count: number, pitch: number, blind?: number[]): PanelWall => {
  const path = along(f, x) as PanelWall["path"], len = x[1] - x[0];
  return { path, foot: BASE - 0.02, top: RIM - 0.25, sills: SILLS, first: (len - pitch * (count - 1)) / 2, pitch, count, window: [0.8, 1.4], depth: 0.17, ...(blind && { blind }) };
};
const panelWalls = [panels(T_AVE, T.w, 18, 1.545), panels(T_REID, T.w, 18, 1.545), panels(T_SOUTH, T.u, 24, 1.617), panels(T_NORTH, T.u, 24, 1.617, [10, 11, 12, 13])];
for (const [u, w] of [[T.u, [T.w[0], T.w[0] + 0.45]], [T.u, [T.w[1] - 0.45, T.w[1]]], [[T.u[0], T.u[0] + 0.45], T.w], [[T.u[1] - 0.45, T.u[1]], T.w]] as [Span, Span][]) { part(u, w, RIM - 0.3, RIM - 0.08); part(u, w, RIM - 0.08, RIM, "medSilver"); }
// Lowest storey: broad windows, a door on Reidhurst's side and one onto the brick pad.
const broad = (f: Wall, xs: number[], y0 = 15.15): void => { for (const x of xs) { slabs.push(quad(f, [x - 0.98, x + 0.98], 0.03, y0 - 0.12, 2.1, "bakerWhite")); glazing(f, [x - 0.85, x + 0.85], [y0], 1.85, { glass: "onyx", pitch: 0.85 }); } };
broad(T_AVE, [-303.1, -297.4, -293.7, -289.1, -285.3, -279.5]); broad(T_REID, [-302.9, -298.1, -289.1, -284.5, -279.7]); broad(T_SOUTH, [-455.5, -452.2, -448.8, -445.9, -442.7, -439.7, -436.4, -433.4, -430.1]);
broad(T_NORTH, [-426.1, -429.4, -432.8, -444.8, -448.2, -451.8, -456.2]);
for (const x of [-438.4, -439.9, -441.6, -443.2]) slabs.push(quad(T_NORTH, [x - 0.4, x + 0.4], 0.02, 15.2, 1.7, "zerfossUnit")); // walled-up windows of the lift core
slabs.push(quad(T_REID, [-293, -291.2], 0.04, DECK, 2.35, "zerfossUnit")); glazing(T_SOUTH, [-427.8, -425.8], [DECK + 0.1], 2.2, { glass: "onyx", frame: "pewter", pitch: 1 });

// Penthouse, the open pen beside it with the cooling unit, corner frames, ducts.
const P: Wall = { axis: "u", at: -450.7, out: -1 }, PENT_TOP = 48.8, PEN_TOP = 48.5;
volumes.push(box([-450.7, -429.9], [-303.7, -286], PENT_TOP, { ...white, y0: ROOF - 0.1, roofColor: "we2525Roof" }));
for (const [u, w] of [[[-451.6, -429.3], [-279.5, -279.2]], [[-451.6, -451.3], [-286.4, -279.2]], [[-429.6, -429.3], [-286.4, -279.2]], [[-451.6, -450.7], [-286.4, -286.1]], [[-429.9, -429.3], [-286.4, -286.1]]] as [Span, Span][]) part(u, w, ROOF - 0.1, PEN_TOP);
const sheet = (f: Wall, x: Span, top: number): void => glazing(f, x, [ROOF + 0.15], top - ROOF - 0.25, { ribs: true, pitch: 0.42, bar: 0.07 });
sheet(P, [-303.7, -286.4], PENT_TOP); sheet({ ...P, at: -429.9, out: 1 }, [-303.7, -286.4], PENT_TOP); sheet({ axis: "w", at: -303.7, out: -1 }, [-450.7, -429.9], PENT_TOP); sheet({ axis: "w", at: -286, out: 1 }, [-450.7, -429.9], PENT_TOP);
sheet({ ...P, at: -451.6 }, [-286.4, -279.2], PEN_TOP); sheet({ ...P, at: -429.3, out: 1 }, [-286.4, -279.2], PEN_TOP); sheet({ axis: "w", at: -279.2, out: 1 }, [-451.6, -429.3], PEN_TOP);
part([-451.3, -429.6], [-286, -279.5], ROOF, ROOF + 0.06, "bakerRoof"); slabs.push(quad({ axis: "w", at: -286, out: 1 }, [-440.9, -439.8], 0.08, ROOF + 0.2, 4.2, "sportsplexSeam"));
part([-448.2, -441.9], [-284.2, -280.3], ROOF + 0.4, 48.35, "catScreen"); part([-448.2, -441.9], [-284.2, -280.3], 48.35, 48.5, "medSilver");
tubes.push({ from: [-445.1, -282.25, 48.5], to: [-445.1, -282.25, 48.72], radius: 1.72, tone: "bakerMetal", mouth: "catDark" }, { from: [-445.1, -282.25, 48.5], to: [-445.1, -282.25, 48.78], radius: 0.32, tone: "bakerMetal" });
for (let i = 0; i < 5; i++) { const a = i * Math.PI / 5, du = Math.cos(a) * 1.6, dw = Math.sin(a) * 1.6; beams.push({ from: [-445.1 - du, -282.25 - dw, 48.74], to: [-445.1 + du, -282.25 + dw, 48.74], width: 0.16, depth: 0.03, tone: "medSilver" }); }
for (const [u, w] of [[-434, -284.6], [-436.5, -281.2], [-440.4, -284.9]] as const) tubes.push({ from: [u, w, ROOF], to: [u, w, 47.6], radius: 0.13, tone: "catDark" }); tubes.push({ from: [-434, -284.6, 47.6], to: [-436.5, -281.2, 47.6], radius: 0.13, tone: "bakerRoof" }); part([-433.2, -431.6], [-284.6, -283], ROOF, 45.6, "zerfossUnit");
/** Open white frame that stands round the head of a penthouse corner. */
const frame = ([a, b]: Span, [c, d]: Span, y0: number, top: number): void => { for (const y of [y0, top - 0.14]) { part([a, b], [c, c + 0.14], y, y + 0.14, "bakerWhite"); part([a, b], [d - 0.14, d], y, y + 0.14, "bakerWhite"); part([a, a + 0.14], [c, d], y, y + 0.14, "bakerWhite"); part([b - 0.14, b], [c, d], y, y + 0.14, "bakerWhite"); } for (const u of [a, b - 0.14]) for (const w of [c, (c + d) / 2, d - 0.14]) part([u, u + 0.14], [w, w + 0.14], y0, top, "bakerWhite"); };
frame([-429.9, -429], [-304.7, -301.7], 47.6, 48.9); frame([-432, -429.9], [-304.7, -303.7], 47.6, 48.9); frame([-429.3, -428.5], [-283.6, -279], 47.9, 48.75); frame([-452.4, -451.6], [-283.6, -279], 47.9, 48.75);
const front: Wall = { axis: "u", at: -429.9, out: 1 }, side: Wall = { axis: "w", at: -303.7, out: -1 };
slabs.push(onWall(front, [-302.7, -302.1], [0, 0.5], ROOF, 4.6, { tone: "bakerWhite" }), quad(front, [-299.7, -298], 0.12, 46, 1.1, "catScreen"), quad(front, [-296.6, -294.8], 0.12, 46, 1.1, "recUnit"));
for (const x of [-294.2, -293]) tubes.push({ from: [-429.6, x, 46.2], to: [-429.6, x, 48.6], radius: 0.28, tone: "medSilver" }); tubes.push({ from: [-429.6, -294.2, 46.4], to: [-429.6, -293, 46.4], radius: 0.26, tone: "medSilver" });
tubes.push({ from: [-444.2, -304, 45.6], to: [-444.2, -304, 48.6], radius: 0.32, tone: "bakerMetal" }, { from: [-443.1, -303.9, 46.3], to: [-443.1, -303.9, 48.4], radius: 0.2, tone: "zerfossUnit" }); slabs.push(onWall(side, [-437, -436], [0, 0.4], ROOF, 0.9, { tone: "bakerMetal" }));
for (const [a, b, y] of [[-303.1, -301.6, 47.5], [-303.1, -301.6, 46.3]] as const) slabs.push(quad(P, [a, b], 0.14, y, 0.08, "zerfossUnit")); for (const x of [-303.1, -301.68]) slabs.push(quad(P, [x, x + 0.08], 0.14, 46.3, 1.25, "zerfossUnit"));
// On the penthouse roof: rusty stack, two hooded vents, a bent pipe, pale patches.
tubes.push({ from: [-432.2, -300.8, PENT_TOP], to: [-432.2, -300.8, 50.6], radius: 0.42, tone: "terracotta", mouth: "catDark" }, { from: [-432.2, -300.8, 50.1], to: [-432.2, -300.8, 50.62], radius: 0.5, tone: "catFin", mouth: "catDark" });
for (const [u, w] of [[-441, -302.4], [-439.8, -300.1]] as const) tubes.push({ from: [u, w, PENT_TOP], to: [u, w, PENT_TOP + 0.5], radius: 0.5, tone: "medSilver" }, { from: [u, w, PENT_TOP + 0.45], to: [u, w, PENT_TOP + 0.85], radius: 0.72, endRadius: 0.45, tone: "bakerWhite" });
tubes.push({ from: [-440.8, -295, PENT_TOP + 0.1], to: [-440.3, -293.4, PENT_TOP + 0.4], radius: 0.1, tone: "zerfossUnit" });
for (const [u, w] of [[-444.6, -298.5], [-444.6, -296.6]] as const) part([u - 0.8, u + 0.8], [w - 0.65, w + 0.65], PENT_TOP, PENT_TOP + 0.03, "recUnit"); part([-437.4, -435.4], [-301.2, -299.4], PENT_TOP, PENT_TOP + 0.03, "homewoodRoof");
// On the gravel: small condenser on paving tiles, fallen aerials, drains, grey patches, walkway line.
part([-453.2, -451.9], [-303.4, -302.1], ROOF + 0.1, 45.3, "medSilver"); tubes.push({ from: [-452.55, -302.75, 45.3], to: [-452.55, -302.75, 45.36], radius: 0.48, tone: "zerfossUnit", mouth: "catDark" });
for (let i = 0; i < 16; i++) part([-454.4 - (i % 4) * 0.55, -453.95 - (i % 4) * 0.55], [-303 + Math.floor(i / 4) * 0.75 + (i % 3) * 0.12, -302.5 + Math.floor(i / 4) * 0.75 + (i % 3) * 0.12], ROOF, ROOF + 0.05, i % 5 ? "catPaver" : "slate");
for (const [u0, w0, u1, w1, tone] of [[-457.8, -286.8, -458, -282.2, "limestone"], [-456.6, -286.4, -457.8, -286, "terracotta"], [-459.3, -287.6, -460, -285.7, "terracotta"], [-421.1, -300, -421.4, -298.4, "terracotta"], [-422, -299.6, -422.8, -298.8, "limestone"], [-423, -283.8, -423.1, -282.4, "terracotta"], [-424, -283.8, -424.1, -282.2, "terracotta"], [-425.2, -283.9, -424.7, -282.6, "terracotta"], [-427, -283.7, -426.1, -283, "terracotta"], [-422, -302.8, -422.9, -302.1, "limestone"]] as const) beams.push({ from: [u0, w0, ROOF + 0.18], to: [u1, w1, ROOF + 0.18], width: 0.14, depth: 0.12, tone });
for (const [u, w, r] of [[-455.4, -283, 0.35], [-454.8, -298.6, 0.4]] as const) tubes.push({ from: [u, w, ROOF], to: [u, w, ROOF + 0.12], radius: r, tone: "zerfossUnit" });
part([-454.2, -452.6], [-279.7, -277.5], ROOF, ROOF + 0.03, "catPaver"); part([-460.4, -456.6], [-278.9, -277.4], ROOF, ROOF + 0.03, "catPaver"); part([-458, -456.2], [-284.8, -282.6], ROOF, ROOF + 0.03, "slate"); part([-452.7, -452.3], [-299, -279.6], ROOF, ROOF + 0.06, "catBuff");
for (const [u, w] of [[-421, -302], [-421.4, -284.6], [-449.5, -278.2]] as const) for (let i = 0; i < 3; i++) part([u - 0.12, u + 0.12], [w + i * 0.5, w + i * 0.5 + 0.28], ROOF, ROOF + 0.14, i % 2 ? "catDark" : "catYellow");

// Annex beside the drive ------------------------------------------------------------------------------------------------------------------------
volumes.push(box([-468.2, -443.4], [-315.1, -310.5], 6.7, { ...white, roofColor: "membrane" }));
for (const [u, w] of [[[-468.2, -443.4], [-315.1, -314.85]], [[-468.2, -467.95], [-315.1, -310.5]], [[-443.65, -443.4], [-315.1, -310.5]]] as [Span, Span][]) part(u, w, 6.6, 7);
const ANNEX: Wall = { axis: "w", at: -315.1, out: -1 };
for (const x of [-457.4, -462.3, -465.3]) { slabs.push(quad(ANNEX, [x - 0.6, x + 0.6], 0.03, 2.95, 1.8, "bakerWhite")); glazing(ANNEX, [x - 0.42, x + 0.42], [3.1], 1.5); }
for (const [u, w, du, dw] of [[-449, -312, 2.4, 1.6], [-457.9, -312.4, 2.1, 3.4], [-465.3, -311.9, 1.5, 1.1]] as const) { part([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], 6.7, 7.6, "zerfossUnit"); for (const d of [-0.45, 0.45]) tubes.push({ from: [u + d, w - dw * 0.3, 7.6], to: [u + d, w - dw * 0.3, 7.68], radius: 0.34, tone: "medSilver", mouth: "catDark" }); }
for (const [u, w, r] of [[-444.9, -313.9, 0.65], [-445.4, -311.3, 0.45], [-466.1, -313.6, 0.4]] as const) tubes.push({ from: [u, w, 6.7], to: [u, w, 7.15], radius: r, tone: "medSilver", mouth: "zerfossUnit" });

// Yard walls: dark service bay, doors and small windows, roll-up doors under the stair corner.
hole(YARD, [-428.1, -424.3], [0.5], 4.7); glazing(YARD, [-430.4, -429.2], [0.6], 2.6, { frame: "pewter", pitch: 0.6 }); for (const [x, w] of [[-436, 1], [-439.2, 0.8]] as const) glazing(YARD, [x - w / 2, x + w / 2], [2.6], 1.9);
for (const [a, b] of [[[-428.4, -310.8, 0.4], [-428.4, -310.8, 5.3]], [[-428.4, -310.8, 5.3], [-430.8, -310.8, 5.3]], [[-430.8, -310.8, 5.3], [-430.8, -310.8, 0.4]]] as const) tubes.push({ from: [...a], to: [...b], radius: 0.08, tone: "zerfossUnit" }); tubes.push({ from: [-434.5, -310.4, 4.6], to: [-434.5, -311.1, 4.6], radius: 0.5, tone: "zerfossUnit", mouth: "catDark" });
const SMALL = [-350.85, -346.75, -342.7, -338.65, -334.6, -330.5, -326.4, -322.4, -318.3, -314.25], pane = (f: Wall, x: number, y: number): void => glazing(f, [x - 1.05, x + 1.05], [y], 1.08, { glass: "onyx", pitch: 2.1 });
for (const x of SMALL.slice(0, 9)) pane(COURT, x, 5.35); for (const x of SMALL.slice(0, 7)) pane(COURT, x, 2.75); slabs.push(quad(COURT, [-323.4, -321.4], 0.03, 2.75, 1.08, "medSilver"));
for (const [a, b] of [[-319.6, -315.3], [-314.5, -313.2], [-312.6, -311]] as Span[]) slabs.push(quad(COURT, [a, b], 0.03, 0.4, 2.6, "zerfossUnit"), quad(COURT, [a + 0.08, b - 0.08], 0.05, 0.4, 2.5, "slate"));
tubes.push({ from: [-424.35, -314.6, 6.9], to: [-424.65, -314.6, 6.9], radius: 0.16, tone: "catDark" });

// Reidhurst street level ---------------------------------------------------------------------------------------------------------------------------
for (const x of SMALL) if (x < -337 || x > -327) pane(REID, x, 5.4); for (const x of [SMALL[0]!, SMALL[6]!, SMALL[7]!, SMALL[8]!]) pane(REID, x, 2.85);
slabs.push(quad(REID, [-315.3, -313.2], 0.03, 2.8, 1.15, "zerfossUnit")); for (let i = 0; i < 6; i++) slabs.push(onWall(REID, [-315.3, -313.2], [0.02, 0.09], 2.84 + i * 0.19, 0.09, { tone: "homewoodRoof" }));
slabs.push(quad(REID, [-353.7, -313.1], 0.02, 4.55, 0.05, "infinityJoint"), quad(REID, [-353.7, -313.1], 0.02, 7.1, 0.05, "infinityJoint"));
for (const x of [-337.1, -334.8, -332.2, -329.7, -327.4]) tubes.push({ from: [-394.6, x, 8.5], to: [-394.4, x, 8.5], radius: 0.07, tone: "catDark" }); for (const x of [-315.2, -340.8]) slabs.push(quad(REID, [x - 0.2, x + 0.2], 0.05, 7.3, 0.22, "bakerMetal"));
tubes.push({ from: [-394.45, -310.6, 2.2], to: [-394.45, -310.6, 14], radius: 0.06, tone: "bakerWhite" }, { from: [-394.3, -312.9, 2.2], to: [-394.3, -312.9, 5], radius: 0.05, tone: "catDark" });
// CrossFit: ten dark lights with the blue banner, the door in the fifth, a second pane by the pier.
const GYM: Span = [-304.75, -294.6]; // the last metre lies past the step in the front
part([-395.4, -394.6], [-295.6, -294.3], 2, 7.4);
glazing(REID, GYM, [3.2], 2.8, { glass: ["onyx", "night", "onyx"], pitch: 1.015, calm: 0.92 }); glazing(REID, [-309.4, -306.5], [3.2], 2.8, { glass: "onyx", pitch: 0.97, calm: 0.92 });
slabs.push(quad(REID, [-298.6, -294.65], 0.2, 4.45, 0.88, "signBlue"), quad(REID, [-304.7, -299.75], 0.2, 4.45, 0.88, "signBlue"), quad(REID, [-305, -294.3], 0.05, 6, 0.16, "bakerWhite"), quad(REID, [-305, -294.3], 0.05, 3.03, 0.16, "bakerWhite"));
glazing(REID, [-299.66, -298.72], [2.75], 2.55, { glass: "onyx", pitch: 0.94, bar: 0.13, rails: [0.95] }, 0.05); slabs.push(quad(REID, [-298.98, -298.92], 0.22, 3.6, 0.5, "medSilver")); // glazed door with its pull
const reid = { axis: "u", u: -394.36, bg: "transparent", fg: "#f3f5f8" } as const;
signs.push({ ...reid, w: -297.15, y0: 4.47, width: 2.9, height: 0.84, text: "ON THE END", fontScale: 1.1 }, { ...reid, w: -301.7, y0: 4.47, width: 3.9, height: 0.84, text: "CROSSFIT", fontScale: 1.2 }, { ...reid, w: -299.2, y0: 5.4, width: 0.8, height: 0.42, text: "203" }, { ...reid, w: -307.95, y0: 3.6, width: 2.7, height: 0.95, text: "CrossFit", fg: "#b9b3ac" }, { ...reid, w: -307.95, y0: 4.5, width: 2.5, height: 0.35, text: "ON THE END", fg: "#b9b3ac" });
for (const x of [-295.1, -304.25]) { slabs.push(quad(REID, [x - 0.04, x + 0.04], 0.22, 4.55, 0.68, "bakerWhite"), quad(REID, [x - 0.26, x + 0.26], 0.23, 5.02, 0.13, "bakerWhite"), quad(REID, [x - 0.2, x + 0.24], 0.23, 4.82, 0.13, "bakerWhite")); } // signpost badge
slabs.push(quad(REID, [-306.15, -305.75], 0.06, 5.1, 0.24, "zerfossUnit"));
// Garage doors on the drive; street trees hide most of them, so their size is estimated.
for (const x of [[-286.6, -283.2], [-282.2, -278.8]] as Span[]) hole(REID_LOW, x, [2.4], 2.5); hole(REID_LOW, [-277.9, -274.6], [4.7], 0.55);

// 25th Avenue street level --------------------------------------------------------------------------------------------------------------------------
const silver = { frame: "silver", glass: ["onyx", "night", "onyx"], calm: 0.9 } as const satisfies Partial<WallBand>;
slabs.push(onWall(AVENUE, [-305.45, -297.15], [0, 0.1], 4.62, 0.3, { tone: "bakerMetal" }), onWall(AVENUE, [-305.45, -305.2], [0, 0.1], 2.4, 2.3, { tone: "bakerMetal" }), onWall(AVENUE, [-297.4, -297.15], [0, 0.1], 2.4, 2.3, { tone: "bakerMetal" }));
glazing(AVENUE, [-305.2, -297.4], [2.4], 2.22, { ...silver, pitch: 1.56, bar: 0.06, rails: [0.37, 0.74, 1.11, 1.48, 1.85] });
for (let i = 0; i < 5; i++) { const x = -305.2 + i * 1.56; if (i) slabs.push(quad(AVENUE, [x - 0.1, x + 0.1], 0.17, 2.4, 2.22, "bakerMetal")); slabs.push(quad(AVENUE, [x + 1.1, x + 1.15], 0.15, 2.4, 2.22, "bakerMetal")); }
glazing(AVENUE, [-308.85, -306.4], [2.3], 2.75, { ...silver, pitch: 1.2, rails: [2.1], bar: 0.12 });
for (const x of [[-286.2, -282.9], [-281.4, -278.2], [-276.9, -273.8]] as Span[]) { slabs.push(quad(AVENUE, [x[0] - 0.14, x[1] + 0.14], 0.03, 2.05, 3.05, "bakerMetal")); glazing(AVENUE, x, [2.2], 2.8, { ...silver, pitch: 0.65, rails: [0.56, 1.12, 1.68, 2.24] }); }
for (const x of [-310, -305.9, -301.5, -297.2, -282.1, -277.5]) slabs.push(onWall(AVENUE, [x - 0.17, x + 0.17], [0, 0.35], 5.15, 0.32, { tone: "bakerMetal" }));
const ave = { axis: "u", u: -468.78, flip: true, bg: "transparent" } as const;
signs.push({ ...ave, w: -308.5, y0: 5.65, width: 2.1, height: 0.62, text: "Salons by", fg: "#4b4a48", fontScale: 1.15 }, { ...ave, w: -307.1, y0: 5.6, width: 0.72, height: 0.72, text: "jc", bg: "#ecc531", fg: "#2f2e2b", fontScale: 1.2 }, { ...ave, w: -308.15, y0: 4.52, width: 0.8, height: 0.42, text: "100", fg: "#f1f3f4" }); // Street View shows "ons by jc", the pole hides the start: the Salons by JC chain
slabs.push(quad(AVENUE, [-310.4, -296], 0.02, 6.2, 0.05, "infinityJoint"));
// Entry portal: a taller white panel, steel fins, canopy with a glass light.
slabs.push(onWall(AVENUE, [-296, -287.5], [0, 0.35], -0.5, 8.3, { tone: "infinityStucco" }), quad(AVENUE, [-296, -287.5], 0.38, 6.35, 0.05, "infinityJoint"), quad(AVENUE, [-296, -294.4], 0.38, 4.2, 0.05, "infinityJoint"));
slabs.push(quad(AVENUE, [-293.2, -289.4], 0.4, 1.7, 2.9, "garlandInside")); glazing(AVENUE, [-292.9, -289.7], [1.95], 2.6, { ...silver, pitch: 1.07, rails: [2], bar: 0.11 }, 0.42);
for (const x of [[-294.45, -293.75], [-288.85, -288.15]] as Span[]) slabs.push(onWall(AVENUE, x, [0.3, 2.1], -0.3, 5, { tone: "garlandMetal" }));
for (const x of [-293.35, -289.3]) slabs.push(onWall(AVENUE, [x - 0.12, x + 0.12], [0.3, 1.2], -0.3, 5, { tone: "bakerMetal" }));
slabs.push(onWall(AVENUE, [-294.5, -288.1], [0.3, 1.3], 4.7, 0.95, { tone: "garlandMetal" }), onWall(AVENUE, [-294.6, -293], [1.2, 3.7], 4.3, 0.4, { tone: "garlandMetal" }), onWall(AVENUE, [-289.6, -288], [1.2, 3.7], 4.3, 0.4, { tone: "garlandMetal" }), onWall(AVENUE, [-293, -289.6], [3.1, 3.7], 4.3, 0.4, { tone: "garlandMetal" }), onWall(AVENUE, [-293, -289.6], [1.3, 3.1], 4.52, 0.06, { tone: "garlandCurtainSky" }));
const lid = onWall(AVENUE, [-294.6, -288], [0.35, 3.7], 0, 0, {}); ramps.push({ u: lid.u, w: lid.w, y: [4.29, 4.29], canopyThickness: 0.02, paleSoffit: true, tone: "garlandMetal" });
// South-east corner: four grid windows in a slightly proud base.
const SHOP: Wall = { axis: "w", at: -273.05, out: 1 }; part([-468.6, -448.6], [-273.4, -273.05], -0.5, 6.95);
for (const x of [[-467.2, -464], [-463.1, -459.9], [-458.4, -455.2], [-453.9, -450.7]] as Span[]) { slabs.push(quad(SHOP, [x[0] - 0.12, x[1] + 0.12], 0.03, 2.9, 2.15, "bakerWhite")); glazing(SHOP, x, [3.02], 1.92, { glass: ["mint", "teal", "mint", "mint"], frame: "silver", pitch: 0.64, rails: [0.96], calm: 0.6 }); }
for (const x of [-463.5, -459.1, -454.5]) slabs.push(onWall(SHOP, [x - 0.17, x + 0.17], [0, 0.3], 5.3, 0.3, { tone: "bakerMetal" }));

export const TWENTY_FIFTH_TOWER: Massing = {
  grid: 58.7, baseH: 0, volumes, ramps: [...ramps, ...TOWER_SITE.ramps], wallBands, panelWalls, ...TOWER_SITE.rest, signs: [...signs, ...TOWER_SITE.signs],
  slabs: [...slabs, ...TOWER_SITE.slabs], tubes: [...tubes, ...TOWER_SITE.tubes], beams: [...beams, ...TOWER_SITE.beams], fences: [...fences, ...TOWER_SITE.fences],
};
