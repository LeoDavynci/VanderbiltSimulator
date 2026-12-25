import type { FittedBeam, Fence, Massing, Ramp, RoofStrip, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { run } from "./caterpillarPlaza";
import { sportsplexSite } from "./centennialSportsplexSite";
import { onWall, quad, type Wall } from "./garlandKit";
import { box, type Plan } from "./wallBands";

// Centennial Sportsplex (way/544658961), grid 76.9: u runs away from 25th Avenue, w toward West End. Three ribbed metal halls joined by a low red
// brick strip. Plan from the 2026 aerial, heights from the lidar, openings unprojected from the street pictures. The ground outside is
// centennialSportsplexSite.ts.
type Span = [number, number];
const STRIP = -353.7; // the long brick front
const ROOF = 6.9, COPING = 7.25, BOX = 11.3; // gravel roofs, their metal edge, louvre boxes

const brick = (u: Span, w: Span, top = ROOF, more: Partial<Volume> = {}): Volume =>
  box(u, w, top, { facade: "sportsplex_brick", blankFacade: "sportsplex_brick", roofColor: "sportsplexGravel", floors: 1, ...more });
const coping = (path: Plan): Slab[] => run(path, 0.4, { y0: ROOF - 0.05, h: COPING - ROOF + 0.05, tone: "homewoodCream" });

/** A hall with a barrel roof of flat sheets, as built. arc: where the curve starts and ends, the rest is a gutter ledge. */
function hall(u: Span, w: Span, arc: Span, eave: number, rise: number, sheets: number, roofColor: "sportsplexRoof" | "sportsplexCream"): { volumes: Volume[]; ramps: Ramp[]; slabs: Slab[]; skin: RoofStrip[] } {
  const half = (arc[1] - arc[0]) / 2, mid = (arc[0] + arc[1]) / 2, r = (half * half + rise * rise) / (2 * rise);
  const top = (x: number): number => eave + rise - r + Math.sqrt(Math.max(0, r * r - (x - mid) ** 2));
  const metal = { facade: "sportsplex_metal", blankFacade: "sportsplex_metal" } as const;
  const volumes = [box(u, w, eave, { ...metal, floors: 2, roofColor: arc[0] - w[0] > 1 ? "catPodiumRoof" : roofColor })], ramps: Ramp[] = [], skin: RoofStrip[] = [];
  const at = Array.from({ length: sheets + 1 }, (_, i) => arc[0] + (arc[1] - arc[0]) * i / sheets);
  const ends: Span[] = [[u[0] - 0.04, u[0] + 0.3], [u[1] - 0.3, u[1] + 0.04]];
  for (let i = 0; i < sheets; i++) {
    const a = at[i]!, b = at[i + 1]!, ya = top(a), yb = top(b);
    // The volume sits under two coats of sheets with staggered joints: walls of touching volumes would show as specks from the air.
    volumes.push(box(u, [a, b], ya - 0.35, { ...metal, y0: eave - 0.4, slopeW: yb - ya, floors: 1, roofColor }));
    const sheet = (from: number, to: number): RoofStrip => ({ u: (u[0] + u[1]) / 2, width: u[1] - u[0], w: [from, to], y: [top(from), top(to)], tone: roofColor });
    skin.push(sheet(a, b)); if (i) skin.push({ ...sheet(at[i - 1]!, b), w: [(at[i - 1]! + a) / 2, (a + b) / 2], y: [(top(at[i - 1]!) + ya) / 2, (ya + yb) / 2] });
    for (const end of ends) ramps.push({ u: end, w: [a, b], y: [ya + 0.75, yb + 0.75], axis: "w", canopyThickness: 1.25, tone: "sportsplexTeal" });
  }
  const slabs: Slab[] = [];
  for (const end of ends) for (const s of [[w[0] - 0.02, arc[0]], [arc[1], w[1] + 0.02]] as Span[]) slabs.push({ u: end, w: s, y0: eave - 0.1, h: 0.85, tone: "sportsplexTeal" });
  for (const s of [w[0], w[1]]) slabs.push({ u, w: [s - 0.1, s + 0.1], y0: eave - 0.15, h: 0.35, tone: "sportsplexTeal" });
  return { volumes, ramps, slabs, skin };
}

/** Silver ribbed box with a gravel roof and a red rim. */
const louvre = (u: Span, w: Span, y0 = ROOF, top = BOX, roofColor: Volume["roofColor"] = "sportsplexGravel"): Volume => box(u, w, top, { y0, facade: "sportsplex_louvre", blankFacade: "sportsplex_louvre", floors: 1, roofColor });
const rim = (u: Span, w: Span, top = BOX): Slab[] => run([[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]], [u[0], w[0]]], 0.16, { y0: top - 0.12, h: 0.24, tone: "sportsplexRed" });
/** The four walls of an open plant well. */
const well = (u: Span, w: Span): Volume[] => [louvre(u, [w[0], w[0] + 0.25]), louvre(u, [w[1] - 0.25, w[1]]), louvre([u[0], u[0] + 0.25], w), louvre([u[1] - 0.25, u[1]], w)];

