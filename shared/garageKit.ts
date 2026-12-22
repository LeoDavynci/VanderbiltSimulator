import type { FittedSign, Ramp, Slab, SlabTone, Volume } from "./buildingSpecs";

/*
 * Garage kit: open-deck precast parking garages with a brick base (South Garage first, then the other
 * campus garages that share the look). Pure functions that take dimensions on the building grid and return
 * Slabs, Volumes and signs. Heights are meters above the building base.
 *
 * - DeckStack: deck pitch, deck count and the spandrel band either side of each deck.
 * - GarageRun: one straight facade (axis, face line, outward side, extent along it, brick knee wall height,
 *   column bay count, mouths cut through it).
 * - deckFacade(run, stack): precast spandrel bands per deck (the top one is the roof parapet), columns,
 *   brick knee wall with a concrete cap, and three cable rails in every open slot; mouths are left clear.
 * - brickPortal(run, ...): brick piers and header framing a vehicle mouth.
 * - brickPiers(run, ...): plain brick jamb piers at a mouth cut into the knee wall.
 * - deckPlates(rects, stack): a floor plate per deck plus the roof plate.
 * - stairTower(...): a concrete stair or elevator tower volume with one small window per deck on its outer face.
 * - roofLights(...), roofStripes(...): roof light poles and parking stripes.
 * - bladeSign(...): a projecting vertical name sign with bracket arms, and an optional P sign above it.
 * - grade(table): piecewise linear ground height along a facade, for knee walls on sloping sites.
 * - DeckFacadeOptions (opt-in third argument of deckFacade): brick faced spandrels on the lowest decks.
 * - louverScreen(...), serviceWall(...): a closed lower level, louvre slats or solid panels with service doors.
 * - openStairTower(...): an open framed stair tower (corner posts, landing slabs and rails per deck, dark core).
 * - roofStripesAcross(...): stall stripes that run along w, in a row along u.
 * - constructionWrap(...): temporary scaffold posts and black mesh screen along a facade.
 *
 * Closed (punched wall) garages, VA Medical Center Garage first:
 * - groupedOpenings(...): opening spans in evenly spaced groups (three openings split by thin mullion piers).
 * - punchedFacade(run, rows, openings, top, opts): a solid wall (precast tone or a textured wall kind) with rows of
 *   punched openings, a second tone above a height (the top band), mouths cut through, openings buried by the
 *   ground left solid, optional panes in some rows and panel joints at each floor line.
 * - curtainWall(run, along, bottom, top, cols, rows): dark glass with a metal mullion grid (glass stair towers).
 * - gateBooth(...), barrierArm(...): surface lot pay booth with bollards, and a striped gate arm on a post.
 *
 * West Garage additions (all opt-in): DeckStack.ground (level G above the base), DeckFacadeOptions.kneeTone,
 * brickPortal's tone argument, and:
 * - steelPortal(...): a dark steel portal frame (posts, header fascia) over a row of lanes, with a yellow clearance
 *   bar in each lane and a concrete island pier between lanes.
 * - louverPanel(...): a light louvre panel set proud of a solid wall (frame and slats).
 */

export type Span = [number, number];

export interface DeckStack {
  pitch: number; // deck to deck height
  decks: number; // decks above the ground slab, the roof included
  below: number; // spandrel band depth below each deck
  above: number; // spandrel band height above each deck (the parapet on the roof deck)
  ground?: number; // opt-in: level G floor above the building base (default 0), for a base set low by a dip in the footprint
}

/** A clear opening through the knee wall, cables and any spandrel band between floor and head. */
export interface GarageMouth { span: Span; floor: number; head: number }

export interface GarageRun {
  axis: "u" | "w"; // the axis the face is perpendicular to
  face: number; // face line on that axis
  outer: -1 | 1; // which way the face looks along that axis
  along: Span; // extent along the other axis
  knee: (at: number) => number; // brick knee wall top at a position along the run
  bays: number; // column bays
  mouths?: GarageMouth[];
}

export const garageBox = (u: Span, w: Span, bottom: number, top: number, tone: SlabTone): Slab =>
  ({ u, w, y0: bottom, h: top - bottom, tone });

/** Box on a facade: near and far are offsets from the face line, positive outward. */
export function faceBox(run: GarageRun, along: Span, near: number, far: number, bottom: number, top: number, tone: SlabTone): Slab {
  const depth: Span = run.outer === 1 ? [run.face + near, run.face + far] : [run.face - far, run.face - near];
  return run.axis === "u" ? garageBox(depth, along, bottom, top, tone) : garageBox(along, depth, bottom, top, tone);
}

/** Piecewise linear ground height from [position, height] pairs, sorted by position. */
export function grade(table: [number, number][]): (at: number) => number {
  return (at) => {
    const first = table[0]!, last = table[table.length - 1]!;
    if (at <= first[0]) return first[1];
    if (at >= last[0]) return last[1];
    for (let i = 1; i < table.length; i++) {
      const [a, ya] = table[i - 1]!, [b, yb] = table[i]!;
      if (at <= b) return ya + (yb - ya) * (at - a) / (b - a);
    }
    return last[1];
  };
}

const overlaps = (a: Span, b: Span) => a[0] < b[1] && a[1] > b[0];

