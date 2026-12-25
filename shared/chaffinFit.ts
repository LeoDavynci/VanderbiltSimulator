import type { Fence, FittedDoor, Massing, Pavement, Slab, Tube, Volume } from "./buildingSpecs";

type Span = [number, number];
type Axis = "u" | "w";

interface Wing {
  run: Span;
  depth: Span;
  bays: number;
  levels: 2 | 3;
  eave: number;
  grade: number;
  apronOutside?: number;
  // Three-story blocks only: the balcony opening and the two window centers along the run, read from March 2026 Street View.
  flat?: { balcony: Span; windows: [number, number] };
}

function rectangularPart(axis: Axis, depth: Span, run: Span): Pick<Volume, "u" | "w"> {
  return axis === "u" ? { u: depth, w: run } : { u: run, w: depth };
}

function position(axis: Axis, depth: number, run: number): [number, number] {
  return axis === "u" ? [depth, run] : [run, depth];
}

function span(center: number, width: number): Span {
  return [center - width / 2, center + width / 2];
}

// The low decks sit behind masonry piers and deep concrete fascia. The upper
// houses keep the stepped OSM perimeter and the two flat roof terraces seen in LiDAR.
// Sizes measured on the March 2026 Street View of block B, whose corners line up with the model within 0.4 m.
const recess = 0.94;
const fasciaHeight = 0.8;
const lintelHeight = 0.77;
const fasciaDepth = 0.4;
const floorHeight = 3.06;
const landingThickness = 0.17;
const upperWindow = { width: 1.4, height: 1.06, fromEnd: 1.1, fromParty: 0.97 };
const pier = { end: 0.45, party: 0.5, wide: 1.2 };
const leafWidth = 0.95;
const lightWidth = 0.82;

function slab(axis: Axis, depth: Span, run: Span, y0: number, h: number, tone: Slab["tone"]): Slab {
  return { ...rectangularPart(axis, depth, run), y0, h, tone };
}

/** Outward from a wall face by `out`, a hair into the wall behind. */
const proud = (face: number, sign: number, out: number, into = 0.025): Span => sign < 0 ? [face - out, face + into] : [face - into, face + out];

/** Two panes in a black frame. The second one has its white vertical blinds drawn. */
function window(axis: Axis, face: number, sign: number, center: number, y: number, width: number, height: number): Slab[] {
  return [
    slab(axis, proud(face, sign, 0.045), span(center, width), y, height, "iron"),
    ...[-1, 1].map((side) => slab(axis, proud(face, sign, 0.071), span(center + side * width / 4, width / 2 - 0.085), y + 0.055, height - 0.11, side < 0 ? "glass" : "towerGlassPale")),
  ];
}

/** A floor-length sidelight with its blinds drawn. */
function sidelight(axis: Axis, face: number, center: number, y: number, height: number): Slab[] {
  return [
    slab(axis, proud(face, -1, 0.045), span(center, lightWidth), y, height, "iron"),
    slab(axis, proud(face, -1, 0.071), span(center, lightWidth - 0.13), y + 0.06, height - 0.12, "towerGlassPale"),
  ];
}

/** Neighboring townhouses are mirrored: their windows and sidelights sit in pairs beside the shared wall. */
const mirror = (bay: number): -1 | 1 => bay % 2 === 0 ? -1 : 1;