/** Sunk diamond joints in the brick: rows of 45 degree lines that cross at the top of the wall every pitch metres. */
const PITCH = 4.27;
function diamonds(wall: Wall, along: Span, low: number, from: number): FittedBeam[] {
  const TOP = 7, out: FittedBeam[] = [], d = wall.at + wall.out * 0.025;
  const reach = TOP - low, point = (x: number, y: number): [number, number, number] => wall.axis === "w" ? [x, d, y] : [d, x, y];
  for (let c = from + Math.ceil((along[0] - reach - from) / PITCH) * PITCH; c < along[1] + reach; c += PITCH) for (const s of [-1, 1]) {
    // x = c + s * (TOP - y), cut to the wall
    const t0 = Math.max(0, s > 0 ? along[0] - c : c - along[1]), t1 = Math.min(reach, s > 0 ? along[1] - c : c - along[0]);
    if (t1 - t0 > 0.4) out.push({ from: point(c + s * t0, TOP - t0), to: point(c + s * t1, TOP - t1), width: 0.09, depth: 0.05, tone: "sportsplexSeam" });
  }
  return out;
}

const NORTH: Wall = { axis: "w", at: STRIP, out: -1 }, GABLE: Wall = { axis: "u", at: -586.1, out: -1 };
const west = hall([-586.1, -504.4], [-342, -297], [-340.3, -298.2], 13, 5.1, 9, "sportsplexRoof");
const south = hall([-475.3, -408.7], [-342.1, -306.7], [-340.4, -307.7], 12.9, 3.95, 8, "sportsplexRoof");
const north = hall([-475.1, -408.5], [-394.4, -359.7], [-394.2, -360.3], 10.4, 3.9, 8, "sportsplexCream");