/** Split a span around the parts covered by cuts. */
function cutSpan(span: Span, cuts: Span[]): Span[] {
  let parts: Span[] = [span];
  for (const cut of cuts) {
    parts = parts.flatMap((p): Span[] => overlaps(p, cut) ? [[p[0], Math.max(p[0], cut[0])], [Math.min(p[1], cut[1]), p[1]]] : [p]);
  }
  return parts.filter((p) => p[1] - p[0] > 0.05);
}

export const GARAGE_LOOK = {
  band: "towerConcrete" as SlabTone,
  brick: "alumniBrick" as SlabTone,
  cable: "iron" as SlabTone,
  bandDepth: 0.35, // spandrel thickness behind the face line
  column: 0.55, // column width
  columnProud: 0.15,
  brickProud: 0.08, // the knee wall stands just proud of the bands
  cap: 0.1, // concrete cap on the knee wall
  plateInset: 0.02, // deck plate edge and underside pulled inside the spandrel band
  cornerPad: 0.35, // bands run past each end to close the corners
};

/**
 * Opt-in deckFacade extras. brickBands: decks 1 to this number get brick faced spandrels instead of precast.
 * kneeTone: the knee wall in this tone instead of brick (an all precast garage).
 */
export interface DeckFacadeOptions { brickBands?: number; kneeTone?: SlabTone }

/** Spandrel bands, columns, brick knee wall and cable rails of one open-deck facade. */
export function deckFacade(run: GarageRun, stack: DeckStack, opts: DeckFacadeOptions = {}): Slab[] {
  const out: Slab[] = [];
  const L = GARAGE_LOOK;
  const mouths = run.mouths ?? [];
  const [a, b] = run.along;
  const bay = (b - a) / run.bays;
  const g0 = stack.ground ?? 0;

  // Spandrel bands, one per deck, cut where a mouth's clear height crosses them.
  for (let k = 1; k <= stack.decks; k++) {
    const y = g0 + k * stack.pitch, bottom = y - stack.below, top = y + stack.above;
    const cuts = mouths.filter((m) => bottom < m.head && top > m.floor).map((m) => m.span);
    for (const part of cutSpan([a - L.cornerPad, b + L.cornerPad], cuts)) {
      out.push(faceBox(run, part, -L.bandDepth, 0, bottom, top, k <= (opts.brickBands ?? 0) ? L.brick : L.band));
    }
  }

  // Brick knee wall per bay (stepped to follow the grade), with a concrete cap, and cable rails above it.
  const roofTop = g0 + stack.decks * stack.pitch + stack.above;
  for (let i = 0; i < run.bays; i++) {
    const span: Span = [a + i * bay, a + (i + 1) * bay];
    const knee = run.knee((span[0] + span[1]) / 2);
    const kneeCuts = mouths.filter((m) => m.floor < knee).map((m) => m.span);
    for (const part of cutSpan(span, kneeCuts)) {
      out.push({ ...faceBox(run, part, -0.3, L.brickProud, 0, knee, opts.kneeTone ?? L.brick), foundation: true });
      out.push(faceBox(run, part, -0.3, L.brickProud + 0.04, knee, knee + L.cap, L.band));
    }
    for (let k = 0; k < stack.decks; k++) {
      const lo = Math.max(g0 + k * stack.pitch + (k === 0 ? 0 : stack.above), knee + L.cap);
      const hi = g0 + (k + 1) * stack.pitch - stack.below;
      if (hi - lo < 0.45) continue;
      const cuts = mouths.filter((m) => lo < m.head && hi > m.floor).map((m) => m.span);
      for (let c = 1; c <= 3; c++) {
        const y = lo + (hi - lo) * c / 4;
        for (const part of cutSpan(span, cuts)) out.push(faceBox(run, part, -0.22, -0.18, y - 0.02, y + 0.02, L.cable));
      }
    }
  }

  // Columns on the bay lines, from the knee cap to the parapet, broken over mouths.
  for (let i = 0; i <= run.bays; i++) {
    const at = a + i * bay;
    const span: Span = [Math.max(a, at - L.column / 2), Math.min(b, at + L.column / 2)];
    const knee = run.knee(at);
    const mouth = mouths.find((m) => overlaps(span, m.span));
    const bottom = mouth ? Math.max(mouth.head, knee) : knee;
    out.push(faceBox(run, span, -0.5, L.columnProud, bottom, roofTop, L.band));
  }
  return out;
}

/** Brick piers and a brick header framing a vehicle mouth; the header covers the bands it crosses. tone: opt-in other material (precast). */
export function brickPortal(run: GarageRun, opening: Span, pier: number, head: number, top: number, proud = 0.45, tone: SlabTone = GARAGE_LOOK.brick): Slab[] {
  const L = GARAGE_LOOK;
  const outer: Span = [opening[0] - pier, opening[1] + pier];
  return [
    { ...faceBox(run, [outer[0], opening[0]], -0.4, proud, 0, top, tone), foundation: true },
    { ...faceBox(run, [opening[1], outer[1]], -0.4, proud, 0, top, tone), foundation: true },
    faceBox(run, opening, -0.4, proud, head, top, tone),
    faceBox(run, outer, -0.4, proud + 0.06, top, top + 0.18, L.band), // precast coping
    faceBox(run, opening, -0.4, proud - 0.05, head - 0.04, head + 0.22, L.band), // lintel soffit band
  ];
}