function townhouseParts(axis: Axis, wing: Wing, entryBay?: number): { volumes: Volume[]; slabs: Slab[] } {
  const { run, depth: [front, rear], eave, grade, bays } = wing;
  const firstCeiling = eave - floorHeight, fasciaBottom = firstCeiling - fasciaHeight;
  const pitch = (run[1] - run[0]) / bays, edge = (i: number): number => run[0] + pitch * i;
  const isEnd = (i: number): boolean => i === 0 || i === bays;
  const half = (i: number): number => isEnd(i) ? pier.end : (i % 2 === 0 ? pier.party : pier.wide) / 2;
  const pierSpan = (i: number): Span => [i === 0 ? run[0] : edge(i) - half(i), i === bays ? run[1] : edge(i) + half(i)];
  const volumes: Volume[] = [], slabs: Slab[] = [];
  const brick = (depth: Span, along: Span, top: number): void => { volumes.push({ ...rectangularPart(axis, depth, along), eave: top, roof: "flat", roofColor: "mcguginRust", bands: [] }); };
  for (let i = 0; i <= bays; i++) {
    brick([front, front + recess + 0.02], pierSpan(i), fasciaBottom);
    brick([rear - recess - 0.02, rear], pierSpan(i), fasciaBottom);
  }
  // Concrete runs across each mirrored pair and stops short at the wide piers between them.
  const joints = Array.from({ length: bays }, (_, i) => i).filter((i) => bays > 2 && i % 2 === 1).map((i) => span(edge(i), 0.32));
  for (const band of openRuns(run, joints)) for (const [face, sign] of [[front, -1], [rear, 1]] as const) {
    slabs.push(slab(axis, proud(face, sign, 0.06, fasciaDepth), band, fasciaBottom, fasciaHeight, "patio"));
  }

  const patio = Math.max(0.31, grade - 0.52), wall = front + recess;
  const head = Math.min(2.1, fasciaBottom - grade - 0.13);
  for (let i = 0; i < bays; i++) {
    const side = mirror(i), shared = side < 0 ? i : i + 1;
    const inner = edge(shared) - side * (isEnd(shared) ? pier.end : half(shared)); // the pier face beside the sidelight
    const entry = i === entryBay, center = edge(i + 0.5);
    const light = entry ? center + side * (0.75 + lightWidth / 2) : inner - side * (lightWidth / 2 + 0.03);
    slabs.push(...sidelight(axis, wall, light, grade + 0.08, head));
    if (!entry) slabs.push(slab(axis, [wall - 0.08, wall + 0.02], span(light - side * (lightWidth + leafWidth) / 2, leafWidth), grade + 0.08, head, "iron"));
    // Waist-high brick screen in front of each sidelight.
    brick([front, front + 0.3], [Math.min(inner, inner - side * 0.8), Math.max(inner, inner - side * 0.8)], grade + 0.86);
    slabs.push(...window(axis, rear - recess, 1, center, patio, Math.min(pitch - 1.6, 2.3), Math.min(2.2, fasciaBottom - patio - 0.05)));

    const atEnd = isEnd(shared), upper = edge(shared) - side * (atEnd ? upperWindow.fromEnd : upperWindow.fromParty);
    const beside = edge(shared) - side * (atEnd ? 2.35 : 2.17);
    for (const [face, sign] of [[front, -1], [rear, 1]] as const) {
      slabs.push(...window(axis, face, sign, upper, eave - lintelHeight - upperWindow.height, upperWindow.width, upperWindow.height));
      slabs.push(slab(axis, proud(face, sign, 0.06), [Math.min(edge(shared), beside), Math.max(edge(shared), beside)], eave - lintelHeight, lintelHeight, "patio"));
    }
  }
  // The rear patios stand behind a low concrete wall on a brick base.
  brick([rear - 0.3, rear], run, patio + 0.05);
  slabs.push(slab(axis, [rear - 0.3, rear + 0.06], run, patio + 0.05, 0.75, "patio"));
  volumes.push(
    { ...rectangularPart(axis, [front + recess, rear - recess], run), eave: fasciaBottom, roof: "flat", roofColor: "gravel", bands: [] },
    { ...rectangularPart(axis, [front, rear], run), y0: fasciaBottom, eave, roof: "flat", roofColor: "gravel", bands: [] },
  );
  return { volumes, slabs };
}