function strip(): { volumes: Volume[]; slabs: Slab[]; tubes: Tube[] } {
  const volumes: Volume[] = [
    // The strip either side of the entrance, the lane behind the north hall, the loading end.
    brick([-587.3, -497.5], [STRIP, -343.6]), brick([-585.6, -497.5], [-343.6, -342]), brick([-480.2, -408], [STRIP, -344]), brick([-480.2, -409.8], [-344, -342.1]), brick([-474.7, -409], [-359.7, STRIP]),
    // Centre block and the two wings of the south court.
    brick([-504.4, -475.3], [-342, -303.8]), brick([-506.9, -497.7], [-303.8, -295.4], 6.88), brick([-504.4, -497.7], [-306, -303.7], 6.88), brick([-481.5, -471.8], [-306.6, -295], 6.88),
    brick([-409, -384.4], [-394.4, -359.8]),
    louvre([-529, -520.4], [-349.8, -342]), louvre([-561.5, -552.9], [-349.8, -342]), louvre([-458.6, -450], [-349.8, -342.1]),
    louvre([-494.7, -475.3], [-344.7, -337.9]), ...well([-503, -494.7], [-344.7, -337.9]), ...well([-434, -425.3], [-349.8, -342.1]),
    // Screen round the condensers, open toward the hall.
    louvre([-546.5, -535.5], [-349.8, -349.55]), louvre([-546.5, -546.25], [-349.8, -346.9]), louvre([-535.75, -535.5], [-349.8, -346.9]),
    louvre([-408.7, -400], [-387.7, -370.8], ROOF, BOX, "sportsplexCream"),
  ];
  const slabs: Slab[] = [
    ...rim([-529, -520.4], [-349.8, -342]), ...rim([-561.5, -552.9], [-349.8, -342]), ...rim([-458.6, -450], [-349.8, -342.1]), ...rim([-503, -475.3], [-344.7, -337.9]),
    ...coping([[-585.6, -342.2], [-585.6, -343.4], [-587.1, -343.4], [-587.1, STRIP + 0.2], [-408.2, STRIP + 0.2], [-408.2, -344.2], [-409.8, -344.2], [-409.8, -342.2]]),
    ...coping([[-474.5, STRIP], [-474.5, -359.5], [-409.2, -359.5]]), ...coping([[-408.8, -394.2], [-384.6, -394.2], [-384.6, -360], [-409, -360]]),
    ...coping([[-504.2, -297.2], [-506.7, -297.2], [-506.7, -295.6], [-497.9, -295.6], [-497.9, -304], [-481.3, -304], [-481.3, -295.2], [-472, -295.2], [-472, -306.5]]),
    // Paver paths over the gravel.
    { u: [-580, -504], w: [-351.2, -350.4], y0: ROOF, h: 0.07, tone: "limestone" }, { u: [-474, -410], w: [-351.2, -350.4], y0: ROOF, h: 0.07, tone: "limestone" }, { u: [-503, -479.5], w: [-337.5, -336], y0: ROOF, h: 0.07, tone: "limestone" },
    { u: [-480.5, -479.5], w: [-337.5, -312], y0: ROOF, h: 0.07, tone: "limestone" }, { u: [-420.8, -419.8], w: [-359.3, -354.2], y0: ROOF, h: 0.07, tone: "limestone" }, { u: [-409.8, -409.2], w: [-394, -360.2], y0: ROOF, h: 0.07, tone: "limestone" },
  ];
  // Crosses of light pavers round the roof drains.
  const drain = (u: number, w: number, y = ROOF): void => {
    slabs.push({ u: [u - 0.85, u + 0.85], w: [w - 0.32, w + 0.32], y0: y, h: 0.08, tone: "limestone" }, { u: [u - 0.32, u + 0.32], w: [w - 0.85, w + 0.85], y0: y, h: 0.08, tone: "limestone" }, { u: [u - 0.3, u + 0.3], w: [w - 0.3, w + 0.3], y0: y + 0.05, h: 0.08, tone: "catDark" });
  };
  for (const w of [-334.2, -325.8, -317.6, -309.5]) drain(-498.9, w);
  for (const [u, w] of [[-500, -299.7], [-488.9, -313.5], [-488.9, -309.9], [-476.1, -299.6], [-478.7, -333.9], [-478.7, -326.1], [-478.7, -317.7], [-463.2, -347.5], [-446, -347.5], [-512, -347.5], [-571, -347.5]] as const) drain(u, w);
  for (const [u, w] of [[-483.8, -341.5], [-490.8, -341.5], [-525.2, -345.8], [-557.7, -346], [-454.2, -345.6]] as const) drain(u, w, BOX);

  const tubes: Tube[] = [];
  const tube = (from: Tube["from"], to: Tube["to"], radius: number, tone: SlabTone = "bakerMetal", mouth?: SlabTone): void => { tubes.push({ from, to, radius, tone, ...(mouth && { mouth }) }); };
  /** Condenser with fans on top. */
  const unit = (u: Span, w: Span, h: number, fans: [number, number], y = ROOF, tone: SlabTone = "bakerWhite"): void => {
    slabs.push({ u, w, y0: y + 0.25, h: h - 0.25, tone }, { u: [u[0] + 0.2, u[1] - 0.2], w: [w[0] + 0.2, w[1] - 0.2], y0: y, h: 0.3, tone: "catDark" });
    const [nu, nw] = fans, du = (u[1] - u[0]) / nu, dw = (w[1] - w[0]) / nw, r = Math.min(du, dw) * 0.38;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const a = u[0] + du * (i + 0.5), b = w[0] + dw * (j + 0.5); tube([a, b, y + h - 0.02], [a, b, y + h + 0.12], r, "bakerMetal", "catDark"); }
  };
  // Lane beside the north hall: a long air handler with its duct, three condensers and a pipe run.
  unit([-458.4, -450.4], [-358.4, -355.8], 3.1, [3, 1]); slabs.push({ u: [-450.6, -448.2], w: [-357.8, -356.8], y0: 7.6, h: 1.2, tone: "bakerMetal" }, { u: [-449.6, -448.4], w: [-359.6, -356.8], y0: 7.6, h: 1.2, tone: "bakerMetal" });
  unit([-447.8, -444.8], [-357.9, -355.6], 2.4, [3, 2]); unit([-442.6, -440.2], [-357.2, -355.6], 2.2, [2, 2]); unit([-430, -426.8], [-357.2, -355.5], 1.9, [1, 2]);
  tube([-456, -355.2, 7.3], [-440, -355.2, 7.3], 0.09); tube([-456, -354.9, 7.3], [-440, -354.9, 7.3], 0.09); tube([-465, -355.4, ROOF], [-465, -355.4, 7.6], 0.35, "white");
  // West strip.
  unit([-538.4, -536.1], [-346.6, -344.2], 1.9, [2, 2]); unit([-541, -540.1], [-348, -344.2], 1.1, [1, 4]); unit([-551.2, -548.6], [-347.8, -345.5], 1.9, [2, 2]);
  // Wells: cooling tower in a white frame, steel unit.
  slabs.push({ u: [-499.8, -496], w: [-343.7, -339.5], y0: ROOF, h: 3.1, tone: "zerfossUnit" }, ...run([[-499.9, -343.8], [-495.9, -343.8], [-495.9, -339.4], [-499.9, -339.4], [-499.9, -343.8]], 0.18, { y0: 10.3, h: 0.25, tone: "white" }));
  tube([-497.9, -341.6, 9.9], [-497.9, -341.6, 10.6], 1.5, "bakerMetal", "catDark");
  for (const turn of [10, 70, 130]) slabs.push({ u: [-498.02, -497.78], w: [-342.9, -340.3], turn, y0: 10.6, h: 0.05, tone: "bakerWhite" });
  slabs.push({ u: [-431.4, -427.4], w: [-347.3, -344.7], y0: ROOF, h: 2.6, tone: "zerfossUnit" }); tube([-429.4, -346, 9.4], [-429.4, -346, 9.8], 1.1, "bakerMetal", "catDark"); tube([-427.4, -346, 8.6], [-425.6, -346, 8.6], 0.2, "bakerWhite");
  // Centre roof: round vents, small units, the double pipe round the pyramid, the air unit and duct at the south-east gable.
  for (const [u, w, y] of [[-484.8, -339, BOX], [-489.3, -338.7, BOX], [-493.4, -338.9, BOX], [-393.4, -373.4, ROOF], [-393.6, -371.6, ROOF]] as const) { tube([u, w, y], [u, w, y + 0.5], 0.2, "bakerWhite"); tube([u, w, y + 0.5], [u, w, y + 0.75], 0.42, "bakerWhite"); }
  slabs.push({ u: [-493.8, -492.3], w: [-342.2, -339.6], y0: BOX, h: 0.6, tone: "bakerWhite" }, { u: [-491.6, -490.3], w: [-333.6, -332], y0: ROOF, h: 0.9, tone: "zerfossUnit" }, { u: [-478.3, -477.5], w: [-302.5, -301.8], y0: ROOF, h: 0.7, tone: "terracotta" });
  const loop: Plan = [[-490.4, -336.4], [-490.4, -334.1], [-496.8, -334.1], [-496.8, -305.3], [-472.2, -305.3]];
  for (const off of [-0.16, 0.16]) for (let i = 1; i < loop.length; i++) { const [a, b] = loop[i - 1]!, [c, d] = loop[i]!; tube([a + off, b - off, 7.2], [c + off, d - off, 7.2], 0.1, "bakerWhite"); }
  slabs.push({ u: [-480.2, -477.3], w: [-309.9, -305.2], y0: 7.4, h: 2.3, tone: "bakerWhite" }, { u: [-480.4, -477.2], w: [-312.8, -304], y0: 7.1, h: 0.3, tone: "zerfossUnit" }, { u: [-477.4, -475.4], w: [-309.8, -307.2], y0: 8, h: 1.5, tone: "zerfossUnit" }, { u: [-476.2, -475.3], w: [-309.8, -308.2], y0: 8, h: 4, tone: "zerfossUnit" });
  // Annex roof: long air unit on its frame, vents.
  slabs.push({ u: [-397.5, -394.8], w: [-384, -373.8], y0: 7.4, h: 2.4, tone: "bakerWhite" }, { u: [-397.6, -394.7], w: [-384.6, -368.6], y0: 7, h: 0.35, tone: "zerfossUnit" }, { u: [-397.2, -395.2], w: [-373.8, -370.4], y0: 7.4, h: 1.5, tone: "zerfossUnit" }, { u: [-396.9, -395.6], w: [-370.2, -369], y0: 7.4, h: 1, tone: "bakerWhite" });
  for (let i = 0; i < 4; i++) tube([-395.5 - (i % 2) * 1.2, -376.6 + Math.floor(i / 2) * 1.3, 9.75], [-395.5 - (i % 2) * 1.2, -376.6 + Math.floor(i / 2) * 1.3, 9.95], 0.45, "bakerMetal", "catDark");
  for (const [u, w] of [[-399.6, -366.5], [-402.6, -366.6], [-405.7, -366.6]] as const) tube([u, w, ROOF], [u, w, 7.6], 0.14, "bakerWhite");
  for (const [u, w, r] of [[-403.6, -382.2, 0.45], [-404, -376.2, 0.55], [-407.2, -378.4, 0.35], [-402.2, -376.6, 0.2]] as const) tube([u, w, BOX], [u, w, BOX + (r < 0.4 ? 1.2 : 0.35)], r, r > 0.4 ? "catPodiumRoof" : "bakerWhite");
  return { volumes, slabs, tubes };
}