/** Plain brick jamb piers either side of a mouth cut into the knee wall. */
export function brickPiers(run: GarageRun, opening: Span, pier: number, top: number): Slab[] {
  const L = GARAGE_LOOK;
  return ([[opening[0] - pier, opening[0]], [opening[1], opening[1] + pier]] satisfies Span[]).map((s) =>
    ({ ...faceBox(run, s, -0.4, L.brickProud + 0.05, 0, top, L.brick), foundation: true }));
}

/** Floor plate per deck (ground slab included) and the roof plate in its own tone. */
export function deckPlates(rects: { u: Span; w: Span }[], stack: DeckStack, deckTone: SlabTone = "deck", roofTone: SlabTone = "patio", inset = 0): Slab[] {
  const out: Slab[] = [];
  const shrink = ([a, b]: Span): Span => [a + inset, b - inset];
  for (let k = 0; k <= stack.decks; k++) {
    const y = (stack.ground ?? 0) + k * stack.pitch;
    // inset: the plate edge sits just inside the spandrel band, whose face line and underside it would otherwise share (z-fight)
    for (const { u, w } of rects) out.push(garageBox(shrink(u), shrink(w), y - 0.35 + inset, y, k === stack.decks ? roofTone : deckTone));
  }
  return out;
}

/** Concrete stair or elevator tower with a small window per deck on its outer face. */
export function stairTower(u: Span, w: Span, top: number, face: { axis: "u" | "w"; outer: -1 | 1 }, stack: DeckStack): { volume: Volume; slabs: Slab[] } {
  const volume: Volume = { u, w, eave: top, roof: "flat", roofColor: "membrane", solidWall: "towerConcrete" };
  const slabs: Slab[] = [];
  const line = face.axis === "u" ? (face.outer === 1 ? u[1] : u[0]) : (face.outer === 1 ? w[1] : w[0]);
  const across = face.axis === "u" ? w : u;
  const mid = (across[0] + across[1]) / 2;
  const run: GarageRun = { axis: face.axis, face: line, outer: face.outer, along: across, knee: () => 0, bays: 1 };
  for (let k = 0; k * stack.pitch + 2.6 < top - 1.5; k++) {
    const sill = k * stack.pitch + 1.3;
    slabs.push(faceBox(run, [mid - 0.45, mid + 0.45], -0.05, 0.04, sill, sill + 1.1, "towerGlass"));
  }
  return { volume, slabs };
}

/** Light poles on the roof deck: a square pole and a flat head. */
export function roofLights(points: [number, number][], roof: number, height: number): Slab[] {
  return points.flatMap(([u, w]) => [
    garageBox([u - 0.09, u + 0.09], [w - 0.09, w + 0.09], roof, roof + height, "towerConcrete"),
    garageBox([u - 0.2, u + 0.2], [w - 0.55, w + 0.55], roof + height - 0.12, roof + height + 0.05, "iron"),
  ]);
}

/** Painted stall lines: one row of stripes along w, each `length` long in u, at `spacing` across w. */
export function roofStripes(u: Span, w: Span, roof: number, spacing = 2.7, tone: SlabTone = "white"): Slab[] {
  const out: Slab[] = [];
  for (let at = w[0]; at <= w[1]; at += spacing) out.push(garageBox(u, [at, at + 0.1], roof, roof + 0.015, tone));
  return out;
}

/**
 * Vertical blade sign projecting from a wall: (u, w) is the wall point it hangs from, `out` the outward direction
 * of that wall on its axis. Two bracket arms hold it; a square P sign can sit above it.
 */
export function bladeSign(at: { u: number; w: number }, wall: { axis: "u" | "w"; outer: -1 | 1 }, y0: number, height: number, text: string, opts: { width?: number; bg?: string; fg?: string; pSign?: boolean } = {}): { signs: FittedSign[]; slabs: Slab[] } {
  const width = opts.width ?? 0.75, gap = 0.15;
  const offset = wall.outer * (gap + width / 2);
  const cu = wall.axis === "u" ? at.u + offset : at.u, cw = wall.axis === "w" ? at.w + offset : at.w;
  const blade = wall.axis === "u" ? "w" : "u"; // the sign plane runs out from the wall
  const signs: FittedSign[] = [{ u: cu, w: cw, y0, width, height, axis: blade, layout: "stacked", text, bg: opts.bg ?? "#f4f1e8", fg: opts.fg ?? "#1d2a3a", border: "#1d2a3a", twoSided: true }];
  if (opts.pSign) signs.push({ u: cu, w: cw, y0: y0 + height + 0.25, width, height: width, axis: blade, text: "P", bg: "#1f5fb8", fg: "#ffffff", twoSided: true, fontScale: 1.4 });
  const reach = gap + width;
  const arm = (y: number): Slab => {
    const depth: Span = wall.outer === 1 ? [0, reach] : [-reach, 0];
    return wall.axis === "u"
      ? garageBox([at.u + depth[0], at.u + depth[1]], [at.w - 0.03, at.w + 0.03], y, y + 0.06, "iron")
      : garageBox([at.u - 0.03, at.u + 0.03], [at.w + depth[0], at.w + depth[1]], y, y + 0.06, "iron");
  };
  const top = opts.pSign ? y0 + height + 0.25 + width : y0 + height;
  return { signs, slabs: [arm(y0 + 0.15), arm(top - 0.1)] };
}