function flatParts(axis: Axis, wing: Wing, flat: NonNullable<Wing["flat"]>, entry: boolean): { volumes: Volume[]; slabs: Slab[]; fences: Fence[] } {
  const { run, depth: [front, rear], levels, eave, grade, bays } = wing;
  const { balcony, windows: [near, far] } = flat;
  const firstCeiling = eave - (levels - 1) * floorHeight, fasciaBottom = firstCeiling - fasciaHeight;
  const pitch = (run[1] - run[0]) / bays, wall = front + recess;
  const block = (depth: Span, along: Span, extra: Partial<Volume>): Volume => ({ ...rectangularPart(axis, depth, along), eave, roof: "flat", roofColor: "gravel", bands: [], ...extra });
  const volumes = [
    block([wall, rear - recess], run, { eave: fasciaBottom }),
    block([wall, rear], run, { y0: fasciaBottom }),
    // The court wall is solid brick to the ground except for the stack of recessed balconies.
    block([front, wall + 0.02], [run[0], balcony[0]], {}),
    block([front, wall + 0.02], [balcony[1], run[1]], {}),
    block([front, wall + 0.02], balcony, { y0: eave - lintelHeight }),
  ];
  const slabs: Slab[] = [], fences: Fence[] = [];
  const wide: Span = [Math.min(balcony[0] - 0.3, near - 0.95), Math.max(balcony[1] + 0.3, near + 0.95)];
  const middle = (balcony[0] + balcony[1]) / 2;
  for (let level = 0; level < levels; level++) {
    const top = firstCeiling + level * floorHeight, roof = level === levels - 1;
    const h = roof ? lintelHeight : fasciaHeight, sill = top - h - upperWindow.height;
    // One concrete band spans the balcony and the window next to it, a short one the window at the far end.
    slabs.push(slab(axis, [front - 0.06, front + 0.3], wide, top - h, h, "patio"), slab(axis, [front - 0.06, front + 0.025], span(far, 2.1), top - h, h, "patio"));
    for (const center of [near, far]) if (sill > grade + 0.1) slabs.push(...window(axis, front, -1, center, sill, 1.3, upperWindow.height));
    if (!roof) {
      slabs.push(slab(axis, [front, wall], balcony, top - 0.17, 0.17, "patio"));
      const rail = balcony.map((along) => position(axis, front + 0.08, along));
      fences.push({ points: rail, height: 1.05, pitch: 0.13, y: top, tone: "iron" });
      slabs.push(...window(axis, wall, -1, middle, top + 0.06, 2.1, 2.08));
    } else if (!entry) slabs.push(...window(axis, wall, -1, middle, grade + 0.08, 2.1, 2.08));
  }
  // The street side was hidden by trees in every view: its bay rhythm is an estimate.
  for (let i = 0; i <= bays; i++) volumes.push(block([rear - recess - 0.02, rear], [Math.max(run[0], run[0] + pitch * i - 0.235), Math.min(run[1], run[0] + pitch * i + 0.235)], { eave: fasciaBottom }));
  slabs.push(slab(axis, [rear - fasciaDepth, rear + 0.06], run, fasciaBottom, fasciaHeight, "patio"));
  for (let i = 0; i < bays; i++) {
    const center = run[0] + pitch * (i + 0.5), patio = Math.max(0.31, grade - 0.52);
    slabs.push(...window(axis, rear - recess, 1, center, patio, 4.16, Math.min(2.31, fasciaBottom - patio - 0.05)));
    for (let level = 1; level < levels; level++) for (const station of [center - pitch * 0.23, center + pitch * 0.23]) {
      const top = firstCeiling + level * floorHeight;
      slabs.push(...window(axis, rear, 1, station, top - lintelHeight - upperWindow.height, 1.3, upperWindow.height));
      slabs.push(slab(axis, [rear - 0.025, rear + 0.06], span(station, 2.1), top - lintelHeight, lintelHeight, "patio"));
    }
  }
  return { volumes, slabs, fences };
}

function wingParts(axis: Axis, wing: Wing, entryBay?: number): { volumes: Volume[]; slabs: Slab[]; fences: Fence[]; pavements: Pavement[] } {
  const { run, depth: [front, rear], flat } = wing;
  const pavement = (d: Span, along: Span): Pavement => ({ points: [position(axis, d[0], along[0]), position(axis, d[1], along[0]), position(axis, d[1], along[1]), position(axis, d[0], along[1])], tone: "patio" });
  return {
    fences: [], ...(flat ? flatParts(axis, wing, flat, entryBay !== undefined) : townhouseParts(axis, wing, entryBay)),
    pavements: [pavement([front - (wing.apronOutside ?? 0.38), front + recess], flat ? flat.balcony : run), pavement([rear - recess, rear + 0.95], run)],
  };
}

