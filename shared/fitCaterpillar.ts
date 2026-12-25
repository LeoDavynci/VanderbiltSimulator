import type { FittedBeam, FittedSign, Fence, Massing, Ramp, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { caterpillarPlaza, closed, run } from "./caterpillarPlaza";
import { onWall, quad, type Wall } from "./garlandKit";
import { strip } from "./esbWalls";
import { box, clockwise, inset, planVolume, type Plan } from "./wallBands";

// Caterpillar Financial Center (way/592153817), grid 58.8: u runs toward the Loews tower, w toward West End Avenue. Corners were solved
// from pairs of Google Earth frames, the site from the 2026 aerial, heights from the lidar (tower roof 53.0, podium 14.7 to 15.2).
// The parking deck is fitCaterpillarGarage.ts, the plaza and its stripes caterpillarPlaza.ts. The tower mirrors about both middle lines.
const MID_U = 78.8, MID_W = -205.05;
const ROOF = 53, PARAPET = 53.5, FLOOR = 4.26, SILL = 14.75, RIBBON = 2.4;
const PODIUM = 14.75, CORNICE = 15.2, LOGGIA = 8.4, DECK = 4.3; // DECK: the parking deck behind the tower
const FRONT = -185.6, REAR = -224.5, LOW = 46.35;

const mirrorU = (path: Plan): Plan => path.map(([u, w]): [number, number] => [2 * MID_U - u, w]).reverse();
const mirrorW = (path: Plan): Plan => path.map(([u, w]): [number, number] => [u, 2 * MID_W - w]).reverse();
const floors = Array.from({ length: 9 }, (_, k) => SILL + k * FLOOR);

// Quarter of the tower's outline, West End side toward the low u end.
const quarter: Plan = [[64.3, FRONT + 1.2], [64.3, FRONT], [50.35, FRONT], [50.35, -190.5], [LOW, -190.5]];
const south: Plan = [...mirrorU(quarter), ...quarter];
const TOWER = clockwise([...south, ...mirrorW(south)]);

function towerWalls(): { bands: WallBand[]; slabs: Slab[]; volumes: Volume[] } {
  const bands: WallBand[] = [], slabs: Slab[] = [], volumes: Volume[] = [];
  // Bars a little wider than the real 0.1 m, or they break into dots across the street.
  const look = { glass: "cobalt", calm: 0.6, frame: "iron", bar: 0.15 } as const;
  const ribbon = (path: Plan, y: number[], h = RIBBON): void => { bands.push({ path, y, h, ...look, pitch: 1.05, rails: [0.42] }); };
  // Double cross bars twice a floor, as on the street photos.
  const curtain = (path: Plan, from: number, top = ROOF): void => {
    const n = Math.round((top - from) / FLOOR), h = (top - from) / n;
    bands.push({ path, y: Array.from({ length: n }, (_, k) => from + k * h), h, ...look, pitch: 1.05, rails: [0.5, h / 2, h / 2 + 0.5] });
  };
  const pier = (wall: Wall, along: [number, number], out: number, y0: number, top: number, tone: SlabTone = "catPrecast"): void => {
    slabs.push(onWall(wall, along, [-0.3, out], y0, top - y0, { tone }), quad(wall, [(along[0] + along[1]) / 2 - 0.2, (along[0] + along[1]) / 2 + 0.2], out + 0.05, top - 1.1, 0.4, "bakerDark"));
  };
  for (const back of [false, true]) {
    const flipW = (p: Plan): Plan => back ? mirrorW(p) : p, foot = back ? DECK : SILL;
    const wall: Wall = { axis: "w", at: back ? REAR : FRONT, out: back ? -1 : 1 };
    const rows = back ? [...floors, 9.5] : floors;
    for (const far of [false, true]) {
      const place = (p: Plan): Plan => flipW(far ? mirrorU(p) : p);
      const span = (a: number, b: number): [number, number] => far ? [2 * MID_U - b, 2 * MID_U - a] : [a, b];
      // Set back a little, so the bars do not stand out at the corner.
      ribbon(place([[55.1, FRONT - 0.05], [50.4, FRONT - 0.05], [50.4, -190.55], [47.7, -190.55]]), floors);
      ribbon(place([[63.8, FRONT], [56.5, FRONT]]), rows);
      if (back) { ribbon(place([[55.1, FRONT], [50.4, FRONT]]), [9.5], 2.6); ribbon(place([[63.8, FRONT], [56.5, FRONT]]), [4.5], 3.7); ribbon(place([[55.1, FRONT], [50.4, FRONT]]), [4.5], 3.7); }
      pier(wall, span(55.1, 56.5), 0.3, foot, 53.5);
      pier(wall, span(64, 65.6), 1.7, foot, 53.6);
      pier(wall, span(73, 74.4), back ? 2.4 : 2.6, foot, 53.7, back ? "catPrecast" : "catFin");
      curtain(place([[73, FRONT + 1.2], [65.6, FRONT + 1.2]]), foot);
    }
    curtain(flipW([[83.2, FRONT + 1.2], [74.4, FRONT + 1.2]]), back ? 9.4 : 8.3);
    // Parapet over the precast blocks.
    for (const [a, b] of [[50.35, 64.3], [93.3, 107.25]] as const) slabs.push(onWall(wall, [a, b], [-0.35, 0.05], ROOF - 0.1, PARAPET - ROOF + 0.1, { tone: "catPrecast" }));
    slabs.push(onWall(wall, [65.6, 92], [0.85, 1.3], ROOF - 0.05, 0.3, { tone: "catDark" }));
  }
  for (const far of [false, true]) {
    const at = far ? 2 * MID_U - LOW : LOW, wall: Wall = { axis: "u", at, out: far ? 1 : -1 }, foot = far ? PODIUM : 9.3;
    const place = (p: Plan): Plan => far ? mirrorU(p) : p;
    for (const back of [false, true]) {
      const flip = (a: number, b: number): [number, number] => back ? [2 * MID_W - b, 2 * MID_W - a] : [a, b];
      const path = place([[LOW, -191.8], [LOW, -199.1]]);
      curtain(back ? mirrorW(path) : path, foot);
      pier(wall, flip(-191.8, -190.45), 0.35, back && !far ? 7.4 : foot, 53.5);
      pier(wall, flip(-200.7, -199.1), 0.9, foot, 53.5);
      // Notch parapets.
      const [n0, n1] = flip(-190.5, -185.6), inner = far ? 107.25 : 50.35;
      slabs.push({ u: far ? [inner - 0.35, inner + 0.05] : [inner - 0.05, inner + 0.35], w: [n0, n1], y0: ROOF - 0.1, h: 0.6, tone: "catPrecast" });
      const [p0, p1] = back ? [-219.6, -219.25] : [-190.85, -190.5];
      slabs.push({ u: far ? [107.25, 111.25] : [LOW, 50.35], w: [p0, p1], y0: ROOF - 0.1, h: 0.6, tone: "catPrecast" });
    }
    slabs.push(onWall(wall, [-218.3, -191.8], [-0.3, 0.1], ROOF - 0.05, 0.3, { tone: "catDark" }));
    // Glass box between the piers. The top floor sits back behind its ledge.
    const LEDGE = 49.1, out = 1.8, reach: [number, number] = far ? [at - 0.2, at + out] : [at - out, at + 0.2];
    volumes.push(box(reach, [-209.35, -200.75], LEDGE - 0.35, { y0: foot, solidWall: "stadiumCharcoal", roofColor: "catWingRoof" }));
    slabs.push(onWall(wall, [-209.5, -200.6], [out - 0.25, out + 0.12], LEDGE - 0.35, 0.5, { tone: "catDrop" }));
    curtain(place([[LOW, -200.75], [LOW - out, -200.75], [LOW - out, -209.35], [LOW, -209.35]]), foot, LEDGE - 0.4);
    ribbon(place([[LOW, -200.75], [LOW, -209.35]]), [LEDGE + 0.3], 3.5);
  }
  // Foot of the low u wall over the yard: pale beam, then dark openings beside the dock.
  slabs.push({ u: [45.9, 46.5], w: [-219.6, -190.5], y0: 7.4, h: 1.95, tone: "catPrecast" });
  bands.push({ path: [[LOW, -209.6], [LOW, -219.2]], y: [1.5], h: 5.9, glass: "night", open: true, frame: "iron", pitch: 4.8 });
  // Rear vestibule on the deck.
  volumes.push(box([73.8, 83.9], [-230.1, -225.5], 9.1, { solidWall: "catFin", roofColor: "catBeige" }));
  slabs.push({ u: [73.5, 84.2], w: [-230.4, -225.6], y0: 8.8, h: 0.6, tone: "catFin" });
  bands.push({ path: [[74.6, -230.1], [83.1, -230.1]], y: [DECK], h: 4.2, ...look, pitch: 1.4, rails: [2.5] });
  return { bands, slabs, volumes };
}

type Span = readonly [number, number];
const PODIUM_FRONT: Span[] = [[84.1, 85.6], [87, 91.7], [92.9, 100.8], [102.1, 110.1], [111.2, 113.4]];
const WING_FRONT: Span[] = [[29.3, 31], [32.4, 36.9], [38.6, 39.8], [41.6, 46], [47.7, 52], [53.5, 55.1], [56.8, 61.1], [62.9, 64.5]];
const WING_END: Span[] = [[-178.6, -173.5], [-172.4, -170.7], [-169.3, -164.4], [-163.3, -161.6]];
const LOEWS_END: Span[] = [[-222.8, -219.4], [-217.8, -212.6], [-211.2, -209.6], [-208.4, -201.1], [-199.9, -198.3], [-196.9, -191.6], [-190.2, -185.5], [-184, -182.3]];
const BLOCK: Plan = [[114.5, -181.3], [83.1, -181.3], [83.1, -184.7], [74.5, -184.7], [74.5, -181.3], [65.6, -181.3], [65.6, -160.5], [28.2, -160.5], [28.2, -182.3], [32.7, -182.3], [32.7, -192.2], [48, -192.2], [48, -218], [52, -218], [52, -222], [108, -222], [108, -224.5], [114.5, -224.5]];

function podium(): { volumes: Volume[]; bands: WallBand[]; slabs: Slab[]; fences: Fence[] } {
  const bands: WallBand[] = [], slabs: Slab[] = [], fences: Fence[] = [];
  /** One face: windows above, an open loggia between the piers below, up to where the wall is solid. */
  const face = (wall: Wall, from: number, to: number, windows: readonly Span[], foot: number, open: (s: Span) => boolean = () => true): void => {
    const lit = (a: number, b: number): Plan => {
      const flip = wall.axis === "w" ? wall.out > 0 : wall.out < 0, [p, q] = flip ? [b, a] : [a, b];
      return wall.axis === "w" ? [[p, wall.at], [q, wall.at]] : [[wall.at, p], [wall.at, q]];
    };
    for (const [a, b] of windows) bands.push({ path: lit(a, b), y: [9.8], h: 3.4, glass: "cobalt", calm: 0.55, frame: "iron", bar: 0.13, pitch: b - a > 3 ? 2.4 : 1.8, rails: [0.55, 2.85] });
    const edges = [from, ...windows.flat(), to];
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i]!, b = edges[i + 1]!;
      slabs.push(onWall(wall, [a, b], [-0.8, 0.14], foot, 14 - foot, { tone: "catGranite" }));
      if (b - a < 2.1) slabs.push(quad(wall, [(a + b) / 2 - 0.22, (a + b) / 2 + 0.22], 0.22, 13.45, 0.42, "bakerMetal"));
    }
    for (const s of windows) if (open(s)) {
      const at = wall.at - wall.out * 0.3;
      fences.push({ points: wall.axis === "w" ? [[s[0], at], [s[1], at]] : [[at, s[0]], [at, s[1]]], y: foot, height: 1.05, pitch: 0.3, tone: "iron" });
    } else slabs.push(onWall(wall, s, [-0.8, 0], foot, LOGGIA - foot, { tone: "catGranite" }));
  };
  const front: Wall = { axis: "w", at: -181.3, out: 1 }, street: Wall = { axis: "w", at: -160.5, out: 1 };
  const WING = 5.5;
  face(front, 83.1, 114.5, PODIUM_FRONT, 4.4);
  face(front, 65.6, 74.5, [[66.7, 70.2], [71.5, 73.1]], 4.4);
  face(street, 28.2, 65.6, WING_FRONT, WING);
  face({ axis: "u", at: 65.6, out: 1 }, -181.3, -160.5, WING_END, WING);
  face({ axis: "u", at: 28.2, out: -1 }, -182.3, -160.5, [[-182, -180.1], [-179, -174], ...WING_END.slice(1)], WING);
  face({ axis: "u", at: 114.5, out: 1 }, -224.5, -181.3, LOEWS_END, 4.6, (s) => s[0] > -212);
  bands.push({ path: [[108.8, -224.5], [112.8, -224.5]], y: [9.8], h: 3.4, glass: "cobalt", calm: 0.55, frame: "iron", bar: 0.13, pitch: 2, rails: [0.55, 2.85] });

  // Shop glass at the back of the loggias.
  const back: Pick<WallBand, "glass" | "frame" | "rails" | "calm"> = { glass: "night", calm: 0.88, frame: "iron", rails: [2.6] };
  bands.push({ path: [[111, -185.35], [93.7, -185.35]], y: [4.5], h: 3.8, pitch: 1.9, ...back }, { path: [[93.4, -184.2], [84.3, -184.2]], y: [4.5], h: 3.8, pitch: 1.9, ...back }, { path: [[112, -212], [112, -186]], y: [4.6], h: 3.7, pitch: 2, ...back });
  const volumes: Volume[] = [
    planVolume(clockwise(BLOCK), CORNICE - 0.45, { y0: LOGGIA, solidWall: "catGranite", roofColor: "catWingRoof" }),
    // Floors of the loggias stand on granite.
    box([65.6, 114.5], [-222, -181.3], 4.4, { outline: clockwise([[114.5, -181.3], [83.1, -181.3], [83.1, -184.7], [74.5, -184.7], [74.5, -181.3], [65.6, -181.3], [65.6, -222], [114.5, -222]]), solidWall: "catGranite", roofColor: "catPodiumRoof" }),
    box([28.2, 65.6], [-182.3, -160.5], WING, { solidWall: "catGranite", roofColor: "catPodiumRoof" }),
    box([31.6, 62.4], [-182.2, -163.7], LOGGIA + 0.1, { solidWall: "libraryDarkGlass" }),
    box([84.8, 111.9], [-222, -185.4], LOGGIA + 0.1, { solidWall: "catGranite" }),
    // The tower steps out behind these bays: granite hides its pale precast.
    box([83.2, 93.6], [-186, -184.25], LOGGIA + 0.1, { solidWall: "catGranite" }),
    box([65.4, 74.4], [-186, -184.25], LOGGIA + 0.1, { solidWall: "catGranite" }),
    // Side walls of the entrance, down to the ground.
    box([74.1, 74.5], [-184.7, -181.4], LOGGIA + 0.1, { solidWall: "catGranite" }),
    box([83.1, 83.5], [-184.7, -181.4], LOGGIA + 0.1, { solidWall: "catGranite" }),
    box([32.7, 47], [-192.2, -182.3], LOGGIA + 0.1, { solidWall: "catGranite" }),
    box([107.4, 114.4], [-224.4, -212.2], LOGGIA + 0.1, { solidWall: "catGranite" }),
  ];
  // Stepped cornice all round, and the brown edge of the roof.
  const edge = clockwise(BLOCK), outside = closed(inset(edge, 0.1));
  slabs.push(...run(outside, 0.5, { y0: 14.35, h: CORNICE - 14.35, tone: "catGranite" }), ...run(closed(inset(edge, 0)), 0.42, { y0: 14.02, h: 0.35, tone: "catGranite" }));
  // Roof of the wing: joint, air unit, curbs.
  slabs.push({ u: [28.8, 64.8], w: [-182.5, -182.3], y0: PODIUM, h: 0.06, tone: "catPodiumRoof" }, { u: [40.7, 42], w: [-188.2, -185.1], y0: PODIUM + 0.2, h: 0.9, tone: "bakerMetal" }, { u: [41, 41.7], w: [-189.6, -188.2], y0: PODIUM + 0.3, h: 0.6, tone: "garlandMetal" },
    { u: [44.2, 45.6], w: [-191.6, -190.5], y0: PODIUM, h: 0.4, tone: "bakerMetal" }, { u: [41.6, 43], w: [-191.6, -190.5], y0: PODIUM, h: 0.4, tone: "bakerMetal" });
  return { volumes, bands, slabs, fences };
}

