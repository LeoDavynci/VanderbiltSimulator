// Chemistry east front, the terrace behind it, and the faces of Molecular Biology and MRB III that close it off (IMG_5733).
// All parts use the Stevenson grid (u north, w east) and the complex datum, including the far end of the walk.
// Positions were measured by matching eight frames (00:44 to 00:59) to the 3.05 m columns of Molecular Biology, good to about half a metre.
import type { Boulder, Fence, FittedBeam, FittedDoor, FittedSign, Pavement, PavingCourse, Ramp, Slab, SlabTone, Stair, Tube, Volume } from "./buildingSpecs";
import { onWall, pane, quad, type Wall } from "./garlandKit";

type Span = [number, number];
const around = (c: number, r: number): Span => [c - r, c + r];
const block = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): Slab => ({ u, w, y0, h, tone });
const tube = (from: Tube["from"], to: Tube["to"], radius: number, tone: SlabTone): Tube => ({ from, to, radius, tone });
const beam = (from: FittedBeam["from"], to: FittedBeam["to"], width: number, tone: SlabTone, depth = width): FittedBeam => ({ from, to, width, depth, tone });
const stations = (a: number, b: number, count: number) => Array.from({ length: count + 1 }, (_, i) => a + (b - a) * i / count);
const DECK = 1.5;

// Both sides of the through lobby use the same narrow pulls, automatic door decals and metal kick plates.
// Only the pair nearest the Lecture Hall on the west side has the automatic opener.
export function chemistryHardware(entries: FittedDoor[]) {
  const slabs: Slab[] = [], tubes: Tube[] = [], signs: FittedSign[] = [];
  for (const { u, w, y, flip } of entries) {
    const wall: Wall = { axis: "w", at: w, out: flip ? -1 : 1 };
    const front = (d: number) => w + d * wall.out;
    const automatic = !flip || u === Math.max(...entries.filter((door) => door.flip).map((door) => door.u));
    slabs.push(
      onWall(wall, around(u, 0.9), [0.1, 0.16], y - 0.01, 0.24, { tone: "stvBlind" }),
      onWall(wall, around(u, 0.84), [0.17, 1.05], y - 0.065, 0.045, { tone: "bakerDark", facadeGrade: true }),
    );
    for (const s of [-1, 1]) {
      const x = u + s * 0.105;
      tubes.push(tube([x, front(0.25), y + 0.81], [x, front(0.25), y + 1.19], 0.019, "slate"));
      for (const h of [0.83, 1.17]) tubes.push(tube([x, front(0.11), y + h], [x, front(0.25), y + h], 0.018, "slate"));
      if (!automatic) continue;
      const c = u + s * 0.46;
      tubes.push(tube([c, front(0.125), y + 1.38], [c, front(0.145), y + 1.38], 0.108, "recYellow"));
      slabs.push(quad(wall, around(c, 0.107), 0.157, y + 1.35, 0.06, "iron"), quad(wall, around(c, 0.1), 0.15, y + 1.21, 0.07, "signBlue"));
      signs.push({ u: u + s * 1.28, w: front(0.17), y0: y + 0.99, width: 0.29, height: 0.29, axis: "w", flip,
        text: "♿︎", bg: "#16659a", fg: "#f2f4f4", fontScale: 1.25 });
    }
  }
  return { slabs, tubes, signs };
}

// Slatted benches with bent steel arms. The seat is a single sit target with fine shadow joints on the surface.
// Turn 0 faces south, 90 west, 180 north and 270 east.
const seats: [number, number, number][] = [
  [-360.95, 162.05, 0], [-360.95, 164.85, 0], [-360.95, 167.65, 0], [-362.8, 170.75, 90],
  [-364.95, 160.35, 270], [-367.4, 163.4, 270], [-368.2, 165.95, 180],
];
const bench = ([u, w, turn]: [number, number, number]) => {
  const angle = turn * Math.PI / 180, c = Math.round(Math.cos(angle)), s = Math.round(Math.sin(angle));
  const at = (across: number, along: number, height: number): FittedBeam["from"] =>
    [u + across * c - along * s, w + along * c + across * s, DECK + height];
  const part = (across: number, y: number, width: number, h: number, tone: SlabTone, along = 0, length = 1.94): Slab => {
    const [a, b] = at(across, along, y);
    return { ...block(around(a, width / 2), around(b, length / 2), DECK + y, h, tone), turn };
  };
  const slabs: Slab[] = [
    { ...part(0, 0.39, 0.425, 0.05, "stvBlind"), sit: { face: "-u", height: 0.46 } },
    ...[0, 1, 2, 3].map(i => part(0.21 + i * 0.02, 0.47 + i * 0.112, 0.023, 0.076, "stvBlind")),
  ];
  const beams = [-0.12, 0, 0.12].map(x => beam(at(x, -0.96, 0.463), at(x, 0.96, 0.463), 0.009, "slate"));
  for (const edge of [-0.91, 0.91]) {
    slabs.push(part(0, 0, 0.06, 0.39, "iron", edge, 0.046), part(0, 0.32, 0.43, 0.054, "iron", edge, 0.046));
    const arc: Span[] = [[0.3, 0.93], [0.23, 0.41], [-0.22, 0.4], [-0.24, 0.52], [-0.2, 0.59], [-0.12, 0.65], [0.23, 0.69]];
    arc.slice(1).forEach(([a, y], i) => beams.push(beam(at(arc[i]![0], edge, arc[i]![1]), at(a, edge, y), 0.03, "iron")));
  }
  return { beams, slabs };
};
const benches = seats.map(bench);
const lamp = (u: number, w: number): Tube[] => [
  tube([u, w, DECK - 0.1], [u, w, DECK + 0.07], 0.2, "iron"),
  tube([u, w, DECK - 0.1], [u, w, DECK + 3.72], 0.085, "iron"),
  { ...tube([u, w, DECK + 3.55], [u, w, DECK + 3.8], 0.085, "iron"), endRadius: 0.2 },
  tube([u, w, DECK + 3.8], [u, w, DECK + 3.87], 0.42, "iron"),
  { ...tube([u, w, DECK + 3.87], [u, w, DECK + 3.99], 0.42, "iron"), endRadius: 0.2 },
];
// Two dark steel bins side by side. The hoppers face the brick, the western one is for recycling.
const bin = (w: number, recycling: boolean): Slab[] => [
  block([-361.12, -360.4], around(w, 0.315), 1.5, 1.2, "bakerDark"),
  block([-361.06, -360.44], around(w, 0.3), 2.7, 0.07, "bakerDark"),
  block([-361.145, -361.1], around(w, 0.26), 2.26, 0.34, recycling ? "signBlue" : "slate"),
  ...(recycling ? [block([-361.16, -361.12], around(w, 0.075), 2.34, 0.16, "iron")] : [block([-361.21, -361.12], around(w, 0.2), 2.47, 0.045, "stvBlind")]),
  block([-361.15, -361.1], [w + 0.17, w + 0.25], 2.02, 0.1, "iron"),
  block([-361.2, -361.1], around(w, 0.24), 1.6, 0.06, recycling ? "iron" : "stvBlind"),
];