interface Block { u: Span; w: Span; eave: number }

/** The part of a wall line that no equally tall neighbor stands against. */
export function openRuns(run: Span, covered: readonly Span[]): Span[] {
  let open: Span[] = [run];
  for (const [a, b] of covered) open = open.flatMap(([from, to]): Span[] => [[from, Math.min(to, a)], [Math.max(from, b), to]]).filter(([from, to]) => to - from > 0.05);
  return open;
}

/** Dark metal edge along the outer walls. Block F also has a white coping, plain in every aerial. */
function roofEdges(blocks: readonly Block[], white: boolean): Slab[] {
  return blocks.flatMap((b) => (["u", "w"] as const).flatMap((axis) => ([0, 1] as const).flatMap((end) => {
    const along = axis === "u" ? "w" : "u", face = b[axis][end], sign = end === 0 ? -1 : 1;
    const covered = blocks.filter((o) => o !== b && o.eave >= b.eave && o[axis][0] < face + sign * 0.02 && o[axis][1] > face + sign * 0.02).map((o) => o[along]);
    return openRuns(b[along], covered).flatMap((run) => [
      slab(axis, proud(face, sign, 0.09, 0.1), run, b.eave - 0.09, 0.17, "stadiumCharcoal"),
      ...(white ? [slab(axis, proud(face, sign, 0.05, 0.34), run, b.eave - 0.02, 0.13, "white")] : []),
    ]);
  })));
}

/** Concrete beam that ties two blocks together at roof height, its underside a shallow arch. */
function tieBeam(axis: Axis, depth: Span, run: Span, top: number, height: number): Slab[] {
  const parts = 8, step = (run[1] - run[0]) / parts;
  return Array.from({ length: parts }, (_, i) => {
    const h = height - 0.3 * Math.sin(Math.PI * (i + 0.5) / parts);
    return slab(axis, depth, [run[0] + step * i, run[0] + step * (i + 1)], top - h, h, "patio");
  });
}

/** Vent pipes and curbed hatches, placed from the 2026 city aerial. */
function roofVents(blocks: readonly Block[], hatches: readonly [number, number][], pipes: readonly [number, number][]): { slabs: Slab[]; tubes: Tube[] } {
  const roof = (u: number, w: number): number => Math.max(...blocks.filter((b) => u > b.u[0] && u < b.u[1] && w > b.w[0] && w < b.w[1]).map((b) => b.eave));
  return {
    slabs: hatches.flatMap(([u, w]) => [
      { u: span(u, 0.75), w: span(w, 0.75), y0: roof(u, w), h: 0.25, tone: "patio" as const },
      { u: span(u, 0.4), w: span(w, 0.4), y0: roof(u, w) + 0.25, h: 0.1, tone: "stadiumCharcoal" as const },
    ]),
    tubes: pipes.map(([u, w]) => ({ from: [u, w, roof(u, w)], to: [u, w, roof(u, w) + 0.55], radius: 0.1, tone: "patio" as const })),
  };
}

const condensers = (at: readonly [number, number][]): Slab[] => at.map(([u, w]) => ({ u: span(u, 0.74), w: span(w, 0.74), onGround: true, h: 0.78, tone: "zerfossUnit", cap: true, capTone: "stadiumCharcoal" }));