const SCREEN: Plan = [[68, -187.95], [63.1, -190.6], [59.3, -194.7], [59.4, -215.5], [98.5, -215.5], [98.5, -194.7], [94.5, -190.6], [89.5, -187.95]];

function roof(): { volumes: Volume[]; slabs: Slab[]; tubes: Tube[]; beams: FittedBeam[]; bands: WallBand[]; signs: FittedSign[] } {
  const TOP = 58.3, slabs: Slab[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [];
  const volumes: Volume[] = [
    planVolume(clockwise(strip([...SCREEN].reverse(), 0.22)), TOP, { y0: ROOF, solidWall: "catScreen", roofColor: "catWhite" }),
    box([68, 89.5], [-188.2, -187.85], TOP + 0.1, { y0: ROOF, solidWall: "white", roofColor: "catWhite" }),
    box([73.3, 83.2], [-209.8, -200.3], 58.5, { y0: ROOF, solidWall: "medCream", roofColor: "catPodiumRoof" }),
    planVolume(clockwise([[73.3, -209.5], [61.7, -209.5], [61.7, -200.2], [65.3, -200.2], [65.3, -197.6], [73.3, -197.6]]), 57.4, { y0: ROOF, solidWall: "medCream", roofColor: "catPodiumRoof" }),
  ];
  // Seams of the roof membrane run along the building, about 3 m apart in the aerial.
  for (let w = MID_W - 18; w <= MID_W + 18; w += 3) { const cut = Math.abs(w - MID_W) > 14.5 ? 4 : 0; slabs.push({ u: [LOW + cut + 0.2, 2 * MID_U - LOW - cut - 0.2], w: [w - 0.07, w + 0.07], y0: ROOF, h: 0.1, tone: "catPodiumRoof" }); }
  // Seams of the ribbed metal, one flat strip each.
  SCREEN.slice(1).forEach(([u1, w1], i) => {
    const [u0, w0] = SCREEN[i]!, len = Math.hypot(u1 - u0, w1 - w0), turn = Math.atan2(w1 - w0, u1 - u0) * 180 / Math.PI;
    for (let d = 0.6; d < len; d += 1.2) {
      const out = 0.05 / len, u = u0 + (u1 - u0) * d / len - (w1 - w0) * out, w = w0 + (w1 - w0) * d / len + (u1 - u0) * out;
      slabs.push({ u: [u - 0.04, u + 0.04], w: [w - 0.02, w + 0.02], turn, only: "+w", y0: ROOF, h: TOP - ROOF, tone: "bakerMetal" }, { u: [u - 0.04, u + 0.04], w: [w - 0.02, w + 0.02], turn, only: "-w", y0: ROOF, h: TOP - ROOF, tone: "bakerMetal" });
    }
    // Braces behind the panels.
    if (i > 1 && i < 5) for (let d = 1.8; d < len; d += 3.6) {
      const u = u0 + (u1 - u0) * d / len, w = w0 + (w1 - w0) * d / len, nu = (w1 - w0) / len, nw = -(u1 - u0) / len;
      const side = (u - 79) * nu + (w + 203) * nw > 0 ? -1 : 1;
      beams.push({ from: [u + nu * side * 0.3, w + nw * side * 0.3, 57.4], to: [u + nu * side * 2.1, w + nw * side * 2.1, ROOF], width: 0.1, depth: 0.1, tone: "garlandMetal" });
    }
  });
  // Pale panels in a dark grid on the inside.
  const inside = inset(clockwise(SCREEN), 0.32);
  const bands: WallBand[] = [{ path: [...inside, inside[0]!].reverse(), y: [ROOF + 0.3], h: 4.8, glass: "smoke", frame: "iron", pitch: 1.35, panels: 1, rails: [1.2, 2.4, 3.6] }];
  // Cooling tower with two fans.
  slabs.push({ u: [83.4, 91.6], w: [-208.2, -201.6], y0: ROOF + 0.6, h: 4.5, tone: "bakerMetal" }, { u: [83.6, 91.4], w: [-208, -201.8], y0: ROOF, h: 0.6, tone: "catDark" }, { u: [83.3, 91.7], w: [-201.65, -201.5], y0: ROOF + 1, h: 2.6, tone: "catPodiumRoof" });
  for (const u of [89.4, 85.2]) {
    tubes.push({ from: [u, -205, 58.1], to: [u, -205, 58.6], radius: 1.6, tone: "bakerMetal", mouth: "garlandInside" });
    for (const turn of [20, 80, 140]) slabs.push({ u: [u - 0.16, u + 0.16], w: [-206.45, -203.55], turn, y0: 58.62, h: 0.05, tone: "bakerWhite" });
  }
  for (const w of [-198.4, -195.4]) {
    slabs.push({ u: [85.3, 90], w: [w, w + 1.2], y0: ROOF, h: 1.4, tone: "bakerWhite" });
    for (let k = 0; k < 4; k++) tubes.push({ from: [85.9 + k * 1.15, w + 0.6, 54.4], to: [85.9 + k * 1.15, w + 0.6, 54.5], radius: 0.42, tone: "bakerMetal", mouth: "garlandInside" });
  }
  // Air handlers, ducts and pipes.
  slabs.push({ u: [68, 74.3], w: [-213.7, -211.4], y0: ROOF + 0.4, h: 2.6, tone: "garlandMetal" }, { u: [74.3, 77.6], w: [-213.4, -210], y0: ROOF + 0.4, h: 1.6, tone: "bakerMetal" }, { u: [62.1, 64], w: [-210.4, -201.8], y0: 57.4, h: 1.2, tone: "bakerWhite" },
    { u: [61.7, 64.4], w: [-213.4, -210.4], y0: ROOF + 0.4, h: 4.6, tone: "bakerMetal" }, { u: [92.6, 94.7], w: [-212.6, -208], y0: ROOF, h: 2, tone: "bakerMetal" }, { u: [77.2, 79.4], w: [-200.3, -196.2], y0: ROOF, h: 1.1, tone: "bakerMetal" });
  for (const w of [-211.1, -210.6]) tubes.push({ from: [77.6, w, 54.6], to: [87, w, 54.6], radius: 0.17, tone: "bakerWhite" });
  for (const u of [92.2, 91.9]) tubes.push({ from: [u, -201.6, 54.2], to: [u, -194.8, 54.2], radius: 0.12, tone: "bakerWhite" });
  tubes.push({ from: [94, -201.7, ROOF], to: [94, -201.7, 54.4], radius: 0.6, tone: "bakerWhite" }, { from: [66.8, -208, 57.4], to: [66.8, -208, 58.1], radius: 0.5, tone: "bakerWhite" }, { from: [66.8, -202, 57.4], to: [66.8, -202, 58.1], radius: 0.4, tone: "bakerWhite" });
  slabs.push(quad({ axis: "w", at: -200.3, out: 1 }, [76, 77.1], 0.03, ROOF + 1.2, 2.1, "catGranite"), quad({ axis: "w", at: -197.6, out: 1 }, [70.6, 72], 0.03, ROOF + 0.2, 2.2, "catDark"));
  // The A of the word stands on a yellow triangle.
  const signs: FittedSign[] = [
    { u: 78.65, w: -187.8, axis: "w", y0: 55.4, width: 13.4, height: 3.2, text: "CATERPILLAR", bg: "transparent", fg: "#17181a", fontScale: 1.5 },
    { u: 74.1, w: -187.76, axis: "w", y0: 55.1, width: 3.4, height: 3.4, text: "\u25b2", bg: "transparent", fg: "#e8a91c", fontScale: 1.6 },
  ];
  return { volumes, slabs, tubes, beams, bands, signs };
}

/** Entrance under the canopy, the loading dock and the yard behind the wing. */
function groundLevel(): { slabs: Slab[]; ramps: Ramp[]; bands: WallBand[]; fences: Fence[]; signs: FittedSign[]; tubes: Tube[] } {
  const steel: SlabTone = "bakerMetal", ramps: Ramp[] = [];
  // Canopy: a metal sheet that swoops down from the glass and runs out level.
  for (const [w0, w1, y0, y1] of [[-184.4, -183.4, 10.2, 9.3], [-183.4, -182.2, 9.3, 8.75], [-182.2, -179.7, 8.75, 8.45]] as const)
    ramps.push({ u: [74.3, 83.3], w: [w0, w1], y: [y0, y1], axis: "w", canopyThickness: 0.35, tone: "garlandMetal" });
  const tubes: Tube[] = [], slabs: Slab[] = [
    { u: [74.2, 83.4], w: [-179.85, -179.6], y0: 7.95, h: 0.55, tone: steel }, { u: [74.5, 83.1], w: [-184.4, -179.8], y0: 7.85, h: 0.15, tone: "white" },
    { u: [74.4, 83.2], w: [-184.5, -184.38], y0: 3.5, h: 4.9, tone: "catDark" }, // behind the doors
    // Loading dock: pale canopy, platform, two dark roll-up doors with ribs.
    { u: [42.9, 46.4], w: [-209.6, -192.8], y0: 8.1, h: 1.5, tone: "catPrecast" }, { u: [43.1, 46.3], w: [-209.4, -193], y0: 9.6, h: 0.05, tone: "catWingRoof" },
    { u: [44.2, 46.4], w: [-209.6, -192.4], y0: 0, h: 3.7, tone: "catDeck" }, { u: [44.05, 44.25], w: [-209.6, -192.4], y0: 3.3, h: 0.4, tone: "catDark" },
    ...[-206.6, -202.4, -198.2].flatMap((w): Slab[] => [{ u: [46.05, 46.38], w: [w - 1.5, w + 1.5], y0: 3.7, h: 3.4, tone: "stadiumCharcoal" }, ...[0.7, 1.4, 2.1, 2.8].map((y): Slab => ({ u: [45.98, 46.1], w: [w - 1.5, w + 1.5], y0: 3.7 + y, h: 0.08, tone: steel })),
      ...[w - 1.65, w + 1.65].map((at): Slab => ({ u: [45.95, 46.38], w: [at - 0.12, at + 0.12], y0: 3.7, h: 3.5, tone: "catPrecast" }))]), { u: [42.9, 46.4], w: [-209.8, -209.4], y0: 0, h: 9.5, tone: "catPrecast" },
    // Cover over the truck bay, along the blank granite wall.
    { u: [33.2, 42.9], w: [-194, -192.1], y0: 7.1, h: 0.45, tone: steel },
    // Brick wall in front of the compactor.
    { u: [24.9, 25.4], w: [-212.7, -201.4], y0: 0, h: 5.7, tone: "catGranite", foundation: true }, { u: [25, 28.8], w: [-211.8, -211.35], y0: 0, h: 5.5, tone: "catGranite", foundation: true },
    { u: [25, 27.7], w: [-201.85, -201.4], y0: 0, h: 5.7, tone: "catGranite", foundation: true }, { u: [24.8, 25.5], w: [-212.8, -201.3], y0: 5.7, h: 0.15, tone: "limestone" }, { u: [25.4, 28.8], w: [-206.6, -206.4], y0: 0, h: 4.6, tone: "limestone" },
    { u: [28.9, 31.5], w: [-209.2, -202.2], y0: 2.2, h: 2.3, tone: "umbrellaGreen" }, { u: [29.1, 31.3], w: [-207.9, -202.4], y0: 4.5, h: 0.3, tone: "umbrellaGreen" },
    // Pen with two units against the wing.
    { u: [28.6, 32.7], w: [-191.2, -190.8], y0: 1, h: 5, tone: "catGranite" }, { u: [28.6, 29], w: [-191.2, -188.6], y0: 1, h: 5, tone: "catGranite" }, { u: [30, 31.8], w: [-189.4, -187.6], y0: 2, h: 2.9, tone: steel }, { u: [30, 31.8], w: [-185.4, -183.8], y0: 2, h: 2.8, tone: steel },
  ];
  // Two box trucks at the dock, noses to the street: box on a dark frame, cab with a hood, glass on three sides, six wheels.
  for (const w of [-199.1, -195.2]) {
    const part = (u: Slab["u"], half: number, y0: number, h: number, tone: SlabTone): void => { slabs.push({ u, w: [w - half, w + half], y0, h, tone }); };
    part([35.8, 42.6], 1.2, 3.75, 2.6, "bakerWhite"); part([35.72, 42.68], 1.25, 3.68, 0.14, "bakerMetal"); part([33, 42.5], 0.5, 3.2, 0.45, "catDark");
    part([34, 35.6], 1.05, 3.2, 1.05, "white"); part([34.15, 35.6], 0.98, 4.25, 0.75, "stadiumCharcoal"); part([34.1, 35.6], 1.02, 5, 0.14, "white"); part([34.6, 34.75], 1.03, 4.25, 0.75, "white");
    part([32.7, 34], 0.95, 3.2, 0.8, "white"); part([32.62, 32.7], 0.6, 3.4, 0.4, "catDark"); part([32.5, 32.7], 1.05, 3, 0.25, "bakerMetal");
    for (const u of [33.4, 39.9, 41]) for (const side of [-1, 1]) tubes.push({ from: [u, w + side * 0.7, 3.2], to: [u, w + side * 1.08, 3.2], radius: 0.46, tone: "catDark" }, { from: [u, w + side * 1.07, 3.2], to: [u, w + side * 1.1, 3.2], radius: 0.2, tone: "bakerMetal" });
  }
  const bands: WallBand[] = [
    { path: [[77, -184.4], [74.6, -184.4]], y: [4.2], h: 3.6, glass: "night", calm: 0.6, frame: "iron", pitch: 1.2, rails: [2.6] }, { path: [[83, -184.4], [80.6, -184.4]], y: [4.2], h: 3.6, glass: "night", calm: 0.6, frame: "iron", pitch: 1.2, rails: [2.6] },
    { path: [[80.6, -184.4], [77, -184.4]], y: [7], h: 0.8, glass: "night", calm: 0.88, frame: "iron", pitch: 1.8 },
    { path: [[46.35, -192.6], [46.35, -209.4]], y: [3.75], h: 4.3, glass: "night", calm: 0.88, frame: "iron", pitch: 4.2 },
  ];
  return {
    slabs, ramps, bands, tubes,
    fences: [{ points: [[28.8, -188.6], [28.8, -183]], height: 2.2, pitch: 0.25, y: 3.8, tone: "iron" }],
    signs: [{ u: 78.8, w: -184.3, axis: "w", y0: 7.1, width: 1.4, height: 0.6, text: "2120", bg: "transparent", fg: "#e9e6dc" }],
  };
}

const tower = towerWalls(), base = podium(), top = roof(), ground = groundLevel(), plaza = caterpillarPlaza();

export const CATERPILLAR: Massing = {
  grid: 58.8,
  baseH: 0,
  closedEaves: true,
  volumes: [planVolume(TOWER, ROOF, { solidWall: "catPrecast", roofColor: "catRoof" }), ...tower.volumes, ...base.volumes, ...top.volumes, ...plaza.volumes],
  wallBands: [...tower.bands, ...base.bands, ...top.bands, ...ground.bands],
  slabs: [...tower.slabs, ...base.slabs, ...top.slabs, ...ground.slabs, ...plaza.slabs],
  tubes: [...top.tubes, ...ground.tubes, ...plaza.tubes],
  beams: top.beams,
  ramps: ground.ramps,
  fences: [...base.fences, ...ground.fences],
  doors: [
    { name: "main", u: 78.8, w: -184.35, axis: "w", y: 4.15, width: 3.2, height: 2.6, glazed: true, storefront: true },
    { name: "deck", u: 78.8, w: -230.15, axis: "w", flip: true, y: DECK, width: 2.2, height: 2.5, glazed: true, storefront: true },
  ],
  signs: [...top.signs, ...ground.signs, ...plaza.signs],
  pavements: plaza.pavements,
  groundPaint: plaza.groundPaint,
};