/** Vents and the dark sheet inside the gables. */
function hallRoofs(): { slabs: Slab[]; tubes: Tube[]; ramps: Ramp[] } {
  const slabs: Slab[] = [], tubes: Tube[] = [], ramps: Ramp[] = [];
  for (const u of [-508.9, -525.3, -540.5, -557, -573.4]) tubes.push({ from: [u, -315.9, 17.6], to: [u, -315.9, 18.6], radius: 0.42, tone: "bakerWhite" }, { from: [u, -315.9, 18.55], to: [u, -315.9, 18.85], radius: 0.6, tone: "bakerMetal" });
  for (const u of [-413.3, -429.8, -454.3, -470.8]) slabs.push({ u: [u - 0.55, u + 0.55], w: [-325, -323.8], turn: 12, y0: 16.7, h: 0.75, tone: "bakerMetal" });
  // Sheets 5 to 9 of the west roof carry the grey strip.
  for (const v of west.volumes.slice(6)) for (const u of [[-585.8, -584.2], [-506.1, -504.7]] as Span[]) ramps.push({ u, w: v.w, y: [v.eave + 0.55, v.eave + 0.55 + (v.slopeW ?? 0)], axis: "w", canopyThickness: 0.05, tone: "catPodiumRoof" });
  return { slabs, tubes, ramps };
}