function chaffin(
  grid: number, axis: Axis, wings: readonly [Wing, Wing], entry: { wing: 0 | 1; bay: number; threshold: number; walkDepth: number },
  roof: { hatches: readonly [number, number][]; pipes: readonly [number, number][]; white?: true },
  extra: Pick<Massing, "volumes" | "slabs" | "beams"> = { volumes: [] },
): Massing {
  const parts = wings.map((wing, index) => wingParts(axis, wing, index === entry.wing ? entry.bay : undefined));
  const wing = wings[entry.wing];
  const center = wing.run[0] + (entry.bay + 0.5) * (wing.run[1] - wing.run[0]) / wing.bays;
  const front = wing.depth[0];
  const wall = front + recess;
  const [u, w] = position(axis, wall, center);
  const door: FittedDoor = { u, w, y: entry.threshold, width: 1.44, height: 2.08, axis, flip: true, visual: false };
  const landing = {
    ...slab(axis, [front - 0.4, wall + 0.025], span(center, 2.08), entry.threshold - landingThickness, landingThickness, "patio"),
    facadeGrade: true,
  };
  // Keep the dark leaf aligned with the game entrance at the recessed wall.
  const leaf = slab(axis, [wall - 0.15, wall - 0.071], span(center, door.width), entry.threshold, door.height, "iron");
  const blocks: Block[] = [
    ...wings.map((w) => ({ ...rectangularPart(axis, w.depth, w.run), eave: w.eave })),
    ...extra.volumes.filter((v) => Math.min(v.u[1] - v.u[0], v.w[1] - v.w[0]) > 1), // not the stair piers
  ];
  const vents = roofVents(blocks, roof.hatches, roof.pipes);
  return {
    grid, baseH: 0,
    volumes: [...parts.flatMap((part) => part.volumes), ...extra.volumes],
    slabs: [...parts.flatMap((part) => part.slabs), ...(extra.slabs ?? []), ...roofEdges(blocks, !!roof.white), ...vents.slabs, landing, leaf],
    tubes: vents.tubes, beams: extra.beams ?? [], fences: parts.flatMap((part) => part.fences),
    pavements: parts.flatMap((part) => part.pavements),
    walks: [{ points: [position(axis, entry.walkDepth, center), position(axis, front - 0.26, center)], width: 1.62 }],
    doors: [door],
  };
}

// The concrete landings, flights and iron rails remain visible through Chaffin F's open stair recess.
const fStair: Slab[] = [];
const fLandingHeights = [1.13, 4.13, 7.17];
for (const [index, y] of fLandingHeights.entries()) {
  fStair.push(
    { u: [-826.49, -823.96], w: [-154.03, -153.27], y0: y, h: 0.22, tone: "patio" },
    { u: [-824.92, -823.96], w: [-153.27, -150.3], y0: y, h: 0.22, tone: "patio" },
    { u: [-824.035, -823.96], w: [-153.9, -150.5], y0: y + 1.14, h: 0.075, tone: "iron" },
  );
  for (const w of [-153.85, -152.75, -151.65, -150.55]) {
    fStair.push({ u: [-824.06, -823.98], w: span(w, 0.065), y0: y + 0.22, h: 0.94, tone: "iron" });
  }
  const next = fLandingHeights[index + 1];
  if (next === undefined) continue;
  const risers = 9;
  const rise = (next - y) / (risers * 2);
  const going = 0.254;
  const flightRun = going * (risers - 1);
  const start = -153.27;
  for (let step = 0; step < risers - 1; step++) {
    const w = start + step * going;
    const reverse = start + flightRun - (step + 1) * going;
    fStair.push(
      { u: [-826.49, -825.73], w: [w, w + going], y0: y + 0.22 + rise * (step + 1) - 0.13, h: 0.13, tone: "patio" },
      { u: [-825.73, -824.92], w: [reverse, reverse + going], y0: y + 0.22 + rise * (step + risers + 1) - 0.13, h: 0.13, tone: "patio" },
    );
  }
  fStair.push({ u: [-826.49, -824.92], w: [start + flightRun, -150.3], y0: y + 0.22 + rise * risers - 0.2, h: 0.2, tone: "patio" });
}

// Chaffin C keeps a blank end wall north of the smaller open stair stack.
const cStair: Slab[] = [
  { u: [-817.85, -815.60], w: [-159.49, -158.09], y0: 0.72, h: 0.23, tone: "patio" },
];
for (const y of [3.95, 7.01]) {
  cStair.push(
    { u: [-817.85, -815.60], w: [-159.49, -158.09], y0: y, h: 0.23, tone: "patio" },
    { u: [-817.78, -815.60], w: [-158.20, -158.13], y0: y + 1.16, h: 0.07, tone: "iron" },
    { u: [-817.78, -817.71], w: [-159.47, -158.13], y0: y + 1.16, h: 0.07, tone: "iron" },
  );
  for (const u of [-817.74, -817.05, -816.36, -815.67]) {
    cStair.push({ u: span(u, 0.06), w: [-158.2, -158.14], y0: y + 0.23, h: 0.94, tone: "iron" });
  }
  cStair.push({ u: [-817.78, -817.72], w: [-158.89, -158.83], y0: y + 0.23, h: 0.94, tone: "iron" });
}