// Tan fieldstones: a spill in the corner between the walk and the bins, then loose stones along the south handrail.
const spin = (i: number, k: number) => (i * k) % 1;
export const COURT_ROCKS = [
  ...Array.from({ length: 42 }, (_, i): Boulder => {
    const t = spin(i, 0.7549), across = spin(i, 0.5698) * (2.1 - t * 0.9), r = 0.17 + spin(i, 0.733) * 0.2;
    return { u: -360.3 + across, w: 157.98 + t * 1.3, size: [r, r * 0.72, r * 0.8], kind: "sandstone", seed: 500 + i, turn: (i * 47) % 180 };
  }),
  ...Array.from({ length: 27 }, (_, i): Boulder => {
    const r = 0.17 + spin(i, 0.733) * 0.2;
    return { u: -364.5 - spin(i, 0.618) * 9.4, w: 158.12 + spin(i, 0.271) * 1.25, size: [r, r * 0.6, r * 0.78], kind: "sandstone", seed: 560 + i, turn: (i * 31) % 180 };
  }),
];

// The brick runs from the Chemistry walk between the bins and the first bench, then narrows to the MRB steps.
const southEdge: Span[] = [[-363.7, 157.8], [-363.75, 159.5], [-366.3, 160.6], [-368.6, 164.7], [-369.4, 168.4], [-369.5, 170.8], [-370.7, 172.8], [-373.4, 175.75]];
const lawnEdge: Span[] = [[-360.7, 171.2], [-365.4, 171.2], [-367.4, 172.7], [-369.4, 174.9], [-371.7, 178.3]];
const COURT_S = -386.85; // face of Medical Center North
const terrace: Span[] = [[-360.45, 157.8], [-360.7, 159.1], ...lawnEdge, [-375, 181.9], [-379.1, 182.3], [-379.1, 189], [COURT_S, 189], [COURT_S, 175.75], ...[...southEdge].reverse()];
const northBed: Span[] = [[-360.45, 157.8], [-352.9, 157.8], [-352.9, 161.3], [-357.8, 161.3], [-357.8, 171.2], [-360.7, 171.2], [-360.7, 159.1]];
const southBed: Span[] = [...southEdge, [-380.6, 175.75], [-380.6, 157.8]];
const lawn: Span[] = [[-357.8, 171.2], ...lawnEdge, [-370.45, 179.8], [-370.45, 180.5], [-357.8, 180.5]];
export const COURT_PAVING: Pavement[] = [
  { points: terrace, y: DECK, tone: "redBrick" },
  { points: northBed, y: DECK, tone: "leafLitter" }, { points: southBed, y: DECK, tone: "leafLitter" },
  { points: lawn, y: 1.45, tone: "lawn", foundation: true }, { points: lawn, y: 1.47, tone: "sedgeLawn" },
  { points: [[-380.6, 157.8], [-380.6, 175.75], [COURT_S, 175.75], [COURT_S, 157.8]], y: DECK, tone: "paving" },
  { points: [[-371.7, 178.3], [-370.45, 179.8], [-370.45, 189.2], [-379.1, 189.2], [-379.1, 182.3], [-375, 181.9]], y: DECK, tone: "paving" },
];
// Real size bricks with their long side along the walk.
export const COURT_COURSES: PavingCourse[] = [{ points: terrace, bond: "plazaBrick", y: DECK }];

// The library court starts 4.4 m north of where the aerial drawing put it: its railing corner is at u -357.8, w 161.3 in the frames.
export const COURT_RAIL: Fence = { points: [[-357.75, 181], [-357.75, 161.35], [-352.65, 161.35]], y: 1.6, height: 1.05, pitch: 0.17 };