/** Sloped drive from the street grade at a mouth down or up to a deck. */
export function driveRamp(u: Span, w: Span, y: Span, axis: "u" | "w"): Ramp {
  return { u, w, y, axis, tone: "deck" };
}

/** Closed lower level: a dark backing set just behind the face with horizontal louvre slats every `pitch` meters. */
export function louverScreen(run: GarageRun, along: Span, bottom: number, top: number, pitch = 0.3): Slab[] {
  const out: Slab[] = [faceBox(run, along, -0.3, -0.12, bottom, top, "stadiumScreen")];
  for (let y = bottom + pitch / 2; y < top - 0.05; y += pitch) out.push(faceBox(run, along, -0.12, -0.02, y - 0.05, y + 0.05, "cobble"));
  return out;
}

/** Closed lower level of plain panels with steel service doors (each door: centre along the run, width), a louvre over each. */
export function serviceWall(run: GarageRun, along: Span, bottom: number, top: number, doors: { at: number; width: number }[]): Slab[] {
  const out: Slab[] = [faceBox(run, along, -0.3, -0.06, bottom, top, "cobble2")];
  for (const d of doors) {
    const s: Span = [d.at - d.width / 2, d.at + d.width / 2];
    out.push(faceBox(run, s, -0.06, 0.02, bottom, bottom + 2.3, "slate")); // door leaves
    out.push(faceBox(run, [d.at - 0.02, d.at + 0.02], 0.02, 0.04, bottom, bottom + 2.3, "iron")); // meeting stile
    out.push(faceBox(run, [s[0] - 0.12, s[1] + 0.12], -0.06, 0.06, bottom + 2.3, bottom + 2.45, "towerConcrete")); // head
    out.push(...louverScreen(run, s, bottom + 2.6, Math.min(top, bottom + 3.4), 0.2));
  }
  return out;
}

/**
 * Open framed stair tower: four corner posts to `top`, a landing slab with a rail on the outer face at every deck
 * and half deck, a cap slab, and a dark core inset so the open frame reads against it.
 */
export function openStairTower(u: Span, w: Span, top: number, face: { axis: "u" | "w"; outer: -1 | 1 }, stack: DeckStack): Slab[] {
  const L = GARAGE_LOOK, p = 0.5, out: Slab[] = [];
  for (const pu of [[u[0], u[0] + p], [u[1] - p, u[1]]] as Span[]) {
    for (const pw of [[w[0], w[0] + p], [w[1] - p, w[1]]] as Span[]) out.push(garageBox(pu, pw, 0, top, L.band));
  }
  const inset = 1.6;
  out.push(garageBox([u[0] + inset, u[1] - inset], [w[0] + inset, w[1] - inset], 0, top - 0.4, "iron"));
  const line = face.axis === "u" ? (face.outer === 1 ? u[1] : u[0]) : (face.outer === 1 ? w[1] : w[0]);
  const across = face.axis === "u" ? w : u;
  const run: GarageRun = { axis: face.axis, face: line, outer: face.outer, along: across, knee: () => 0, bays: 1 };
  for (let y = stack.pitch / 2; y < top - 1.2; y += stack.pitch / 2) {
    const deckLevel = Math.abs(y / stack.pitch - Math.round(y / stack.pitch)) < 0.01;
    out.push(faceBox(run, across, -1.4, 0, y - 0.3, y, L.band)); // landing edge
    if (!deckLevel) out.push(faceBox(run, [across[0] + p, across[1] - p], -0.1, -0.05, y + 0.95, y + 1.0, L.cable)); // landing rail
    if (!deckLevel) out.push(faceBox(run, [across[0] + p, across[1] - p], -0.1, -0.05, y + 0.5, y + 0.54, L.cable));
  }
  out.push(garageBox(u, w, top - 0.4, top, L.band));
  return out;
}

/** Painted stall lines that run along w: one row of stripes `length` long in w (the w span), at `spacing` along u. */
export function roofStripesAcross(u: Span, w: Span, roof: number, spacing = 2.7, tone: SlabTone = "white"): Slab[] {
  const out: Slab[] = [];
  for (let at = u[0]; at <= u[1]; at += spacing) out.push(garageBox([at, at + 0.1], w, roof, roof + 0.015, tone));
  return out;
}

/** Temporary construction wrap: black mesh screen `gap` outside the face, scaffold posts every `bay` meters and two ledgers. */
export function constructionWrap(run: GarageRun, along: Span, bottom: (at: number) => number, top: number, gap = 1.2, bay = 2.1): Slab[] {
  const out: Slab[] = [];
  const steps = Math.max(1, Math.round((along[1] - along[0]) / bay));
  const step = (along[1] - along[0]) / steps;
  for (let i = 0; i < steps; i++) {
    const s: Span = [along[0] + i * step, along[0] + (i + 1) * step];
    const foot = bottom((s[0] + s[1]) / 2) - 0.3;
    out.push(faceBox(run, s, gap, gap + 0.03, foot, top, "stadiumScreen"));
    out.push(faceBox(run, [s[0], s[0] + 0.06], gap + 0.04, gap + 0.1, foot, top + 0.4, "olinShade"));
    out.push(faceBox(run, s, gap + 0.04, gap + 0.1, top - 0.05, top + 0.05, "olinShade"));
    out.push(faceBox(run, s, gap - 0.9, gap, top + 0.3, top + 0.36, "olinShade")); // ledger back to the face
  }
  return out;
}

