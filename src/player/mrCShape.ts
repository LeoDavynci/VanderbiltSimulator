// Pure low-poly geometry for the Vanderbilt Mr. C mascot NPC (oversized stylized Commodore head, tall black-and-gold fore-and-aft hat,
// black admiral tailcoat with white braided cords and gold piping, white gloves, gold belt, and tall black boots).
// Shares the Avatar rig joint spaces so every walk and idle animation works unchanged. No Babylon imports so Vitest can test it.
import { box, ellipsoid, join, loft, move, rotX, rotZ, type Bone, type Geo } from "./bodyShapes";
import type { RGB } from "./character";
import type { PaintedPart } from "./chancellorShape";

const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

// Palette sampled visually from private modern game-day reference photos of Mr. C (black uniform, vivid gold trim, white cords/gloves).
export const MR_C_COLORS = {
  skin: hex("#ebd0b7"),
  skinStubble: hex("#dfc0a4"), // soft warm jaw/chin shade on the mascot plush
  skinNose: hex("#e5c4a7"),
  teeth: hex("#f0ece4"),
  mouthLine: hex("#8a7e72"),
  sclera: hex("#f5f5f2"),
  pupil: hex("#171719"),
  brow: hex("#18181b"),
  hair: hex("#1e1f22"),
  hatBlack: hex("#1a1b1f"),
  gold: hex("#f0b81c"), // bright mascot Vanderbilt gold
  brass: hex("#c99d3b"),
  cordWhite: hex("#e8e9ec"),
  coatBlack: hex("#17181c"),
  coatHighlight: hex("#23252b"),
  beltBlack: hex("#141518"),
  gloveWhite: hex("#eceef2"),
  bootBlack: hex("#111214"),
  bootCuff: hex("#1c1d22"),
} as const;

type V3 = readonly [number, number, number];
interface Ring { y: number; rx: number; rz: number; x?: number; z?: number }

const mirrorX = (g: Geo): Geo => {
  const m = move(g, (p) => [-p[0], p[1], p[2]]);
  const indices: number[] = [];
  for (let i = 0; i < m.indices.length; i += 3) indices.push(m.indices[i]!, m.indices[i + 2]!, m.indices[i + 1]!);
  return { positions: m.positions, indices };
};
const pair = (g: Geo): Geo => join(g, mirrorX(g));

const hexTube = (rings: readonly Ring[], capBottom = true, capTop = true): Geo =>
  move(loft(rings, 6, capBottom, capTop), (p) => {
    const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
    return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s];
  });

const alongZ = (rings: readonly { z: number; w: number; h: number; cy: number }[], seg: number): Geo =>
  move(loft(rings.map((r) => ({ y: r.z, rx: r.w, rz: r.h, z: -r.cy })), seg), rotX(Math.PI / 2));

const rotY = (angle: number, cx = 0, cz = 0) => (p: V3): V3 => {
  const c = Math.cos(angle), s = Math.sin(angle), x = p[0] - cx, z = p[2] - cz;
  return [cx + x * c + z * s, p[1], cz - x * s + z * c];
};

// Oversized heroic square-jawed mascot head (~1.5x normal human width/height).
const MR_C_HEAD: readonly Ring[] = [
  { y: 0.015, rx: 0.118, rz: 0.105, z: 0.032 }, // big broad protruding chin bottom
  { y: 0.075, rx: 0.145, rz: 0.135, z: 0.038 }, // heroic square jaw
  { y: 0.165, rx: 0.15, rz: 0.138, z: 0.025 },  // cheeks / grinning mouth level
  { y: 0.255, rx: 0.148, rz: 0.135, z: 0.015 }, // big expressive eye zone
  { y: 0.34, rx: 0.138, rz: 0.128, z: 0.005 },  // forehead under the hat
  { y: 0.405, rx: 0.105, rz: 0.105, z: -0.005 },
];

// Tall black fore-and-aft naval bicorne hat pointing sharply down between the brows in front.
const MR_C_HAT: readonly Ring[] = [
  { y: 0.315, rx: 0.148, rz: 0.195, z: 0.01 }, // base rim dipping toward front
  { y: 0.39, rx: 0.13, rz: 0.19, z: 0.002 },
  { y: 0.48, rx: 0.092, rz: 0.168, z: -0.006 },
  { y: 0.565, rx: 0.056, rz: 0.132, z: -0.012 },
  { y: 0.625, rx: 0.036, rz: 0.095, z: -0.016 },
];