/** Main entrance on the north front. */
function entrance(): { volumes: Volume[]; slabs: Slab[]; ramps: Ramp[]; fences: Fence[]; beams: FittedBeam[]; tubes: Tube[] } {
  const PORCH = 1.6, HEAD = 5.55, slabs: Slab[] = [], beams: FittedBeam[] = [], tubes: Tube[] = [], fences: Fence[] = [];
  const PIERS = [-497, -492.8, -488.6, -484.4, -480.2];
  slabs.push({ u: [-497.5, -480.2], w: [STRIP, STRIP + 0.75], y0: HEAD, h: ROOF - HEAD + 0.05, tone: "sportsplexBrick" });
  for (const u of PIERS) slabs.push({ u: [u - 0.45, u + 0.45], w: [STRIP - 0.02, STRIP + 1.25], y0: PORCH - 0.4, h: HEAD - PORCH + 0.4, tone: "sportsplexBrick" });
  const volumes: Volume[] = [
    box([-497.5, -480.2], [-357.4, -344.7], PORCH, { solidWall: "towerConcrete", roofColor: "sportsplexAsphalt" }),
    box([-497.5, -480.2], [-348.7, -344.7], 5.4, { solidWall: "libraryDarkGlass", roofColor: "catPodiumRoof" }),
  ];
  // Sloping glass between the storefront and the louvre box.
  const ramps: Ramp[] = [{ u: [-497.4, -480.3], w: [-349, -344.6], y: [5.45, 6.75], axis: "w", canopyThickness: 0.18, tone: "sportsplexGlass" }];
  for (let u = -497.3; u < -480; u += 2.12) beams.push({ from: [u, -349, 5.5], to: [u, -344.7, 6.8], width: 0.08, depth: 0.08, tone: "zerfossUnit" });
  // Grey panes behind deep dark bars, not wall bands: reflective glass turns pale in the haze and thin layers flicker from far off.
  const glazing = (wall: Wall, [from, to]: Span, d: number, y: number, h: number, cols: number, rows: number[], door?: Span): void => {
    slabs.push(quad(wall, [from, to], d, y, h, "sportsplexPane"));
    for (let i = 0; i <= cols; i++) { const at = from + (to - from) * i / cols, low = door && at > door[0] && at < door[1] ? 2.4 : 0; slabs.push(onWall(wall, [at - 0.035, at + 0.035], [d, 0.25], y + low, h - low, { tone: "bakerDark" })); }
    for (const r of rows) slabs.push(onWall(wall, [from, to], [d, 0.25], y + r - 0.035, 0.07, { tone: "bakerDark" }));
  };
  glazing({ axis: "w", at: -348.75, out: -1 }, [-497.4, -480.3], 0.09, PORCH, 3.7, 12, [2.4, 3.65], [-490.3, -487.5]);
  for (const span of [[-501.1, -497.7], [-479.6, -476.2]] as Span[]) glazing(NORTH, span, 0.12, 2.5, 3.1, 5, [0, 0.52, 1.04, 1.56, 2.08, 2.6, 3.1]);
  // Steps between five mesh rails with red caps.
  for (let i = 0; i < 6; i++) slabs.push({ u: [-493.7, -486.6], w: [-359.5 + i * 0.35, -357.3], y0: 0, h: 0.75 + i * 0.15, tone: i % 2 ? "limestone" : "towerConcrete" });
  const rail = (a: [number, number, number], b: [number, number, number], h = 0.85): void => {
    fences.push({ points: [[a[0], a[1]], [b[0], b[1]]], y: [a[2], b[2]], height: h, pitch: 0.13, tone: "bakerMetal" });
    beams.push({ from: [a[0], a[1], a[2] + h + 0.05], to: [b[0], b[1], b[2] + h + 0.05], width: 0.14, depth: 0.1, tone: "sportsplexRed" });
  };
  for (const u of [-493.6, -491.9, -490.1, -488.4, -486.7]) rail([u, -359.5, 0.7], [u, -357.2, PORCH]);
  // Ramp in two legs round a planter, its end wall at the high end of the lawn.
  ramps.push({ u: [-506, -495], w: [-359.5, -357.6], y: [1.15, 0.72], tone: "towerConcrete" }, { u: [-506, -497.5], w: [-355.8, STRIP], y: [1.15, PORCH], tone: "towerConcrete" });
  slabs.push({ u: [-508, -505.9], w: [-359.5, STRIP], y0: -0.2, h: 1.35, tone: "towerConcrete" }, { u: [-508.25, -508], w: [-359.6, STRIP], y0: -0.2, h: 2.2, tone: "towerConcrete" }, { u: [-506, -494], w: [-357.6, -355.8], y0: -0.2, h: 1.75, tone: "limestone" }, { u: [-505.7, -494.3], w: [-357.3, -356.1], y0: 1.5, h: 0.5, tone: "ivy" });
  rail([-508, -359.4, 1.15], [-506, -359.4, 1.15]); rail([-506, -359.4, 1.15], [-495, -359.4, 0.72]); rail([-486.4, -357.3, PORCH], [-480.4, -357.3, PORCH]);
  // Flagpoles on red fins.
  for (const u of [-493, -488.7, -484.5]) {
    slabs.push({ u: [u - 0.32, u + 0.32], w: [STRIP - 0.5, STRIP], y0: 5.4, h: 1.4, tone: "sportsplexRed" }, { u: [u - 0.24, u + 0.24], w: [STRIP - 0.42, STRIP], y0: 4.5, h: 0.95, tone: "sportsplexRed" }, { u: [u - 0.4, u - 0.32], w: [STRIP - 0.3, STRIP], y0: 4.8, h: 1.6, tone: "zerfossUnit" });
    tubes.push({ from: [u, STRIP - 0.3, 6.7], to: [u, STRIP - 0.3, 15.8], radius: 0.09, endRadius: 0.05, tone: "stadiumCharcoal" }, { from: [u, STRIP - 0.3, 15.8], to: [u, STRIP - 0.3, 16.05], radius: 0.12, tone: "white" });
  }
  slabs.push(quad(NORTH, [-503.75, -503.3], 0.18, 6.25, 0.25, "white"), quad({ axis: "w", at: -349.8, out: -1 }, [-522.3, -520.4], 0.08, 8, 0.85, "white"), quad({ axis: "w", at: STRIP, out: -1 }, [-489, -488.4], 0.06, 2.4, 0.5, "signBlue"));
  for (const u of [-496.4, -501.4, -509.9]) slabs.push(quad(NORTH, [u - 0.09, u + 0.09], 0.05, u < -505 ? 1.2 : 5.6, u < -505 ? 5.8 : 1.4, "sportsplexJoint"));
  return { volumes, slabs, ramps, fences, beams, tubes };
}