/** Opening spans along `along` in `groups` evenly spaced groups of `per` openings `width` wide, split by `mullion` piers. */
export function groupedOpenings(along: Span, groups: number, per: number, width: number, mullion: number): Span[] {
  const out: Span[] = [];
  const pitch = (along[1] - along[0]) / groups, len = per * width + (per - 1) * mullion;
  for (let g = 0; g < groups; g++) {
    const start = along[0] + pitch * (g + 0.5) - len / 2;
    for (let i = 0; i < per; i++) out.push([start + i * (width + mullion), start + i * (width + mullion) + width]);
  }
  return out;
}

/** One row of punched openings: sill and head above the base, and the openings in it (the facade's list if left out). */
export interface PunchedRow { sill: number; head: number; openings?: Span[]; pane?: SlabTone }

/** Options for punchedFacade. */
export interface PunchedOptions {
  tone: SlabTone; // wall colour
  facade?: string; // textured wall kind for the solid parts instead of the flat tone (painted brick)
  upper?: { from: number; tone: SlabTone }; // a second tone above this height (metal panel top band)
  ground?: (at: number) => number; // ground above the base along the run; openings whose sill is under it plus `clear` stay solid
  clear?: number;
  mouths?: GarageMouth[]; // clear vehicle openings through the wall
  thickness?: number; // wall depth behind the face line
  joints?: { at: number[]; tone: SlabTone }; // thin proud panel joint lines at these heights
}

/** Solid garage wall with punched openings. The bottom band reaches below grade; the top is the parapet. */
export function punchedFacade(run: GarageRun, rows: PunchedRow[], openings: Span[], top: number, opts: PunchedOptions): Slab[] {
  const out: Slab[] = [];
  const t = opts.thickness ?? 0.3, clear = opts.clear ?? 0.4, mouths = opts.mouths ?? [];
  const ground = opts.ground ?? (() => -Infinity);
  const wall = (span: Span, y0: number, y1: number, foundation: boolean) => {
    if (y1 - y0 < 0.02 || span[1] - span[0] < 0.02) return;
    const cut = opts.upper && y0 < opts.upper.from && y1 > opts.upper.from ? opts.upper.from : undefined;
    if (cut !== undefined) { wall(span, y0, cut, foundation); wall(span, cut, y1, false); return; }
    const tone = opts.upper && y0 >= opts.upper.from - 0.01 ? opts.upper.tone : opts.tone;
    const box = faceBox(run, span, -t, 0, y0, y1, tone);
    const skinned: Slab = opts.facade && tone === opts.tone ? { ...box, facade: opts.facade } : box;
    out.push(foundation ? { ...skinned, foundation: true } : skinned);
  };
  // A wall piece, cut around any mouth that crosses its height.
  const piece = (span: Span, y0: number, y1: number, foundation = false) => {
    const hits = mouths.filter((m) => y0 < m.head && y1 > m.floor && overlaps(span, m.span));
    for (const part of cutSpan(span, hits.map((m) => m.span))) wall(part, y0, y1, foundation);
    for (const m of hits) {
      const inner: Span = [Math.max(span[0], m.span[0]), Math.min(span[1], m.span[1])];
      if (y0 < m.floor) wall(inner, y0, m.floor, foundation);
      if (y1 > m.head) wall(inner, m.head, y1, false);
    }
  };
  const sorted = [...rows].sort((a, b) => a.sill - b.sill);
  let below = 0;
  for (const row of sorted) {
    piece(run.along, below, row.sill, below === 0);
    const open = (row.openings ?? openings).filter((o) => ground((o[0] + o[1]) / 2) + clear <= row.sill);
    for (const part of cutSpan(run.along, open)) piece(part, row.sill, row.head);
    if (row.pane) for (const o of open) out.push(faceBox(run, o, -t - 0.06, -t + 0.04, row.sill, row.head, row.pane));
    below = row.head;
  }
  piece(run.along, below, top);
  for (const y of opts.joints?.at ?? []) out.push(faceBox(run, run.along, -0.02, 0.025, y - 0.02, y + 0.02, opts.joints!.tone));
  return out;
}

/** Glass curtain wall on a face: a dark pane with `cols` by `rows` metal mullion bars and a frame. */
export function curtainWall(run: GarageRun, along: Span, bottom: number, top: number, cols: number, rows: number, glass: SlabTone = "olinGlass", metal: SlabTone = "ingramMetal"): Slab[] {
  const out: Slab[] = [faceBox(run, along, -0.1, 0.04, bottom, top, glass)];
  const bar = 0.09;
  for (let i = 0; i <= cols; i++) {
    const at = along[0] + (along[1] - along[0]) * i / cols;
    const w = i === 0 || i === cols ? 0.2 : bar;
    out.push(faceBox(run, [Math.max(along[0], at - w / 2), Math.min(along[1], at + w / 2)], 0.04, 0.12, bottom, top, metal));
  }
  for (let j = 0; j <= rows; j++) {
    const y = bottom + (top - bottom) * j / rows;
    out.push(faceBox(run, along, 0.04, 0.12, Math.max(bottom, y - bar / 2), Math.min(top, y + bar / 2), metal));
  }
  return out;
}