// SC7-300C1-D1 is opposite the northern west pair on the level 3 sheet. Glazing sits a metre
// behind the neighbouring strip windows, with the lift core visible between the two aisle openings.
export const EAST_EXIT: FittedDoor = {
  name: "Chemistry Building", u: -362.35, w: 153.3, y: 1.76, width: 1.8, height: 2.6,
  axis: "w", glazed: true, storefront: "double", visual: false,
};
const lobby: Wall = { axis: "w", at: EAST_EXIT.w, out: 1 };
const piers = [-372.5, -360.3];
const PIER_W = 154.04;
const sill = EAST_EXIT.y;
const glazing: Span = [-372, -360.45];
const jamb = EAST_EXIT.u - EAST_EXIT.width / 2;
const head = 4.1;
const octagon = (u: number, r: number, y0: number, top: number, look: Partial<Volume>): Volume => ({
  u: around(u, r), w: around(PIER_W, r), y0, eave: top, ...look, roof: "flat",
  outline: Array.from({ length: 8 }, (_, i) => {
    const t = (i + 0.5) * Math.PI / 4;
    return [u + r * Math.cos(t), PIER_W + r * Math.sin(t)];
  }),
});
// Fine dark brick on a stone foot, a cast collar that flares out (EAST_TUBES) and an eight sided stone head.
export const EAST_PIERS = piers.flatMap((u) => [
  octagon(u, 0.98, 1.1, 2, { solidWall: "stvPrecast" }), octagon(u, 0.93, 2, 4.95, { facade: "brick_warren" }),
  octagon(u, 1.08, 5.42, 6.95, { solidWall: "stvPrecast" }),
]);
const collars = piers.map((u): Tube => ({ ...tube([u, PIER_W, 4.93], [u, PIER_W, 5.45], 0.93, "stvPrecast"), endRadius: 1.1 }));

// A cut-stone leaf medallion faces the court and another faces inward on each return.
export const leafSprig = (u: number, angle: number, w = 154.04, y = 5.96, size = 1): FittedBeam[] => {
  const point = (x: number, z: number, lift: number): FittedBeam["from"] =>
    [u + x * Math.cos(angle) + (0.97 + lift) * Math.sin(angle), w - x * Math.sin(angle) + (0.97 + lift) * Math.cos(angle), y + z];
  return stations(0, Math.PI * 2, 8).slice(1).flatMap(t => {
    const edge = (r: number, da: number) => point(Math.cos(t + da) * r * size, Math.sin(t + da) * r * size, r * 0.18);
    // A leaf: its rib, a lobe on either side and a fainter one toward the next leaf.
    return [beam(edge(0.06, 0.2), edge(0.26, 0.1), 0.072 * size, "stvAggregate", 0.052),
      beam(edge(0.13, 0.12), edge(0.21, 0.42), 0.055 * size, "stvAggregate", 0.045), beam(edge(0.17, 0.1), edge(0.24, -0.16), 0.05 * size, "stvAggregate", 0.045),
      beam(edge(0.15, -0.18), edge(0.26, 0.1), 0.04, "limestone", 0.035)];
  });
};
const leafStones = piers.flatMap((u, i) => [0, (i ? -1 : 1) * Math.PI / 4].flatMap(a => leafSprig(u, a, PIER_W + 0.13, 6.24, 1.5)));
const post = (u: number, y0: number, h: number, half = 0.03) => onWall(lobby, around(u, half), [0.07, 0.16], y0, h, { tone: "stvBlind" });
const reveals: Slab[] = [
  // A shallow continuation of the actual lobby behind the glass: the ashlar lift core, the display case and the light from
  // the west side. The playable interior loads on its own, so the player still meets a closed door at the exterior wall.
  block([-372.5, -360.3], [149, 153.42], 1.28, 0.45, "stvAshlar"),
  block([-372.5, -360.3], [149, 154.55], 6.3, 0.45, "stvPrecast"),
  quad({ ...lobby, at: 149 }, [-372.4, -360.4], 0.02, 1.73, 4.6, "zerfossGlass"),
  quad({ ...lobby, at: 149 }, [-371.6, -369.2], 0.05, 1.9, 2.5, "zerfossPrecastDeep"),
  ...[[-362.9, -362.4], [-362.25, -361.75]].map((span) => quad({ ...lobby, at: 149 }, span as Span, 0.05, 1.85, 2.2, "stvBlind")), // the west doors at the far end
  block([-367.86, -363.76], [149, 151.74], 1.74, 4.55, "stvAshlar"),
  ...[2.35, 2.95, 3.55, 4.15, 4.75, 5.35].map(y => quad({ ...lobby, at: 151.74 }, [-367.86, -363.76], 0.01, y, 0.014, "stvAggregate")),
  quad({ ...lobby, at: 151.96 }, [-367.84, -363.76], 0.02, 5.72, 0.5, "garlandGlow"), quad({ ...lobby, at: 151.96 }, [-367.84, -366.5], 0.02, 1.95, 3.77, "garlandGlow"),
  block([-367.78, -363.84], [151.74, 151.82], 1.75, 0.18, "door"),
  block([-363.13, -361.55], [149, 153.38], 1.73, 0.015, "stadiumCharcoal"),
  ...[-371.72, -367, -364.84, -361.45].map(u => block(around(u, 0.065), [149.2, 153.04], 6.2, 0.08, "festoon")),
  ...[-367.7, -363.9].map(u => block(around(u, 0.16), [151.7, 151.96], 1.75, 4.52, "stvPrecast")),
  block([-371.97, -369.34], [151.66, 151.87], 2.68, 1.43, "garlandOak"),
  quad({ ...lobby, at: 151.87 }, [-371.88, -369.43], 0.01, 2.76, 1.27, "stvBlind"),
  ...[0, 1, 2, 3].map(i => quad({ ...lobby, at: 151.87 }, around(-371.51 + i * 0.62, 0.22), 0.021, 2.99, 0.68, i % 2 ? "recMullion" : "stvSage")),
];
const clearGlass = (span: Span, y0: number, h: number) => pane(lobby, span, 0.115, y0, h, "adeliciaGlass", 0.1, 0.88);