// The March 2026 view shows two dark pipes on square wood posts along the high walk.
// Match the baked grade at each post and leave the sidewalk junctions open at both ends.
const courtRailPosts: readonly [number, number][] = [
  [-198.6, 3.45], [-195.8, 3.48], [-193.0, 3.52], [-190.2, 3.58],
  [-187.4, 3.66], [-184.6, 3.72], [-181.8, 3.78], [-179.0, 3.86],
];
const courtRail: Slab[] = courtRailPosts.flatMap(([w, grade], i) => {
  const depth = -863.72;
  const post = slab("u", span(depth, 0.21), span(w, 0.21), grade - 0.15, 1.18, "door");
  const next = courtRailPosts[i + 1];
  if (!next) return [post];
  const railBase = (grade + next[1]) / 2;
  const rails = [0.49, 0.92].map((height) => slab("u", span(depth, 0.065), [w, next[0]], railBase + height, 0.069, "iron"));
  return [post, ...rails];
});

// Short flight from the court up beside D's end wall: worn concrete treads between timber posts with two pipe rails.
// The terrain here is one smooth slope, so the treads are shallower than the real ones. Post grades are the baked terrain.
const stairPosts = { footE: [-828.58, -173.25, 0.57], footW: [-826.89, -175.28, 0.31], topE: [-830.24, -174.32, 0.71], topW: [-828.55, -176.38, 0.55], wall: [-829.35, -177.53, 0.65] } as const;
const courtStair: Slab[] = [
  ...Array.from({ length: 5 }, (_, i): Slab => {
    const u = -827.8 - 0.318 * i, w = -174.39 - 0.208 * i;
    return { u: span(u, 0.4), w: span(w, 2.4), turn: 33.1, onGround: true, h: 0.1, tone: "patio" };
  }),
  ...Object.values(stairPosts).map(([u, w, grade]): Slab => ({ u: span(u, 0.22), w: span(w, 0.22), y0: grade - 0.2, h: 1.25, tone: "door" })),
];
const courtStairRails: NonNullable<Massing["beams"]> = ([["footE", "topE"], ["footW", "topW"], ["topW", "wall"]] as const).flatMap(([a, b]) => [0.45, 0.88].map((height) => {
  const at = (post: keyof typeof stairPosts): [number, number, number] => [stairPosts[post][0], stairPosts[post][1], stairPosts[post][2] + height];
  return { from: at(a), to: at(b), width: 0.06, depth: 0.06, tone: "zerfossUnit" as const };
}));

/** Glazed notice board on an end wall that faces +w. */
const noticeBoard = (u: Span, wall: number, y0: number): Slab[] => [
  { u, w: [wall, wall + 0.07], y0, h: 0.95, tone: "patio" },
  { u: [u[0] + 0.07, u[1] - 0.07], w: [wall + 0.02, wall + 0.09], y0: y0 + 0.07, h: 0.81, tone: "stvAggregate" },
];

// Raised brick bed in the gap between A and B.
const bedU: Span = [-813.4, -810.4], bedW: Span = [-201.2, -197.1], bedTop = 1.4;
const brickBed: Slab[] = [
  ...bedU.map((u, i): Slab => ({ u: i ? [u - 0.3, u] : [u, u + 0.3], w: bedW, y0: 0, h: bedTop, brick: true, brickTop: true })),
  ...bedW.map((w, i): Slab => ({ u: [bedU[0] + 0.3, bedU[1] - 0.3], w: i ? [w - 0.3, w] : [w, w + 0.3], y0: 0, h: bedTop, brick: true, brickTop: true })),
  { u: [bedU[0] + 0.3, bedU[1] - 0.3], w: [bedW[0] + 0.3, bedW[1] - 0.3], y0: 0, h: bedTop - 0.12, tone: "mulch" },
];