/** Surface lot pay booth on a curb island: (u, w) centre, size along u and w, a flat roof with an overhang and yellow bollards. */
export function gateBooth(u: number, w: number, size: [number, number], ground: number): Slab[] {
  const [du, dw] = [size[0] / 2, size[1] / 2];
  const out: Slab[] = [
    garageBox([u - du - 0.6, u + du + 0.6], [w - dw - 0.4, w + dw + 0.4], ground - 0.2, ground + 0.15, "patio"), // curb island
    garageBox([u - du, u + du], [w - dw, w + dw], ground + 0.15, ground + 1.1, "white"),
    garageBox([u - du, u + du], [w - dw, w + dw], ground + 1.1, ground + 2.2, "towerGlassPale"), // window band
    garageBox([u - du - 0.15, u + du + 0.15], [w - dw - 0.15, w + dw + 0.15], ground + 2.2, ground + 2.45, "white"),
  ];
  for (const [bu, bw] of [[u - du - 0.4, w - dw - 0.2], [u - du - 0.4, w + dw + 0.2], [u + du + 0.4, w - dw - 0.2], [u + du + 0.4, w + dw + 0.2]] as [number, number][]) {
    out.push(garageBox([bu - 0.1, bu + 0.1], [bw - 0.1, bw + 0.1], ground + 0.15, ground + 1.15, "recYellow"));
  }
  return out;
}

/** Striped gate arm along w (or u) from a post at (u, w), `length` long toward `dir`, about a meter up. */
export function barrierArm(u: number, w: number, axis: "u" | "w", dir: -1 | 1, length: number, ground: number): Slab[] {
  const out: Slab[] = [garageBox([u - 0.2, u + 0.2], [w - 0.2, w + 0.2], ground, ground + 1.15, "slate")];
  const n = Math.max(2, Math.round(length / 0.6));
  for (let i = 0; i < n; i++) {
    const a = 0.2 + i * (length - 0.2) / n, b = 0.2 + (i + 1) * (length - 0.2) / n;
    const s: Span = dir === 1 ? [a, b] : [-b, -a];
    const tone: SlabTone = i % 2 ? "helipad" : "white";
    out.push(axis === "w"
      ? garageBox([u - 0.05, u + 0.05], [w + s[0], w + s[1]], ground + 0.95, ground + 1.05, tone)
      : garageBox([u + s[0], u + s[1]], [w - 0.05, w + 0.05], ground + 0.95, ground + 1.05, tone));
  }
  return out;
}

/**
 * Dark steel portal over a row of vehicle lanes (each lane a span along the run, listed in order): two posts at the
 * outer jambs from `floor`, a header fascia from `head` to `top`, a yellow clearance bar hung just under the head in
 * each lane, and a concrete island pier between neighbouring lanes. Signs go on the fascia separately.
 */
export function steelPortal(run: GarageRun, lanes: Span[], floor: number, head: number, top: number, proud = 0.5): Slab[] {
  const first = lanes[0]!, last = lanes[lanes.length - 1]!;
  const lo = Math.min(first[0], last[0]), hi = Math.max(first[1], last[1]);
  const post = 0.3;
  const out: Slab[] = [
    faceBox(run, [lo - post, lo], -0.2, proud, floor, top, "iron"),
    faceBox(run, [hi, hi + post], -0.2, proud, floor, top, "iron"),
    faceBox(run, [lo - post, hi + post], proud - 0.25, proud, head, top, "iron"),
  ];
  for (const lane of lanes) {
    out.push(faceBox(run, [lane[0] + 0.1, lane[1] - 0.1], proud - 0.45, proud - 0.35, head - 0.2, head - 0.02, "recYellow"));
  }
  const sorted = [...lanes].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < sorted.length; i++) {
    const gap: Span = [sorted[i - 1]![1], sorted[i]![0]];
    if (gap[1] - gap[0] > 0.1) {
      out.push(faceBox(run, gap, -0.6, proud - 0.3, floor, head, GARAGE_LOOK.band));
      out.push(faceBox(run, [gap[0] - 0.15, gap[1] + 0.15], -0.6, proud + 1.8, floor, floor + 0.18, GARAGE_LOOK.band)); // curb island nose
    }
  }
  return out;
}

/** Light louvre panel set proud of a solid wall: a frame and horizontal slats every `pitch` meters. */
export function louverPanel(run: GarageRun, along: Span, bottom: number, top: number, pitch = 0.18, tone: SlabTone = "white"): Slab[] {
  const out: Slab[] = [faceBox(run, along, 0, 0.03, bottom, top, "cobble")];
  const f = 0.08;
  out.push(faceBox(run, [along[0], along[0] + f], 0.03, 0.1, bottom, top, tone), faceBox(run, [along[1] - f, along[1]], 0.03, 0.1, bottom, top, tone));
  for (let y = bottom; y < top - 0.02; y += pitch) out.push(faceBox(run, along, 0.03, 0.09, y, Math.min(top, y + pitch * 0.55), tone));
  return out;
}

/*
 * Kensington Garage additions (all opt-in, new functions only):
 * - arcPanels(...): a run of thin panels following a polyline on the grid (a curved face cut into straight chords), each
 *   chord one turned Slab.
 * - arcDeckFacade(...): spandrel bands, knee wall, cable rails and columns along such a polyline, for a curved deck edge.
 */

/** A polyline face: points on the grid in order, and a point inside the building to tell which side is out. */
export interface ArcFace { points: [number, number][]; inside: [number, number] }