// The storeys over the lobby and either side of it. The wall itself is the brick block at w 154.6 in fitStevenson.ts, so the deep
// window reveals come from how far the precast stands out in front of it.
const FRONT: Wall = { axis: "w", at: 154.6, out: 1 }, GROUND: Wall = { axis: "w", at: 154.3, out: 1 };
const stone = (along: Span, depth: number, y0: number, h: number, tone: SlabTone = "stvPrecast"): Slab => onWall(FRONT, along, [-0.05, depth], y0, h, { tone });
const seam = (u: number, depth: number, y0: number, h: number): Slab => quad(FRONT, around(u, 0.009), depth + 0.014, y0, h, "stvAggregate");
/** Two course precast band. The upper course stands out a little over the lower one. */
const band = (along: Span, y: number, mid: number, top: number): Slab[] => [
  stone(along, 0.3, y, mid - y), stone(along, 0.34, mid, top - mid),
  quad(FRONT, along, 0.365, mid + 0.02, 0.02, "stvAggregate"),
  ...stations(...along, Math.max(1, Math.round((along[1] - along[0]) / 2))).slice(1, -1).flatMap(u => [seam(u, 0.3, y, mid - y), seam(u, 0.34, mid, top - mid)]),
];
/** One glazed opening: pane, frame, a low light, a transom and, on request, a drawn blind. */
const light = (c: number, half: number, y: number, h: number, blind: number): Slab[] => [
  quad(FRONT, around(c, half), 0.02, y, h, "towerGlass"),
  ...(blind ? [quad(FRONT, around(c, half - 0.03), 0.035, y + h * (1 - blind), h * blind, "stvBlind")] : []),
  pane(FRONT, around(c, half), 0.055, y, h, "garlandGlass", 0.3, 0.6),
  ...[c - half, c + half].map(u => onWall(FRONT, around(u, 0.04), [0, 0.11], y, h, { tone: "stvBlind" })),
  ...[0, 0.5, h - 0.86, h - 0.06].map(d => onWall(FRONT, around(c, half), [0, 0.1], y + d, 0.06, { tone: "stvBlind" })),
];
const SILL = 8.4, STOREY = 5, GLASS_H = 3.05;
const lobbyBays = [-369.2, -365.85, -362.5];
const lobbyFront: Slab[] = [
  ...band([-371.6, -361.05], 6.22, 6.72, 7.5),
  // Lit soffit panels between the glass and the header.
  block([-371.55, -361.2], [153.44, 154.86], 6.17, 0.04, "festoon"),
  ...[0, 1, 2, 3].flatMap(k => {
    const y = SILL + k * STOREY, below = k ? y - (STOREY - GLASS_H) : 7.5;
    return [
      stone([-370.8, -361.05], 0.22, below, y - below), stone([-370.8, -361.05], 0.33, y - 0.09, 0.09),
      ...(k ? [stone([-370.8, -361.05], 0.36, below, 0.62), quad(FRONT, [-370.8, -361.05], 0.24, below + 0.64, 0.05, "zerfossPrecastDeep")] : []),
      ...lobbyBays.flatMap((c, i) => [
        ...[-1, 1].flatMap(s => light(c + s * 0.71, 0.55, y, GLASS_H, (i + k + (s > 0 ? 1 : 0)) % 3 ? 0 : 0.45)),
        onWall(FRONT, around(c, 0.15), [0, 0.15], y, GLASS_H, { tone: "stvBlind" }),
      ]),
    ];
  }),
  ...[-367.53, -364.17].map(u => stone(around(u, 0.27), 0.42, 7.52, 20.48)),
  ...[[-370.8, -370.45], [-361.25, -361.05]].map(span => stone(span as Span, 0.42, 7.52, 20.48)),
  stone([-370.8, -361.05], 0.4, 26.5, 1.5),
];
/** A pair of windows in a precast panel with a projecting mullion, then three brick storeys of single windows. */
const sideBay = (c: number, seed: number): Slab[] => [0, 1, 2, 3].flatMap((k): Slab[] => {
  const y = SILL + k * STOREY, half = k ? 0.86 : 0.98;
  return [
    ...(k ? [] : [stone(around(c, 2.45), 0.14, 7.95, 0.45), stone(around(c, 0.27), 0.42, 7.95, 3.75), ...[-2.33, 2.33].map(d => stone(around(c + d, 0.12), 0.3, 7.95, 3.75))]),
    ...[-1, 1].flatMap(s => {
      const u = c + s * (k ? 1.4 : 1.24), span = around(u, half + 0.05);
      return [
        ...light(u, half, y, GLASS_H, [0.95, 0.8, 0.95, 0.55][(seed + k * 2 + (s > 0 ? 1 : 0)) % 4]!),
        onWall(FRONT, around(u, 0.025), [0, 0.09], y, GLASS_H - 0.8, { tone: "stvBlind" }),
        onWall(FRONT, span, [0, 0.42], y + GLASS_H - 0.86, 0.09, { tone: "white" }),
        onWall(FRONT, span, [0, 0.36], y + GLASS_H, 0.12, { tone: "white" }),
        stone(span, 0.2, y - 0.1, 0.1), stone(span, 0.12, y + GLASS_H + 0.12, 0.2),
      ];
    }),
  ];
});
// Ground storey north of the lobby: offices behind drawn blinds, a white panel strip under them and a white shade over them.
const northLines = [-353.9, -348.9, -343.9, -338.9];
const officeBays: Span[] = [[-359.3, -354.32], [-353.48, -349.32], [-348.48, -344.32], [-343.48, -339.32], [-338.48, -334.6]];
const officeBay = ([a, b]: Span): Slab[] => {
  const c = (a + b) / 2, posts = [a + 0.03, c - 1.75, c, c + 1.75, b - 0.03];
  const at = (span: Span, depth: number, y0: number, h: number, tone: SlabTone) => onWall(GROUND, span, [-0.02, depth], y0, h, { tone });
  return [
    at([a, b], 0.3, 1.3, 0.62, "stvPrecast"), at([a, b], 0.05, 1.92, 0.63, "white"),
    quad(GROUND, [a, b], 0.03, 2.55, 2.42, "garlandShade"), pane(GROUND, [a, b], 0.075, 2.55, 2.42, "adeliciaGlass", 0.14, 0.75),
    quad(GROUND, [a, b], 0.03, 5.62, 0.92, "stadiumCharcoal"), quad(GROUND, [a, b], 0.04, 6.02, 0.52, "garlandShade"), pane(GROUND, [a, b], 0.075, 5.62, 0.92, "adeliciaGlass", 0.2, 0.7),
    ...posts.flatMap((u, i) => [at(around(u, i === 2 ? 0.07 : 0.03), 0.13, 1.92, 3.05, "stvBlind"), at(around(u, 0.03), 0.13, 5.6, 0.95, "stvBlind")]),
    ...[1.92, 2.52, 4.14, 4.9].map(y => at([a, b], 0.12, y, 0.055, "stvBlind")),
    at([a, b], 0.62, 5.14, 0.42, "white"), at([a, b], 0.4, 4.96, 0.2, "white"), at([a, b], 0.68, 5.56, 0.06, "stvBlind"),
    quad(GROUND, around(c, 0.012), 0.645, 5.15, 0.4, "slate"),
  ];
};
const sideFronts: Slab[] = [
  ...band([-359.35, -333.75], 6.55, 7.1, 7.95), ...band([-389, -373.4], 6.55, 7.1, 7.95),
  ...officeBays.flatMap(officeBay),
  ...northLines.flatMap(u => [
    onWall(GROUND, around(u, 0.42), [0, 0.74], 1.9, 4.66, { tone: "stvPrecast" }), onWall(GROUND, around(u, 0.48), [0, 0.8], 0.9, 1, { tone: "stvPrecast" }),
  ]),
  ...[-356.8, -351.4, -346.4, -341.4, -336.5, -376.3, -381.4, -386.4].flatMap(sideBay),
];