// OSM supplies the independent bearings and surveyed wall extents. The two- and
// four-bay plans distinguish the townhouse terraces from the stepped flat blocks.
export const CHAFFIN_FITS: Readonly<Partial<Record<string, Massing>>> = {
  // A
  "way/544413654": chaffin(6.84, "u", [
    { run: [-228.97, -217.87], depth: [-807.20, -796.17], bays: 2, levels: 2, eave: 7.6, grade: 1.08 },
    { run: [-217.87, -202.60], depth: [-813.22, -800.73], bays: 4, levels: 2, eave: 7.6, grade: 1.24 },
  ], { wing: 1, bay: 1, threshold: 1.31, walkDepth: -815.75 }, { hatches: [[-807.3, -216.2], [-807.3, -212], [-807.3, -208.6], [-807.4, -204.2]], pipes: [[-802.6, -220.1], [-802.7, -224.6], [-806.6, -209.6]] }, {
    volumes: [{ u: [-813.22, -807.2], w: [-222.91, -217.87], eave: 7.6, roof: "flat", roofColor: "gravel", bands: [] }],
    slabs: [...tieBeam("u", [-807.64, -806.84], [-202.6, -198.7], 7.55, 1.25), ...noticeBoard([-812.05, -810.85], -202.6, 2.1), ...brickBed, ...condensers([[-797.05, -216.74], [-798.25, -216.74]])],
  }),
  // B
  "way/544413652": chaffin(8.16, "u", [
    { run: [-180.31, -172.49], depth: [-813.37, -803.77], bays: 2, levels: 2, eave: 7.4, grade: 1.05 },
    { run: [-172.49, -156.08], depth: [-817.31, -805.4], bays: 4, levels: 2, eave: 7.4, grade: 1.08 },
  ], { wing: 1, bay: 1, threshold: 1.13, walkDepth: -819.99 }, { hatches: [[-811.3, -168.6], [-811, -160.6]], pipes: [[-807, -176.6], [-811.5, -167.6], [-811.2, -169.6], [-811.3, -161.6], [-810.9, -159.7]] }, {
    volumes: [],
    slabs: [...tieBeam("u", [-815.8, -815.02], [-156.07, -151.9], 7.4, 1.35), ...condensers([[-805.5, -155.45], [-807.5, -155.45]])],
  }),
  // C
  "way/544413651": chaffin(5.36, "u", [
    { run: [-191.86, -175.66], depth: [-814.52, -802.65], bays: 2, levels: 3, eave: 12.2, grade: 2.82, flat: { balcony: [-191.35, -188], windows: [-187, -180.6] } },
    { run: [-175.66, -159.49], depth: [-817.85, -806.33], bays: 2, levels: 3, eave: 10.6, grade: 1.36, flat: { balcony: [-174.3, -170.3], windows: [-169.2, -161.6] } },
  ], { wing: 1, bay: 0, threshold: 1.49, walkDepth: -820.27 }, { hatches: [[-807.3, -183.8], [-811, -168.5]], pipes: [[-809.3, -183.9], [-809.7, -183.4], [-813.2, -168.6]] }, {
    volumes: [
      { u: [-817.85, -814.52], w: [-178.38, -175.66], eave: 12.2, roof: "flat", roofColor: "gravel", bands: [] },
      { u: [-815.60, -806.33], w: [-159.49, -158.09], eave: 10.6, roof: "flat", roofColor: "gravel", bands: [] },
      { u: [-817.85, -815.60], w: [-159.49, -158.09], y0: 10.34, eave: 10.6, roof: "flat", roofColor: "gravel", bands: [] },
    ],
    slabs: [...cStair, ...condensers([[-801.11, -184.59], [-801.15, -183.29], [-801.18, -181.89]])],
  }),
  // D
  "way/544413653": chaffin(7.04, "u", [
    { run: [-202.37, -194.03], depth: [-832.57, -820.02], bays: 2, levels: 2, eave: 8.1, grade: 1.72, apronOutside: 2.06 },
    { run: [-194.03, -177.76], depth: [-836.9, -824.05], bays: 4, levels: 2, eave: 8.1, grade: 1.73, apronOutside: 2.06 },
  ], { wing: 1, bay: 1, threshold: 1.76, walkDepth: -839.92 }, { hatches: [[-826, -198.2], [-830.3, -190.3], [-830.4, -182.5]], pipes: [[-826.2, -197.3], [-830.8, -189.5], [-830.9, -181.6]] }, {
    volumes: [{ u: [-836.9, -832.57], w: [-194.48, -194.03], eave: 8.1, roof: "flat", roofColor: "gravel", bands: [] }],
    slabs: [...courtRail, ...courtStair, ...noticeBoard([-836.1, -834.9], -177.76, 2.4), ...condensers([[-822.46, -190.76], [-822.45, -189.56], [-822.32, -182.86], [-822.32, -181.66]])],
    beams: courtStairRails,
  }),
  // E
  "way/544413650": chaffin(6.27, "w", [
    { run: [-853.66, -837.61], depth: [-184.78, -171.79], bays: 4, levels: 2, eave: 8.15, grade: 1.87 },
    { run: [-837.61, -829.88], depth: [-181.11, -168.42], bays: 2, levels: 2, eave: 8.15, grade: 1.79 },
  ], { wing: 0, bay: 2, threshold: 1.87, walkDepth: -185.31 }, { hatches: [[-840.3, -178.6], [-848.2, -178.5]], pipes: [[-832.7, -174.9], [-833.2, -174.4], [-841, -178]] }, {
    volumes: [{ u: [-838.26, -837.61], w: [-171.79, -168.42], eave: 8.15, roof: "flat", roofColor: "gravel", bands: [] }],
    // Tall brick garden wall off the court corner. It stops short of the walk that passes between D and E.
    slabs: [{ u: [-830.14, -829.86], w: [-183.75, -181.1], y0: 0, h: 3.1, brick: true, brickTop: true, foundation: true }, ...condensers([[-833.19, -166.81], [-834.34, -166.82], [-840.76, -170.48], [-848.66, -170.46], [-849.96, -170.47]])],
  }),
  // F
  "way/544413649": chaffin(6.29, "w", [
    { run: [-857.41, -842.47], depth: [-157.69, -145.91], bays: 2, levels: 3, eave: 12.26, grade: 2.96, flat: { balcony: [-848, -843.9], windows: [-849.1, -855.7] } },
    { run: [-842.47, -826.49], depth: [-154.06, -141.55], bays: 2, levels: 3, eave: 10.76, grade: 1.52, flat: { balcony: [-829.9, -826.95], windows: [-831.1, -838.4] } },
  ], { wing: 0, bay: 1, threshold: 2.94, walkDepth: -159.50 }, { white: true, hatches: [[-834, -147], [-849.6, -150.5]], pipes: [[-834.1, -149.8], [-849.5, -153.3]] }, {
    volumes: [
      { u: [-859.12, -857.41], w: [-157.69, -153.57], eave: 12.26, roof: "flat", roofColor: "gravel", bands: [] },
      { u: [-826.49, -823.85], w: [-154.06, -153.86], eave: 10.5, roof: "flat", roofColor: "gravel", bands: [] }, // the court side of the stair is closed brick
      { u: [-826.49, -823.85], w: [-154.06, -150.29], y0: 10.5, eave: 10.76, roof: "flat", roofColor: "gravel", bands: [] },
      { u: [-824.2, -823.85], w: [-154.06, -153.68], eave: 10.76, roof: "flat", roofColor: "gravel", bands: [] },
      { u: [-824.2, -823.85], w: [-150.66, -150.29], eave: 10.76, roof: "flat", roofColor: "gravel", bands: [] },
    ],
    slabs: [...fStair, ...tieBeam("w", [-152.71, -151.79], [-823.85, -820.35], 10.7, 1.6)],
  }),
};