/** Thin panels along each chord of the face: near and far are offsets from the face line, positive outward. */
export function arcPanels(face: ArcFace, near: number, far: number, bottom: number, top: number, tone: SlabTone): Slab[] {
  const out: Slab[] = [];
  for (let i = 1; i < face.points.length; i++) {
    const [u0, w0] = face.points[i - 1]!, [u1, w1] = face.points[i]!;
    const du = u1 - u0, dw = w1 - w0, len = Math.hypot(du, dw);
    if (len < 0.05) continue;
    let nu = -dw / len, nw = du / len; // one of the two normals; flip it to point away from the inside point
    const mu = (u0 + u1) / 2, mw = (w0 + w1) / 2;
    if ((face.inside[0] - mu) * nu + (face.inside[1] - mw) * nw > 0) { nu = -nu; nw = -nw; }
    const off = (near + far) / 2, depth = far - near;
    const cu = mu + nu * off, cw = mw + nw * off;
    const turn = Math.atan2(dw, du) * 180 / Math.PI - 90; // the box's w axis runs along the chord
    out.push({ u: [cu - depth / 2, cu + depth / 2], w: [cw - len / 2 - 0.02, cw + len / 2 + 0.02], y0: bottom, h: top - bottom, tone, turn });
  }
  return out;
}

/** Open deck edge along a curved face: bands per deck, a knee wall with cap, three cable rails per slot and a column every `columnEvery` points. */
export function arcDeckFacade(face: ArcFace, stack: DeckStack, knee: number, columnEvery = 2, kneeTone: SlabTone = GARAGE_LOOK.brick): Slab[] {
  const L = GARAGE_LOOK, out: Slab[] = [];
  const g0 = stack.ground ?? 0;
  for (let k = 1; k <= stack.decks; k++) {
    const y = g0 + k * stack.pitch;
    out.push(...arcPanels(face, -L.bandDepth, 0, y - stack.below, y + stack.above, L.band));
  }
  out.push(...arcPanels(face, -0.3, L.brickProud, 0, knee, kneeTone).map((s): Slab => ({ ...s, foundation: true })));
  out.push(...arcPanels(face, -0.3, L.brickProud + 0.04, knee, knee + L.cap, L.band));
  for (let k = 0; k < stack.decks; k++) {
    const lo = Math.max(g0 + k * stack.pitch + (k === 0 ? 0 : stack.above), knee + L.cap);
    const hi = g0 + (k + 1) * stack.pitch - stack.below;
    if (hi - lo < 0.45) continue;
    for (let c = 1; c <= 3; c++) {
      const y = lo + (hi - lo) * c / 4;
      out.push(...arcPanels(face, -0.22, -0.18, y - 0.02, y + 0.02, L.cable));
    }
  }
  const roofTop = g0 + stack.decks * stack.pitch + stack.above;
  face.points.forEach(([u, w], i) => {
    if (i % columnEvery !== 0 && i !== face.points.length - 1) return;
    out.push(garageBox([u - L.column / 2, u + L.column / 2], [w - L.column / 2, w + L.column / 2], knee, roofTop, L.band));
  });
  return out;
}

/*
 * Brick garage additions (unnamed brick garage way/823263997 first; all opt-in, new functions only):
 * - WallLayer, WallOpening, layeredWall(...): a solid wall built from horizontal material layers (each a flat tone or
 *   a textured wall kind), with rectangular openings cut through every layer they cross.
 * - ironGrille(...): a square bar grille closing an opening, with a heavier frame and a heavier bar every few cells.
 * - picketRail(...): a steel rail with vertical pickets, a top and a bottom rail, set just behind the face line.
 * - arcPicketRail(...): the same rail along a curved polyline face (a balcony that bows out).
 */

/** One horizontal material layer of a layered wall, bottom and top above the base. facade: a textured wall kind. */
export interface WallLayer { bottom: number; top: number; tone: SlabTone; facade?: string; proud?: number }

/** A rectangular opening through a layered wall: span along the run, sill and head above the base. */
export interface WallOpening { span: Span; sill: number; head: number }

/** Solid wall of stacked layers, `thickness` behind the face, cut around the openings. The lowest layer is a foundation. */
export function layeredWall(run: GarageRun, layers: WallLayer[], openings: WallOpening[], thickness = 0.3): Slab[] {
  const out: Slab[] = [];
  const lowest = Math.min(...layers.map((l) => l.bottom));
  for (const layer of layers) {
    // Slice the layer at every sill and head inside it, so each slice is cut by the openings that cover it whole.
    const ys = new Set<number>([layer.bottom, layer.top]);
    for (const o of openings) for (const y of [o.sill, o.head]) if (y > layer.bottom && y < layer.top) ys.add(y);
    const sorted = [...ys].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      const y0 = sorted[i - 1]!, y1 = sorted[i]!;
      if (y1 - y0 < 0.01) continue;
      const cuts = openings.filter((o) => o.sill < y1 - 0.001 && o.head > y0 + 0.001).map((o) => o.span);
      for (const part of cutSpan(run.along, cuts)) {
        const box = faceBox(run, part, -thickness, layer.proud ?? 0, y0, y1, layer.tone);
        const skinned: Slab = layer.facade ? { ...box, facade: layer.facade } : box;
        out.push(layer.bottom === lowest ? { ...skinned, foundation: true } : skinned);
      }
    }
  }
  return out;
}