/** Raised boxes on the south walls, the open court between the halls and the doors at both ends. */
function backAndEnds(): { volumes: Volume[]; slabs: Slab[]; bands: WallBand[]; beams: FittedBeam[]; tubes: Tube[]; fences: Fence[]; ramps: Ramp[] } {
  const volumes: Volume[] = [], slabs: Slab[] = [], bands: WallBand[] = [], beams: FittedBeam[] = [], tubes: Tube[] = [], fences: Fence[] = [], ramps: Ramp[] = [];
  const dark = { glass: "night", open: true, frame: "iron", bar: 0.08 } as const;
  for (const [u, w, floor] of [[[-561.5, -552.9], [-297, -292.7], 2.4], [[-529, -520.4], [-297, -292.7], 2.4], [[-458.7, -449.8], [-306.7, -302.3], 4.1], [[-434.1, -425.3], [-306.7, -302.3], 4.4]] as [Span, Span, number][]) {
    volumes.push(louvre(u, w, 6.7, 11.2));
    slabs.push(...rim(u, w, 11.2), { u: [u[0] + 0.1, u[1] - 0.1], w: [w[0], w[1] - 0.1], y0: 0, h: floor, tone: "limestone" });
    for (const at of [u[0] + 0.5, u[1] - 0.5]) slabs.push({ u: [at - 0.42, at + 0.42], w: [w[1] - 1, w[1] - 0.1], y0: 1, h: 5.75, tone: "sportsplexBrick" });
    slabs.push(onWall({ axis: "w", at: w[0], out: 1 }, u, [0, 0.12], floor, 6.7 - floor, { tone: "sportsplexBrick" }));
    const c = (u[0] + u[1]) / 2;
    bands.push({ path: [[c + 1.9, w[0] + 0.13], [c - 1.9, w[0] + 0.13]], y: [floor], h: 3, ...dark, pitch: 0.95, rails: [2.2] });
    if (floor > 3) continue;
    for (let i = 0; i < 4; i++) slabs.push({ u: [u[0] + 0.9, u[1] - 0.9], w: [w[1] - 0.3, w[1] + 0.4 + (3 - i) * 0.4], y0: 0, h: 1.8 + i * 0.16, tone: i % 2 ? "towerConcrete" : "limestone" });
    for (let i = 0; i < 4; i++) {
      const at = u[0] + 1.1 + i * (u[1] - u[0] - 2.2) / 3;
      fences.push({ points: [[at, w[1] - 0.1], [at, w[1] + 1.9]], y: [floor, 1.7], height: 0.9, pitch: 0.5, tone: "bakerWhite" });
    }
  }
  // Court: dark bays between piers at the back, a beam on three piers in front.
  slabs.push({ u: [-497.7, -481.5], w: [-303.9, -295.2], y0: 0, h: 2.15, tone: "homewoodCream" });
  bands.push({ path: [[-481.8, -303.75], [-497.4, -303.75]], y: [2.2], h: 3.2, ...dark, pitch: 1.3, rails: [2.2] });
  for (const u of [-497.2, -492.9, -488.7, -484.5, -481.8]) slabs.push({ u: [u - 0.45, u + 0.45], w: [-304, -303.1], y0: 2, h: 5, tone: "sportsplexBrick" });
  slabs.push({ u: [-497.7, -481.5], w: [-304, -303.3], y0: 5.4, h: 1.5, tone: "sportsplexBrick" }, { u: [-497.7, -481.5], w: [-295.9, -295.1], y0: 5.7, h: 1.25, tone: "sportsplexBrick" });
  slabs.push(...coping([[-497.7, -295.5], [-481.5, -295.5]]));
  for (const u of [-494, -489.8, -485.5]) slabs.push({ u: [u - 0.4, u + 0.4], w: [-295.9, -295.1], y0: 1.2, h: 4.6, tone: "sportsplexBrick" });
  bands.push({ path: [[-474.6, -294.95], [-476.8, -294.95]], y: [2.1], h: 2.9, glass: "teal", frame: "iron", pitch: 1.1, rails: [2.2] });

  // 25th Avenue gable: two pairs of black doors with pale pulls, meter boxes, a conduit and a camera box at each corner.
  const doors = (wall: Wall, [a, b]: Span, y: number, h: number): void => {
    slabs.push(onWall(wall, [a, b], [0, 0.08], y, h, { tone: "stadiumCharcoal" }), quad(wall, [(a + b) / 2 - 0.06, (a + b) / 2 + 0.06], 0.12, y, h, "zerfossUnit"), quad(wall, [a, b], 0.11, y + h * 0.77, 0.06, "zerfossUnit"));
    for (const s of [0.25, 0.75]) slabs.push(quad(wall, [a + (b - a) * s - 0.04, a + (b - a) * s + 0.04], 0.11, y, h, "catDark"), quad(wall, [a + (b - a) * s - 0.2, a + (b - a) * s + 0.2], 0.16, y + 0.9, 0.35, "homewoodCream"));
  };
  doors(GABLE, [-338.6, -333.8], 1.65, 3.15); doors(GABLE, [-312.2, -307.4], 1.65, 3.15);
  slabs.push(onWall(GABLE, [-340.25, -339.8], [0, 0.3], 2.4, 1, { tone: "bakerMetal" }), onWall(GABLE, [-339.6, -339.1], [0, 0.25], 2.2, 0.5, { tone: "bakerMetal" }), onWall(GABLE, [-341.4, -341.1], [0, 0.2], 12.3, 0.25, { tone: "catDark" }), onWall(GABLE, [-298.4, -298.1], [0, 0.2], 12.3, 0.25, { tone: "catDark" }));
  slabs.push(onWall(GABLE, [-341.6, -330], [-0.02, 0.05], 5.05, 0.1, { tone: "sportsplexBlue" }));
  // End of the strip: ribbed roll-up door, blue door, glazed link, two exhaust pipes.
  const end: Wall = { axis: "u", at: -587.3, out: -1 }, link: Wall = { axis: "u", at: -585.6, out: -1 };
  slabs.push(onWall(end, [-348.4, -344.6], [0, 0.06], 1.6, 4, { tone: "catDark" })); for (let i = 0; i < 9; i++) slabs.push(quad(end, [-348.4, -344.6], 0.1, 1.9 + i * 0.42, 0.07, "zerfossUnit"));
  slabs.push(quad(link, [-343.58, -343.15], 0.06, 1.7, 2.4, "catScreen"), onWall(end, [-343.9, -343.6], [0, 0.35], 5.6, 0.5, { tone: "bakerMetal" }));
  bands.push({ path: [[-585.65, -342.1], [-585.65, -343.1]], y: [1.7], h: 3.1, ...dark, pitch: 0.5, rails: [2.2] });
  for (const w of [-344.75, -344.25]) tubes.push({ from: [-587.6, w, 6.3], to: [-587.6, w, 7.9], radius: 0.11, tone: "bakerWhite" });

  // Loading end: wide pale door, dark side door, metal bay beside the annex.
  const load: Wall = { axis: "u", at: -408, out: 1 }, bay: Wall = { axis: "u", at: -409, out: 1 };
  slabs.push(onWall(load, [-351.4, -345.4], [0, 0.06], 1.5, 3.1, { tone: "zerfossUnit" }), quad(load, [-352.9, -351.8], 0.08, 1.5, 2.6, "catDark")); for (let i = 0; i < 7; i++) slabs.push(quad(load, [-351.4, -345.4], 0.09, 1.9 + i * 0.4, 0.05, "bakerMetal"));
  slabs.push(onWall(bay, [-359.4, -354.2], [0, 0.06], 1.4, 5.2, { tone: "catScreen" }), quad(bay, [-357.9, -355.9], 0.1, 1.4, 2.6, "catDark"), quad(bay, [-357.3, -356.5], 0.13, 3, 0.5, "white"));
  // Steel stair along the annex wall, from the roof of the link down to the drive, on two pairs of posts.
  const STAIR = { u: [-405, -396.2] as Span, w: [-359.55, -358.35] as Span, top: 6.9, foot: 1.35 };
  slabs.push({ u: [-407.8, STAIR.u[0]], w: STAIR.w, y0: 6.75, h: 0.15, tone: "bakerMetal" }, { u: [-396.2, -394.2], w: [-359.6, -358.2], onGround: true, h: 0.12, tone: "limestone" });
  for (let i = 0; i < 28; i++) { const at = STAIR.u[0] + (i + 0.5) * (STAIR.u[1] - STAIR.u[0]) / 28; slabs.push({ u: [at - 0.17, at + 0.17], w: STAIR.w, y0: STAIR.top - (i + 1) * (STAIR.top - STAIR.foot) / 29 - 0.05, h: 0.06, tone: "bakerMetal" }); }
  for (const w of STAIR.w) {
    beams.push({ from: [STAIR.u[0], w, STAIR.top - 0.15], to: [STAIR.u[1], w, STAIR.foot - 0.1], width: 0.08, depth: 0.3, tone: "zerfossUnit" }, { from: [STAIR.u[0], w, STAIR.top + 1], to: [STAIR.u[1], w, STAIR.foot + 1], width: 0.09, depth: 0.09, tone: "zerfossUnit" });
    fences.push({ points: [[STAIR.u[0], w], [STAIR.u[1], w]], y: [STAIR.top, STAIR.foot], height: 0.95, pitch: 1.1, tone: "zerfossUnit" });
    for (const at of [-407.6, -404.8, -400.8]) slabs.push({ u: [at - 0.06, at + 0.06], w: [w - 0.06, w + 0.06], y0: 0.8, h: (at > -402 ? 4.1 : 6.8) - 0.8, tone: "zerfossUnit" });
  }
  fences.push({ points: [[-405, STAIR.w[1]], [-407.8, STAIR.w[1]]], y: 6.9, height: 1, pitch: 0.9, tone: "zerfossUnit" });

  // Annex: dark bays with two round fans toward the fenced lot.
  const annex: Wall = { axis: "u", at: -384.4, out: 1 };
  for (const [a, b] of [[-363.9, -360.6], [-368.4, -364.9], [-385.4, -381.9], [-389.8, -386.8]] as Span[]) slabs.push(onWall(annex, [a, b], [0, 0.05], 2, 3.4, { tone: "catDark" }), quad(annex, [a, b], 0.08, 5.35, 0.12, "sportsplexJoint"));
  for (const w of [-366.6, -383.6]) tubes.push({ from: [-384.3, w, 4.6], to: [-384, w, 4.6], radius: 0.62, tone: "white" });
  slabs.push({ u: [-409.3, -407.6], w: [-394.5, -392.7], y0: ROOF, h: 0.6, tone: "sportsplexJoint" });
  // North hall: door and landing on the lot side.
  const lot: Wall = { axis: "w", at: -394.4, out: -1 };
  doors(lot, [-423.2, -420.8], 1.4, 2.5); slabs.push(quad(lot, [-441, -440], 0.05, 1.2, 2.2, "catScreen"));
  // Transformer pen beside the south-east wing.
  slabs.push({ u: [-468.6, -466.4], w: [-305.5, -303.6], onGround: true, h: 1.5, tone: "umbrellaGreen" }, { u: [-464.6, -463], w: [-305.5, -304], onGround: true, h: 1.2, tone: "umbrellaGreen" });

  beams.push(...diamonds(NORTH, [-587.2, -501.4], 1.1, -507.9), ...diamonds(NORTH, [-476, -475], 1.1, -507.9), ...diamonds(end, [-344.5, -343.7], 1.6, -345), ...diamonds({ axis: "w", at: -359.8, out: 1 }, [-408.8, -384.6], 1.8, -386.5), ...diamonds({ axis: "w", at: -394.4, out: -1 }, [-408.8, -384.6], 1.6, -386.5), ...diamonds(annex, [-394.2, -390], 1.6, -392.2), ...diamonds(annex, [-381.6, -368.6], 5.4, -379.3));
  return { volumes, slabs, bands, beams, tubes, fences, ramps };
}