export const EAST_LOBBY: Slab[] = [
  ...reveals,
  clearGlass([glazing[0], jamb], 2.08, 4.2), clearGlass([jamb + 1.8, glazing[1]], 2.08, 4.2), clearGlass([jamb, jamb + 1.8], sill, 6.28 - sill),
  ...[glazing[0], -370.85, -369.45, -368.06, -367.42, -365.95, -364.48, -363.87, jamb + 2.33, glazing[1]].map(u => post(u, 2.05, 4.23)),
  ...[jamb, jamb + 1.8].map(u => post(u, sill, head - sill, 0.042)), ...[jamb, jamb + 1.8].map(u => post(u, head, 6.28 - head)),
  post(EAST_EXIT.u, sill, 6.28 - sill, 0.028),
  // Aluminium stiles and rails of the two leaves.
  ...[jamb + 0.09, EAST_EXIT.u - 0.075, EAST_EXIT.u + 0.075, jamb + 1.71].map(u => post(u, sill, head - sill, 0.045)),
  ...[[2.56, 0.07], [head - 0.12, 0.1]].map(([y, h]) => onWall(lobby, around(EAST_EXIT.u, 0.88), [0.07, 0.15], y!, h!, { tone: "stvBlind" })),
  ...[2.6, head, 4.92, 6.24].flatMap(y => (y < head ? [[glazing[0], jamb], [jamb + 1.8, glazing[1]]] as Span[] : [glazing])
    .map(span => onWall(lobby, span, [0.08, 0.16], y, 0.055, { tone: "stvBlind" }))),
  ...([[glazing[0], jamb], [jamb + 1.8, glazing[1]]] as Span[]).map(span => onWall(lobby, span, [-0.08, 0.2], 1.4, 0.68, { tone: "stvPrecast" })),
  ...lobbyFront, ...sideFronts,
  // Stone heads of the two brick piers with a square medallion panel, and the brick shafts over them.
  ...piers.flatMap((u, i): Slab[] => [
    block(around(u, 0.52), [154.9, 155.13], 5.62, 1.24, "stvPrecast"),
    block(around(u, 1.13), [153.45, 155.16], 6.95, 0.96, "stvPrecast"),
    quad({ ...lobby, at: 155.16 }, around(u, 0.01), 0.014, 6.99, 0.9, "stvAggregate"),
    { ...block(i ? [-361.05, -359.1] : [-373.6, -370.8], [154.3, 155.12], 7.88, 20.3, "brick"), facade: "brick_warren" },
  ]),
  // Deeper soffit south of the second pier. A recessed stone wall, high window and a second doorway lead to the service stair.
  block([-389, -373.5], [152.48, 154.6], 6.37, 0.46, "stvPrecast"),
  ...[-378.2, -383.67].map(u => block(around(u, 0.47), [152.56, 154.85], 1, 5.67, "stvPrecast")),
  ...[-382.32, -380.0].map(u => block(around(u, 1.12), [152.5, 152.65], 1.85, 4.31, "stvGlass")),
  ...[-383.46, -382.29, -381.14, -379.99, -378.84].map(u => block(around(u, 0.018), [152.61, 152.7], 1.85, 4.31, "stvBlind")),
  ...[2.47, 4.06, 5.07].map(y => block([-383.46, -378.84], [152.64, 152.71], y, 0.03, "stvBlind")),
  block([-386.49, -384.45], [152.52, 152.64], 1.52, 2.72, "stvGlass"),
  block([-386.52, -384.43], [152.58, 153.01], 4.24, 0.15, "stvPrecast"),
  ...stations(-377.6, -373.3, 4).map(u => quad({ ...lobby, at: 152.58 }, around(u, 0.013), 0.026, 1.6, 4.7, "stvAggregate")),
];