/** Square bar grille in an opening: bars every `cell` meters both ways, a heavier bar every `heavy` cells, and a frame. */
export function ironGrille(run: GarageRun, along: Span, bottom: number, top: number, cell = 0.3, heavy = 4, tone: SlabTone = "iron"): Slab[] {
  const out: Slab[] = [];
  const near = -0.12, far = -0.08, bar = 0.025, frame = 0.07;
  out.push(faceBox(run, [along[0], along[0] + frame], near - 0.02, far, bottom, top, tone));
  out.push(faceBox(run, [along[1] - frame, along[1]], near - 0.02, far, bottom, top, tone));
  out.push(faceBox(run, along, near - 0.02, far, top - frame, top, tone));
  const cols = Math.max(1, Math.round((along[1] - along[0]) / cell));
  for (let i = 1; i < cols; i++) {
    const at = along[0] + (along[1] - along[0]) * i / cols, half = i % heavy === 0 ? bar * 1.8 : bar / 2;
    out.push(faceBox(run, [at - half, at + half], near, far, bottom, top, tone));
  }
  const rows = Math.max(1, Math.round((top - bottom) / cell));
  for (let j = 1; j < rows; j++) {
    const y = bottom + (top - bottom) * j / rows, half = j % heavy === 0 ? bar * 1.8 : bar / 2;
    out.push(faceBox(run, along, near, far, y - half, y + half, tone));
  }
  return out;
}

/** Steel picket rail across an opening: top and bottom rails and pickets every `spacing` meters, from `floor` up `height`. */
export function picketRail(run: GarageRun, along: Span, floor: number, height = 1.1, spacing = 0.14, tone: SlabTone = "iron"): Slab[] {
  const out: Slab[] = [
    faceBox(run, along, -0.2, -0.12, floor + height - 0.05, floor + height, tone),
    faceBox(run, along, -0.2, -0.12, floor + 0.08, floor + 0.12, tone),
  ];
  const n = Math.max(1, Math.round((along[1] - along[0]) / spacing));
  for (let i = 1; i < n; i++) {
    const at = along[0] + (along[1] - along[0]) * i / n;
    out.push(faceBox(run, [at - 0.012, at + 0.012], -0.18, -0.14, floor + 0.08, floor + height - 0.05, tone));
  }
  return out;
}

/** Picket rail along a curved polyline face: top and bottom rails on each chord and a picket every `spacing` meters. */
export function arcPicketRail(face: ArcFace, floor: number, height = 1.1, spacing = 0.14, tone: SlabTone = "iron"): Slab[] {
  const out: Slab[] = [...arcPanels(face, -0.04, 0, floor + height - 0.05, floor + height, tone), ...arcPanels(face, -0.04, 0, floor + 0.08, floor + 0.12, tone)];
  for (let i = 1; i < face.points.length; i++) {
    const [u0, w0] = face.points[i - 1]!, [u1, w1] = face.points[i]!;
    const n = Math.max(1, Math.round(Math.hypot(u1 - u0, w1 - w0) / spacing));
    for (let k = 0; k < n; k++) {
      const u = u0 + (u1 - u0) * k / n, w = w0 + (w1 - w0) * k / n;
      out.push(garageBox([u - 0.012, u + 0.012], [w - 0.012, w + 0.012], floor + 0.08, floor + height - 0.05, tone));
    }
  }
  return out;
}

/*
 * Raised surface deck additions (unnamed deck way/682961621 first; all opt-in, new functions only, plus an optional
 * trailing stripe tone on roofStripes and roofStripesAcross that defaults to the old white):
 * - wheelStops(...): precast wheel stops, one per stall, in a row along u.
 * - bollards(...): short posts at points on the grid.
 * - panelJoints(...): thin proud vertical joint strips along a solid parapet or retaining face.
 */

/** Precast wheel stops along u, one in the middle of each stall `spacing` apart, centred on w `at`, `length` long across w. */
export function wheelStops(u: Span, at: number, floor: number, spacing = 2.7, length = 1.8, tone: SlabTone = "towerConcrete"): Slab[] {
  const out: Slab[] = [];
  for (let s = u[0]; s + spacing <= u[1] + 0.01; s += spacing) {
    const mid = s + spacing / 2;
    out.push(garageBox([mid - length / 2, mid + length / 2], [at - 0.09, at + 0.09], floor, floor + 0.13, tone));
  }
  return out;
}

/** Short square posts (bollards) at grid points, `height` tall from `floor`. */
export function bollards(points: [number, number][], floor: number, height = 1.0, tone: SlabTone = "recYellow"): Slab[] {
  return points.map(([u, w]) => garageBox([u - 0.11, u + 0.11], [w - 0.11, w + 0.11], floor, floor + height, tone));
}

/** Vertical joint strips every `every` meters along a solid face, from bottom to top, slightly proud of the face line. */
export function panelJoints(run: GarageRun, bottom: number, top: number, every: number, tone: SlabTone = "cobble"): Slab[] {
  const out: Slab[] = [];
  const n = Math.round((run.along[1] - run.along[0]) / every);
  for (let i = 1; i < n; i++) {
    const at = run.along[0] + (run.along[1] - run.along[0]) * i / n;
    out.push(faceBox(run, [at - 0.025, at + 0.025], -0.01, 0.02, bottom, top, tone));
  }
  return out;
}