// Athletic Commodore tailcoat torso.
const COAT_CORE: readonly Ring[] = [
  { y: -0.04, rx: 0.215, rz: 0.13, z: -0.005 },
  { y: 0.08, rx: 0.202, rz: 0.122, z: 0.0 },
  { y: 0.24, rx: 0.215, rz: 0.128, z: 0.006 },
  { y: 0.4, rx: 0.238, rz: 0.132, z: 0.008 },
  { y: 0.495, rx: 0.282, rz: 0.118, z: 0.0 }, // crisp padded admiral shoulders
  { y: 0.552, rx: 0.252, rz: 0.094, z: -0.008 },
  { y: 0.59, rx: 0.145, rz: 0.088, z: -0.008 }, // high standing collar base
];

/** Builds all vertex-colored geometry pieces for Mr. C, grouped by Avatar bone. */
export function mrCParts(): PaintedPart[] {
  const C = MR_C_COLORS;
  const out: PaintedPart[] = [];
  const add = (bone: Bone, key: string, color: RGB, geo: Geo, side?: 0 | 1) => out.push({ bone, key, color, geo, side });

  // HEAD: oversized heroic square-jawed mascot plush head.
  add("head", "skin", C.skin, join(
    loft(MR_C_HEAD, 12, true, true),
    // Ears tucked nicely beside the big head
    pair(ellipsoid(0.15, 0.215, -0.012, 0.02, 0.044, 0.026, 5)),
  ));
  // Subtle warm chin/jaw plush contour beneath the big grin
  add("head", "chin", C.skinStubble, ellipsoid(0, 0.056, 0.115, 0.105, 0.048, 0.068, 8));
  // Chunky rounded mascot nose (rings ascending bottom-to-top so normals face outward)
  add("head", "nose", C.skinNose, join(
    move(hexTube([
      { y: 0.155, rx: 0.044, rz: 0.028 },
      { y: 0.18, rx: 0.048, rz: 0.036 },
      { y: 0.215, rx: 0.036, rz: 0.028 },
      { y: 0.242, rx: 0.026, rz: 0.018 },
    ]), (p) => [p[0], p[1], p[2] + (p[1] >= 0.23 ? 0.15 : p[1] >= 0.2 ? 0.165 : p[1] >= 0.17 ? 0.175 : 0.165)]),
    pair(ellipsoid(0.034, 0.172, 0.172, 0.02, 0.018, 0.018, 5)),
  ));
  // Big confident upturned grinning mascot teeth framed with subtle mouth contour
  add("head", "mouthOutline", C.mouthLine, join(
    ellipsoid(0, 0.118, 0.158, 0.088, 0.025, 0.018, 8),
    pair(move(box(0.056, 0.028, 0.018, 0.06, 0.132, 0.15), rotZ(0.32, 0.06, 0.132))),
  ));
  add("head", "teeth", C.teeth, join(
    box(0.104, 0.028, 0.022, 0, 0.116, 0.17),
    pair(move(box(0.048, 0.022, 0.022, 0.056, 0.129, 0.163), rotZ(0.32, 0.056, 0.129))),
  ));
  // Big expressive eyes nestled beneath the fierce scowling brows
  add("head", "sclera", C.sclera, pair(ellipsoid(0.058, 0.244, 0.142, 0.039, 0.027, 0.018, 7)));
  add("head", "pupil", C.pupil, pair(ellipsoid(0.052, 0.242, 0.156, 0.02, 0.023, 0.01, 6)));
  // Bold fierce black eyebrows angling sharply DOWN toward the nose bridge (+rotZ drops inner edge)
  add("head", "brows", C.brow, pair(
    move(box(0.098, 0.026, 0.024, 0.058, 0.278, 0.152), rotZ(0.4, 0.058, 0.278)),
  ));
  // Fluffy black mascot hair flowing continuously around the back-sides of the head behind the ears
  add("head", "hair", C.hair, join(
    pair(move(ellipsoid(0.132, 0.19, -0.058, 0.034, 0.1, 0.066, 7), rotZ(-0.18, 0.132, 0.19))),
    pair(ellipsoid(0.115, 0.265, -0.048, 0.03, 0.068, 0.072, 6)),
    ellipsoid(0, 0.2, -0.116, 0.138, 0.11, 0.058, 8),
  ));
  // Iconic tall black fore-and-aft Commodore hat with sharp pointed V-peak dipping between brows
  add("head", "hat", C.hatBlack, join(
    loft(MR_C_HAT, 10, true, true),
    // Sharp triangular front brim V-peak dipping cleanly between the fierce eyebrows
    move(loft([
      { y: 0.27, rx: 0.018, rz: 0.018, z: 0.185 },
      { y: 0.34, rx: 0.092, rz: 0.052, z: 0.15 },
      { y: 0.39, rx: 0.12, rz: 0.06, z: 0.12 },
    ], 4), rotX(0.0, 0.33, 0.15)),
  ));
  // Vivid Vanderbilt gold fuzzy center crest hugging the exact MR_C_HAT contour front-to-top-to-back
  add("head", "hatGold", C.gold, join(
    // Front gold stripe following the hat slope tightly down into the V-peak
    move(loft([
      { y: 0.295, rx: 0.022, rz: 0.026, z: 0.188 },
      { y: 0.38, rx: 0.034, rz: 0.028, z: 0.186 },
      { y: 0.48, rx: 0.036, rz: 0.028, z: 0.158 },
      { y: 0.565, rx: 0.036, rz: 0.028, z: 0.12 },
      { y: 0.625, rx: 0.036, rz: 0.028, z: 0.082 },
    ], 4), rotX(0, 0, 0)),
    // Top ridge crest running front-to-back across the peak
    box(0.066, 0.052, 0.195, 0, 0.632, -0.016),
    // Back gold stripe following the rear hat slope tightly
    loft([
      { y: 0.33, rx: 0.032, rz: 0.026, z: -0.18 },
      { y: 0.48, rx: 0.034, rz: 0.028, z: -0.165 },
      { y: 0.565, rx: 0.034, rz: 0.028, z: -0.135 },
      { y: 0.625, rx: 0.034, rz: 0.028, z: -0.105 },
    ], 4),
    // Slightly wider gold piping flush along the side flaps
    pair(loft([
      { y: 0.36, rx: 0.008, rz: 0.012, x: 0.142, z: -0.005 },
      { y: 0.48, rx: 0.008, rz: 0.012, x: 0.098, z: -0.01 },
      { y: 0.56, rx: 0.008, rz: 0.012, x: 0.062, z: -0.014 },
    ], 4)),
    pair(loft([
      { y: 0.36, rx: 0.008, rz: 0.012, x: 0.139, z: -0.052 },
      { y: 0.48, rx: 0.008, rz: 0.012, x: 0.096, z: -0.054 },
      { y: 0.56, rx: 0.008, rz: 0.012, x: 0.06, z: -0.052 },
    ], 4)),
  ));

  // TORSO: black Commodore admiral tailcoat, white horizontal braided chest cords, double-breasted brass buttons, gold piping, gold belt, coat tails.
  add("torso", "coat", C.coatBlack, join(
    loft(COAT_CORE, 10),
    // High standing naval collar
    loft([{ y: 0.56, rx: 0.15, rz: 0.095, z: -0.006 }, { y: 0.635, rx: 0.148, rz: 0.095, z: -0.006 }], 10, false, false),
    // Dramatic open flaring black coat tails hanging past the hips and thighs
    pair(move(move(box(0.145, 0.42, 0.045, 0.125, -0.22, -0.095), rotY(0.22, 0.125, -0.095)), rotZ(-0.1, 0.125, -0.22))),
    // Back coat skirt tail
    box(0.26, 0.36, 0.045, 0, -0.2, -0.12),
  ));
  // Subtle front chest bib panel for clean silhouette depth
  add("torso", "placket", C.coatHighlight, box(0.21, 0.44, 0.02, 0, 0.34, 0.128));
  // Gold piping framing the standing collar, shoulders/epaulettes, placket edges, and coat tail borders
  add("torso", "goldTrim", C.gold, join(
    // Standing collar gold top band
    loft([{ y: 0.618, rx: 0.152, rz: 0.098, z: -0.006 }, { y: 0.638, rx: 0.152, rz: 0.098, z: -0.006 }], 10, false, false),
    // Broad shoulder epaulette trim stripes hugging the shoulder line
    pair(move(box(0.118, 0.02, 0.088, 0.2, 0.54, -0.002), rotZ(-0.24, 0.2, 0.54))),
    // Vertical gold borders framing the chest placket V/panel
    pair(move(box(0.018, 0.45, 0.024, 0.112, 0.34, 0.132), rotZ(-0.08, 0.112, 0.34))),
    // Gold piping curving along the front edges of the open coat tails
    pair(move(box(0.02, 0.42, 0.052, 0.195, -0.22, -0.085), rotZ(-0.1, 0.195, -0.22))),
    // Bottom gold trim hem on back coat tail
    box(0.275, 0.024, 0.052, 0, -0.375, -0.12),
  ));
  // Crisp white horizontal braided naval cords across the chest (5 rows)
  const cordRows = [0.47, 0.395, 0.32, 0.245, 0.17];
  add("torso", "cords", C.cordWhite, join(
    ...cordRows.map((y, idx) => box(0.2 - idx * 0.012, 0.014, 0.018, 0, y, 0.142)),
    // Top white shoulder braid loop
    box(0.24, 0.015, 0.018, 0, 0.515, 0.132),
  ));
  // Double-breasted shiny brass buttons flanking each white braided cord row
  add("torso", "buttons", C.brass, join(
    ...cordRows.map((y, idx) => pair(ellipsoid(0.1 - idx * 0.006, y, 0.147, 0.016, 0.016, 0.009, 6))),
    pair(ellipsoid(0.12, 0.515, 0.138, 0.016, 0.016, 0.009, 6)),
  ));
  // Wide vivid gold waist belt/sash + chunky black rectangular buckle
  add("torso", "belt", C.gold, loft([
    { y: 0.025, rx: 0.214, rz: 0.132 },
    { y: 0.105, rx: 0.214, rz: 0.132 },
  ], 10, false, false));
  add("torso", "buckle", C.beltBlack, join(
    box(0.088, 0.086, 0.026, 0, 0.065, 0.134),
  ));
  add("torso", "buckleInner", C.gold, box(0.052, 0.05, 0.028, 0, 0.065, 0.137));

  // ARMS: black naval sleeves with 3 bold gold admiral stripes at the cuffs + bulky crisp white mascot gloves.
  add("upperArm", "sleeve", C.coatBlack, hexTube([
    { y: -0.32, rx: 0.06, rz: 0.062 },
    { y: -0.2, rx: 0.065, rz: 0.067 },
    { y: -0.06, rx: 0.072, rz: 0.072 },
    { y: 0.04, rx: 0.058, rz: 0.062 },
  ]));
  add("forearm", "sleeve", C.coatBlack, hexTube([
    { y: -0.245, rx: 0.052, rz: 0.056 },
    { y: -0.1, rx: 0.056, rz: 0.06 },
    { y: 0.035, rx: 0.06, rz: 0.062 },
  ], true, false));
  // Three crisp gold admiral rank stripes around each cuff
  add("forearm", "cuffStripes", C.gold, join(
    hexTube([{ y: -0.225, rx: 0.055, rz: 0.059 }, { y: -0.205, rx: 0.055, rz: 0.059 }], false, false),
    hexTube([{ y: -0.19, rx: 0.056, rz: 0.06 }, { y: -0.17, rx: 0.056, rz: 0.06 }], false, false),
    hexTube([{ y: -0.155, rx: 0.057, rz: 0.061 }, { y: -0.135, rx: 0.057, rz: 0.061 }], false, false),
  ));
  // Bulky crisp white mascot gloves
  add("forearm", "gloveCuff", C.gloveWhite, hexTube([{ y: -0.285, rx: 0.048, rz: 0.052 }, { y: -0.24, rx: 0.05, rz: 0.054 }], true, true));
  add("forearm", "glove", C.gloveWhite, join(
    box(0.054, 0.095, 0.09, 0, -0.32, 0.004),
    box(0.044, 0.072, 0.082, 0, -0.39, 0.004),
    move(box(0.032, 0.066, 0.03, 0, -0.305, 0.056), rotX(0.35, -0.28, 0.048)),
  ));

  // LEGS: sleek black trousers tucked into tall black cuffed knee-high naval boots.
  add("thigh", "trouser", C.coatBlack, hexTube([
    { y: -0.46, rx: 0.084, rz: 0.086 },
    { y: -0.3, rx: 0.092, rz: 0.094 },
    { y: -0.1, rx: 0.105, rz: 0.107 },
    { y: 0.04, rx: 0.09, rz: 0.094 },
  ], true, false));
  add("shin", "boot", C.bootBlack, hexTube([
    { y: -0.34, rx: 0.076, rz: 0.078 },
    { y: -0.05, rx: 0.084, rz: 0.086 },
    { y: 0.07, rx: 0.09, rz: 0.092 },
  ], true, true));
  add("shin", "bootCuff", C.bootCuff, hexTube([
    { y: 0.04, rx: 0.094, rz: 0.096 },
    { y: 0.095, rx: 0.096, rz: 0.098 },
  ], false, true));

  // FEET: chunky black naval boots.
  add("foot", "boot", C.bootBlack, alongZ([
    { z: -0.08, w: 0.036, h: 0.025, cy: -0.045 },
    { z: -0.045, w: 0.05, h: 0.032, cy: -0.04 },
    { z: 0.06, w: 0.055, h: 0.026, cy: -0.045 },
    { z: 0.165, w: 0.054, h: 0.022, cy: -0.052 },
    { z: 0.225, w: 0.034, h: 0.015, cy: -0.058 },
  ], 7));

  return out;
}