// The apron fills the whole recess between the two piers and falls to the walk before it clears them, so it shows no side.
export const EAST_RAMP: Ramp = { u: [-371.62, -361.18], w: [153.36, 154.98], axis: "w", y: [1.752, 1.512], tone: "paving", foundation: true };

// The far end of the brick meets the MRB steps under the canopy. MRB's glass link stands at w 189.25 between Molecular Biology
// and its brick tower, with a floor every 4.06 m.
export const RESEARCH_STAIR: Stair = {
  u: -382.95, w: 189.1, axis: "w", flip: true, width: 7.4, y0: DECK, rise: 1.85, risers: 11, tread: 0.3, landing: 1.2,
  rails: true, bare: true, tone: "stvPrecast",
};
const mrb: Wall = { axis: "w", at: 189.18, out: -1 };
const link: Span = [-387.45, -374.15], main: Span = [-385.95, -374.3], end: Span = [-387.4, -386.05];
const LINK_FLOOR = 4.06, LINK_BASE = 7.46;
const onLink = (along: Span, out: number, y0: number, h: number, tone: SlabTone) => onWall(mrb, along, [0, out], y0, h, { tone });
const researchLink: Slab[] = [
  block(link, [189.19, 189.6], 5.7, 26, "stvBlind"),
  // Each storey, bottom to top: a teal strip, tall panes, a transom, low panes, then a jointed white spandrel.
  ...Array.from({ length: 6 }, (_, i): Slab[] => {
    const y = LINK_BASE + i * LINK_FLOOR, h = i === 5 ? 2.95 : 2.78;
    return [
      quad(mrb, main, 0.03, y, h, "slate"), quad(mrb, main, 0.045, y + 1.75, h - 1.75, "towerGlass"), pane(mrb, main, 0.07, y + 0.76, h - 0.76, "garlandGlass", 0.4, 0.5),
      quad(mrb, main, 0.08, y, 0.74, "villagePool"), pane(mrb, main, 0.1, y, 0.74, "adeliciaRoof", 0.34, 0.9),
      quad(mrb, end, 0.03, y, h, "olinGlass"), pane(mrb, end, 0.07, y, h, "garlandGlass", 0.3, 0.6), quad(mrb, end, 0.08, y, 0.6, "medTeal"),
      ...[-0.03, 0.72, 1.86, h - 0.05].map(d => quad(mrb, link, 0.13, y + d, 0.08, "white")),
      // White spandrel with two shadow joints and a slim ledge under the next floor.
      quad(mrb, link, 0.06, y + h, LINK_FLOOR - h, "white"), ...[0.4, 0.8].map(d => quad(mrb, link, 0.075, y + h + d, 0.025, "festoon")),
      onLink(link, 0.2, y + LINK_FLOOR - 0.14, 0.09, "white"),
      ...stations(main[0], main[1], 8).map(u => quad(mrb, around(u, 0.03), 0.14, y, h, "white")),
      ...[-382.3, -378.7, -386.02, link[0] + 0.05, link[1] - 0.05].map(u => onLink(around(u, 0.09), 0.17, y, h, "white")),
    ];
  }).flat(),
  block([-387.6, -374], [188.9, 189.5], 31.55, 0.3, "white"),
  // Lobby windows left of the canopy, over the wall of the ramp.
  quad(mrb, [-379, -374.3], 0.05, 4.2, 1.55, "olinGlass"), pane(mrb, [-379, -374.3], 0.08, 4.2, 1.55, "garlandGlass", 0.35, 0.2),
  ...stations(-379, -374.3, 3).map(u => onLink(around(u, 0.05), 0.13, 4.15, 1.65, "stvBlind")),
  block([-379.1, -374.15], [188.95, 189.3], 1.4, 2.8, "stvPrecast"), onLink([-379.1, -374.15], 0.2, 5.75, 0.35, "white"),
];
const canopy: Slab[] = [
  block([-386.8, -378.3], [184.6, 189.2], 7.14, 0.24, "stvPrecast"), block([-386.85, -378.2], [184.5, 184.72], 7.2, 0.27, "white"),
  block([-386.8, -379.1], [188.3, 189.2], 6.42, 0.74, "towerConcrete"),
  block([-386.8, -379.1], [189.08, 189.3], 3.3, 3.12, "olinGlass"),
  pane(mrb, [-386.8, -379.1], 0.13, 3.35, 3.05, "adeliciaGlass", 0.25, 0.3),
  ...[-386.7, -385.6, -384.65, -383.7, -382.75, -381.4, -380.2, -379.2].map(u => onLink(around(u, 0.045), 0.2, 3.35, 3.05, "stvBlind")),
  ...[3.35, 5.65, 6.35].map(y => onLink([-386.8, -379.1], 0.19, y, 0.07, "stvBlind")),
  ...[-383.8, -383.6].map(u => block(around(u, 0.02), [188.88, 188.95], 4.1, 0.9, "slate")),
];
// Ramp and planter walls north of the steps, and the short wall where the lawn ends.
const rampWalls: Slab[] = [
  block([-379.35, -371], [186.5, 186.8], 1.3, 2.75, "towerConcrete"), block([-379.4, -371], [186.45, 186.85], 4.05, 0.08, "stvPrecast"),
  block([-379.35, -379.1], [182.4, 189.2], 1.3, 1.0, "towerConcrete"),
  block([-379.35, -375], [182.25, 182.55], 1.3, 0.72, "towerConcrete"), block([-379.4, -374.95], [182.2, 182.6], 2.02, 0.09, "stvPrecast"),
  block([-379.1, -375], [182.55, 183.6], 1.4, 0.45, "mulch"),
  { ...block(around(-371.1, 0.95), around(179.05, 0.15), 1.3, 0.78, "towerConcrete"), turn: -50 },
];
// Kerb walls hold the south beds. Beyond them the ground drops to the service side, drawn level here.
const kerb = (u: Span, w: Span): Slab[] => [block(u, w, 1.2, 0.5, "towerConcrete"), block([u[0] - 0.02, u[1] + 0.02], [w[0] - 0.02, w[1] + 0.02], 1.7, 0.08, "stvPrecast")];
const bedWalls: Slab[] = [
  ...kerb([-380.6, -373.5], [175.6, 175.9]), ...kerb([-376.55, -376.25], [167, 175.6]), ...kerb([-376.55, -372.6], [166.85, 167.15]), ...kerb([-380.75, -380.45], [158.9, 175.6]),
  ...kerb([-379.6, -374.2], [157.95, 158.25]),
];