const low = strip(), roofs = hallRoofs(), front = entrance(), back = backAndEnds(), site = sportsplexSite();

export const CENTENNIAL_SPORTSPLEX: Massing = {
  grid: 76.9,
  baseH: 0,
  bayWidth: 5,
  closedEaves: true,
  volumes: [...west.volumes, ...south.volumes, ...north.volumes, ...low.volumes, ...front.volumes, ...back.volumes, ...site.volumes],
  slabs: [...west.slabs, ...south.slabs, ...north.slabs, ...low.slabs, ...roofs.slabs, ...front.slabs, ...back.slabs, ...site.slabs],
  ramps: [...west.ramps, ...south.ramps, ...north.ramps, ...roofs.ramps, ...front.ramps, ...back.ramps, ...site.ramps],
  wallBands: back.bands,
  // The last four are the hip battens of the pyramid.
  beams: [...front.beams, ...back.beams, ...site.beams, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]): FittedBeam => ({ from: [-489.3 + s! * 6.35, -325.3 + t! * 6.35, ROOF], to: [-489.3, -325.3, ROOF + 5.6], width: 0.26, depth: 0.4, tone: "medPlant" }))],
  tubes: [...low.tubes, ...roofs.tubes, ...front.tubes, ...back.tubes, ...site.tubes],
  fences: [...front.fences, ...back.fences, ...site.fences],
  roofStrips: [...west.skin, ...south.skin, ...north.skin],
  doors: [
    { name: "main", u: -488.9, w: -348.8, axis: "w", flip: true, y: 1.6, width: 2.6, height: 2.4, glazed: true, storefront: true },
    { name: "court", u: -488.8, w: -303.7, axis: "w", y: 2.15, width: 2.2, height: 2.3, glazed: true, storefront: true },
  ],
  signs: site.signs,
  // The pyramid is pale to the south and west, weathered to the north and east: two more, moved a hand's width out and down, show one side each.
  spires: [{ u: -489.3, w: -325.3, y: ROOF, half: 6.35, h: 5.6, tone: "sportsplexSkylight" }, { u: -489.3, w: -325.7, y: ROOF - 0.1, half: 6.35, h: 5.6, tone: "zerfossUnit" }, { u: -488.9, w: -325.3, y: ROOF - 0.1, half: 6.35, h: 5.6, tone: "medTan" }],
  // Mapped footways end at the steps and at the court, not on top of them.
  groundPaint: ([[-497.5, -480.2, -359.6, -353], [-497.7, -481.5, -304, -295.2]] as const).map(([a, b, c, d]) => ({ points: [[a, c], [b, c], [b, d], [a, d]], tone: "commonsWalk", layer: 0 })),
  pavements: site.pavements,
  plants: site.plants,
};