// Medical Center North shuts the south side with one long plain brick storey, a stone course and three small windows.
const south: Wall = { axis: "u", at: COURT_S - 0.06, out: 1 };
const southWall: Slab[] = [
  { ...block([-387.4, COURT_S], [161.15, 188.1], 0.2, 8.15, "brick"), facade: "brick_warren" },
  block([-387.45, COURT_S + 0.06], [161.1, 188.1], 8.35, 0.16, "bakerDark"), block([-387.3, COURT_S + 0.08], [161.15, 188.1], 3.5, 0.14, "stvAggregate"),
  ...([[182.9, 0.45, 5], [175.8, 0.45, 5], [171.95, 0.5, 4.95]] as const).flatMap(([w, half, y]): Slab[] => [
    onWall(south, around(w, half + 0.06), [0, 0.12], y - 0.1, 2.2, { tone: "stvAggregate" }), quad(south, around(w, half), 0.14, y, 2, "olinGlass"), quad(south, around(w, 0.025), 0.16, y, 2, "slate"),
  ]),
  ...Array.from({ length: 9 }, (_, i) => quad(south, [174.5, 176.4], 0.09 + (i % 2) * 0.03, 1.75 + i * 0.16, 0.15, i % 2 ? "towerConcrete" : "slate")), // louvre
];
// The brick tower of MRB beyond the link: two white framed windows a floor.
const tower: Wall = { axis: "w", at: 187.62, out: -1 };
const towerFace: Slab[] = [
  { ...block([-402.6, -387.45], [187.62, 188.4], 8.2, 23.6, "brick"), facade: "brick_stevenson_plain" },
  block([-402.7, -387.4], [187.55, 188.4], 31.8, 0.35, "limestone"),
  ...[0, 1, 2, 3, 4, 5].flatMap(i => [-399.9, -395.3].flatMap((u): Slab[] => {
    const y = 9.35 + i * LINK_FLOOR;
    return [
      onWall(tower, around(u, 0.92), [0, 0.1], y - 0.1, 1.95, { tone: "white" }), quad(tower, around(u, 0.82), 0.115, y, 1.75, "stvBlind"),
      pane(tower, around(u, 0.82), 0.14, y, 1.75, "garlandGlass", 0.35, 0.25), quad(tower, around(u, 0.82), 0.16, y + 0.82, 0.06, "white"),
    ];
  })),
];

const rail = (a: number, b: number, w: number, n: number): Tube[] => [
  tube([a, w, 2.42], [b, w, 2.42], 0.028, "iron"),
  ...stations(a, b, n).map(u => tube([u, w, 1.45], [u, w, 2.42], 0.024, "iron")),
];
export const COURT_TUBES: Tube[] = [
  ...collars, ...lamp(-359.1, 170.25), ...lamp(-369.35, 158.35),
  ...rail(-377.9, -363.95, 157.87, 9),
  ...rail(-378.7, -375.1, 183.75, 3),
  // Four pairs of handrails on the MRB steps.
  ...[-385.6, -383.8, -382.1, -380.3].flatMap(u => [
    tube([u, 184.75, 2.45], [u, 187.95, 4.25], 0.026, "iron"), tube([u, 187.95, 4.25], [u, 188.3, 4.25], 0.026, "iron"),
    tube([u, 188.3, 3.35], [u, 188.3, 4.25], 0.024, "iron"), tube([u, 184.75, 1.49], [u, 184.75, 2.46], 0.024, "iron"),
  ]),
  // Rail along the drop to the service side.
  tube([-380.6, 158.9, 2.6], [-380.6, 175.6, 2.6], 0.026, "iron"), ...stations(158.9, 175.6, 10).map(w => tube([-380.6, w, 1.7], [-380.6, w, 2.6], 0.02, "iron")),
];

export const COURT_SLABS: Slab[] = [
  ...benches.flatMap(b => b.slabs), ...bin(159.45, true), ...bin(160.1, false),
  ...researchLink, ...canopy, ...rampWalls, ...bedWalls, ...southWall, ...towerFace,
  // Pale kerb under the library railing, no wider than the posts.
  block([-357.9, -357.62], [161.2, 180.5], 1.3, 0.26, "stvAggregate"), block([-357.9, -352.65], [161.2, 161.5], 1.3, 0.26, "stvAggregate"),
  // Small blue notice on the south edge.
  block([-368.98, -368.94], [164.15, 164.2], 1.5, 0.95, "iron"),
];
export const COURT_BEAMS = [...benches.flatMap(b => b.beams), ...leafStones];
export const COURT_SIGNS: FittedSign[] = [
  { u: EAST_EXIT.u, w: 153.5, axis: "w", y0: head + 0.08, width: 2.3, height: 0.3, text: "CHEMISTRY BUILDING", bg: "transparent", fg: "#fcfcf9" },
  { u: -375.52, w: 152.63, axis: "w", y0: 3.18, width: 0.52, height: 0.24, text: "FIRE LANE", bg: "#8d1420", fg: "#fcfcf9" },
  { u: -368.9, w: 164.18, axis: "u", y0: 1.72, width: 0.5, height: 0.72, text: "NO SMOKING", subtitle: "AREA", bg: "#1d5796", fg: "#f2f4f4" },
];

// Court face of Molecular Biology in its own datum, 3.30 m lower than Chemistry. The columns stand 3.055 m apart from the south
// end. Three rows of strip windows 3.5 m apart run between two concrete courses, and where a bay has no window the brick just goes on.
// The top beam ends at 21.5 m in the frames (lidar 21.7), with a glasshouse behind it.
const MB: Wall = { axis: "w", at: 180.6, out: -1 };
const MB_BAY = 3.055, MB_SOUTH = -369.3, MB_TOP = 18.4, MB_BEAM = 20.75;
const column = (k: number) => MB_SOUTH + MB_BAY * k;
const MB_ENDS: Span = [-370.72, -312.88];
const mb = (along: Span, depth: Span, y0: number, h: number, tone: SlabTone) => onWall(MB, along, depth, y0, h, { tone });
export const BIOLOGY_SCREEN: Slab[] = [
  ...Array.from({ length: 19 }, (_, k): Slab[] => {
    const u = column(k);
    return [
      mb(around(u, 0.16), [-0.1, 0.24], 5.5, MB_BEAM - 5.5, "towerConcrete"),
      ...(k > 3 ? [] : [mb(around(u, 0.15), [-0.5, 0], MB_TOP, MB_BEAM - MB_TOP, "towerConcrete")]),
      // Rounded corners where the open top storey meets its beam.
      ...[0.52, 0.36, 0.25].map((half, i) => mb(around(u, half), [-0.45, 0.23], MB_BEAM - 0.14 * (i + 1), 0.15, "towerConcrete")),
      ...[8.75, 12.25, 15.75].flatMap(y => [0, 0.16].map(d => quad(MB, around(u, 0.165), 0.25, y + d, 0.03, "stadiumCharcoal"))),
    ];
  }).flat(),
  ...[7.62, 11.12, 14.66].flatMap((y, row): Slab[] => [
    mb(MB_ENDS, [0, 0.13], y + 0.84, 0.11, "towerConcrete"), mb(MB_ENDS, [0, 0.13], y - 0.13, 0.12, "towerConcrete"),
    ...Array.from({ length: 18 }, (_, k): Slab[] => {
      if (!row && [3, 4, 5, 9].includes(k)) return [];
      const a = column(k) + 0.16, b = column(k + 1) - 0.16;
      return [
        quad(MB, [a, b], 0.015, y, 0.84, "olinGlass"),
        ...(k > 5 && row + 1 + k % 3 > 1 ? [quad(MB, [a, b - (k % 2) * 0.7], 0.025, y + 0.05, 0.74, "stvBlind")] : row === 1 && k === 2 ? [quad(MB, [a, b], 0.025, y + 0.35, 0.44, "stvBlind")] : []),
        pane(MB, [a, b], 0.045, y, 0.84, "olinGlass", 0.2, 0.85),
        ...stations(a, b, 4).map(u => mb(around(u, 0.025), [0, 0.08], y, 0.84, "slate")),
      ];
    }).flat(),
  ]),
  mb([-370.75, -312.85], [-0.02, 0.16], MB_TOP - 0.1, 0.14, "towerConcrete"),
  mb([-371.1, -312.7], [-0.6, 0.26], MB_BEAM, 0.72, "towerConcrete"),
  // Four bays at the south end have no roof: rafters run back over an open deck.
  ...stations(-370.55, column(4), 13).map(u => block(around(u, 0.11), [180.6, 186.2], MB_BEAM + 0.05, 0.5, "towerConcrete")),
  block([-370.9, -370.6], [180.4, 186.3], MB_BEAM - 0.2, 0.92, "towerConcrete"),
  block([-370.7, -357], [186.02, 186.2], MB_TOP, 4.45, "stvBlind"), ...[19.6, 20.8, 22].map(y => block([-370.7, -357], [185.98, 186.02], y, 0.05, "slate")), // white metal wall behind it
  block([-370.72, column(4)], [180.6, 186.2], MB_TOP - 0.05, 0.08, "slate"),
];
