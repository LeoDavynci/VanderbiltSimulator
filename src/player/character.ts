import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";

export type RGB = readonly [number, number, number];

/** Player or student look. Every field but the two booleans is an index into one of the option lists below, so a save stays tiny. */
export interface Look {
  female: boolean; hair: number; cloth: number; // hair and cloth are the hair and clothing colors
  heritage: number; skin: number; height: number; build: number; hairStyle: number;
  top: number; bottom: number; bottomColor: number; shoes: number; shoeColor: number; bag: number; bagColor: number;
  glasses: number; hat: number; hatColor: number; scarf: number; scarfColor: number; headphones: number; cup: number;
  faceShape: number; brows: number; eyeColor: number;
  facialHair?: "mustache" | "goatee" | "beard";
}

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const palette = (list: readonly (readonly [string, string])[]) => ({ colors: list.map(([h]) => hex(h)), labels: list.map(([, l]) => l) });

const HAIR = palette([["#2b1d16", "Dark brown"], ["#0f0f0f", "Black"], ["#4a2f1e", "Brown"], ["#7a5232", "Light brown"], ["#b07a44", "Dark blonde"],
  ["#dcb868", "Blonde"], ["#8a3a1c", "Auburn"], ["#b9b9b3", "Silver"], ["#e08aab", "Pink"], ["#4a74c9", "Blue"]]);
const CLOTH = palette([["#a3151f", "Red"], ["#efe9e0", "Cream"], ["#1f2125", "Black"], ["#6b7580", "Grey"], ["#26407a", "Navy"], ["#2f7d5a", "Green"],
  ["#d9a21f", "Gold"], ["#d4602f", "Orange"], ["#6a4a9a", "Purple"], ["#6fb0d8", "Sky blue"], ["#e49abb", "Pink"], ["#5a3f2b", "Brown"]]);
// Light to deep. The third is the tone the model always had, so it is the default.
const SKIN = palette([["#f3d2bd", "Very light"], ["#e9bb9c", "Light"], ["#deab85", "Light medium"], ["#c99068", "Medium"], ["#b47c55", "Tan"],
  ["#9c6640", "Medium brown"], ["#835233", "Brown"], ["#6a4029", "Dark brown"], ["#53311f", "Deep"], ["#3e2418", "Very deep"]]);
const BOTTOM = palette([["#333b52", "Dark denim"], ["#4a6a95", "Light denim"], ["#1c1c1f", "Black"], ["#8a8f98", "Grey"], ["#b8a47e", "Khaki"],
  ["#5d6440", "Olive"], ["#e8e4da", "Cream"], ["#6b3b2a", "Brown"], ["#7a2030", "Maroon"]]);
const SHOE = palette([["#ebebe6", "White"], ["#1d1d1f", "Black"], ["#8b8f95", "Grey"], ["#b0322b", "Red"], ["#2b3e6e", "Navy"], ["#a0774a", "Tan"],
  ["#3c6e4f", "Green"], ["#d9c8a9", "Beige"]]);
const BAG = palette([["#b83826", "Brick"], ["#1f2125", "Black"], ["#26407a", "Navy"], ["#2f7d5a", "Green"], ["#6b7580", "Grey"], ["#d9a21f", "Mustard"],
  ["#8a5a3a", "Leather"], ["#e49abb", "Pink"], ["#d8cbb0", "Canvas"]]);

// The first is the near black every face had, so an old save keeps it.
const EYES = palette([["#120e0d", "Dark"], ["#4a2c17", "Brown"], ["#6b5321", "Hazel"], ["#2f6a40", "Green"], ["#2f62a0", "Blue"], ["#69737d", "Grey"]]);

export const EYE_COLORS: readonly RGB[] = EYES.colors;
export const FACE_SHAPES: readonly { id: string; label: string }[] = [{ id: "original", label: "Original" }, { id: "soft", label: "Soft" }, { id: "angular", label: "Angular" }];
export const BROWS: readonly { id: string; label: string }[] = [{ id: "original", label: "Original" }, { id: "straight", label: "Straight" }, { id: "arched", label: "Arched" }];
export const HAIR_COLORS: readonly RGB[] = HAIR.colors;
export const CLOTH_COLORS: readonly RGB[] = CLOTH.colors;
export const SKIN_TONES: readonly RGB[] = SKIN.colors;
export const BOTTOM_COLORS: readonly RGB[] = BOTTOM.colors;
export const SHOE_COLORS: readonly RGB[] = SHOE.colors;
export const BAG_COLORS: readonly RGB[] = BAG.colors;

/** Face proportions as small multipliers on one shared face: nose width and projection, lip fullness, eye opening, head width. */
export interface Face { noseW: number; noseP: number; lips: number; eyeH: number; headW: number }
/** Heritage sets typical face proportions and, for random students, the usual skin tones and natural hair colors. It locks nothing. */
export const HERITAGES: readonly { id: string; label: string; face: Face; tones: readonly number[]; hair: readonly number[] }[] = [
  { id: "european", label: "European", face: { noseW: 0.92, noseP: 1.12, lips: 0.92, eyeH: 1, headW: 0.98 }, tones: [0, 1, 2], hair: [0, 2, 3, 4, 5, 6] },
  { id: "african", label: "African", face: { noseW: 1.2, noseP: 0.92, lips: 1.22, eyeH: 1, headW: 1 }, tones: [5, 6, 7, 8, 9], hair: [1, 0] },
  { id: "eastAsian", label: "East Asian", face: { noseW: 1, noseP: 0.86, lips: 1, eyeH: 0.8, headW: 1.03 }, tones: [0, 1, 2, 3], hair: [1, 0] },
  { id: "southAsian", label: "South Asian", face: { noseW: 1.05, noseP: 1.02, lips: 1.05, eyeH: 1, headW: 1 }, tones: [3, 4, 5, 6], hair: [1, 0] },
  { id: "latino", label: "Latino", face: { noseW: 1.06, noseP: 1, lips: 1.06, eyeH: 0.95, headW: 1.01 }, tones: [2, 3, 4, 5], hair: [0, 1, 2] },
  { id: "middleEastern", label: "Middle Eastern", face: { noseW: 1, noseP: 1.15, lips: 1, eyeH: 0.98, headW: 0.98 }, tones: [2, 3, 4], hair: [0, 1, 2] },
];
/** Root scale. Average is 1, the scale the rider fit is measured at. */
export const HEIGHTS: readonly { id: string; label: string; scale: number }[] = [
  { id: "short", label: "Short", scale: 0.92 }, { id: "belowAverage", label: "Below average", scale: 0.96 }, { id: "average", label: "Average", scale: 1 },
  { id: "tall", label: "Tall", scale: 1.04 }, { id: "veryTall", label: "Very tall", scale: 1.08 },
];
/** torso: width and depth scale of the trunk, hips and bag. limb: thickness of arms and legs. Joints never move. */
export const BUILDS: readonly { id: string; label: string; torso: readonly [number, number]; limb: number }[] = [
  { id: "slim", label: "Slim", torso: [0.9, 0.88], limb: 0.86 }, { id: "average", label: "Average", torso: [1, 1], limb: 1 },
  { id: "athletic", label: "Athletic", torso: [1.07, 1.03], limb: 1.12 }, { id: "heavy", label: "Heavy", torso: [1.14, 1.24], limb: 1.2 },
];
export const HAIR_STYLES: readonly { id: string; label: string }[] = [
  { id: "buzz", label: "Buzz cut" }, { id: "short", label: "Short" }, { id: "curly", label: "Curly" },
  { id: "long", label: "Long" }, { id: "ponytail", label: "Ponytail" }, { id: "bun", label: "Bun" },
  // appended so saved indexes keep their style
  { id: "bald", label: "Bald" }, { id: "fade", label: "Fade" }, { id: "sidepart", label: "Side part" }, { id: "curtains", label: "Curtains" },
  { id: "bob", label: "Bob" }, { id: "afro", label: "Afro" }, { id: "braids", label: "Braids" }, { id: "locs", label: "Locs" },
];
export const TOPS: readonly { id: string; label: string; longSleeve: boolean; collar: boolean }[] = [
  { id: "tee", label: "T-shirt", longSleeve: false, collar: false }, { id: "polo", label: "Polo", longSleeve: false, collar: true },
  { id: "longsleeve", label: "Long sleeve", longSleeve: true, collar: false }, { id: "hoodie", label: "Hoodie", longSleeve: true, collar: false },
];
export const BOTTOMS: readonly { id: string; label: string }[] = [{ id: "pants", label: "Pants" }, { id: "shorts", label: "Shorts" }, { id: "skirt", label: "Skirt" }];
export const SHOES: readonly { id: string; label: string; high: boolean; darkSole: boolean }[] = [
  { id: "sneakers", label: "Sneakers", high: false, darkSole: false }, { id: "highTops", label: "High-tops", high: true, darkSole: false },
  { id: "boots", label: "Boots", high: true, darkSole: true },
];
export const BAGS: readonly { id: string; label: string }[] = [
  { id: "none", label: "None" }, { id: "backpack", label: "Backpack" }, { id: "messenger", label: "Messenger bag" }, { id: "tote", label: "Tote" },
];

export const GLASSES: readonly { id: string; label: string }[] = [
  { id: "none", label: "None" }, { id: "round", label: "Round" }, { id: "square", label: "Square" }, { id: "shades", label: "Sunglasses" },
];
export const HATS: readonly { id: string; label: string }[] = [
  { id: "none", label: "None" }, { id: "cap", label: "Cap" }, { id: "beanie", label: "Beanie" }, { id: "bucket", label: "Bucket hat" },
];
const SCARVES = ["None", "Scarf"], HEADPHONES = ["None", "Headphones"], CUPS = ["None", "Coffee cup"];
/** Optional extras: random students mostly go without. */
const ACCESSORIES: ReadonlySet<string> = new Set(["glasses", "hat", "scarf", "headphones", "cup"]);

export type LookIndexKey = Exclude<keyof Look, "female" | "facialHair">;
/** Every index field with its menu label and option labels (and swatch colors for palettes), in menu order. */
export const LOOK_FIELDS: readonly { key: LookIndexKey; label: string; options: readonly string[]; colors?: readonly RGB[] }[] = [
  { key: "heritage", label: "Heritage", options: HERITAGES.map((o) => o.label) },
  { key: "skin", label: "Skin tone", options: SKIN.labels, colors: SKIN_TONES },
  { key: "height", label: "Height", options: HEIGHTS.map((o) => o.label) },
  { key: "build", label: "Build", options: BUILDS.map((o) => o.label) },
  { key: "hairStyle", label: "Hair style", options: HAIR_STYLES.map((o) => o.label) },
  { key: "hair", label: "Hair color", options: HAIR.labels, colors: HAIR_COLORS },
  { key: "top", label: "Top", options: TOPS.map((o) => o.label) },
  { key: "cloth", label: "Top color", options: CLOTH.labels, colors: CLOTH_COLORS },
  { key: "bottom", label: "Bottom", options: BOTTOMS.map((o) => o.label) },
  { key: "bottomColor", label: "Bottom color", options: BOTTOM.labels, colors: BOTTOM_COLORS },
  { key: "shoes", label: "Shoes", options: SHOES.map((o) => o.label) },
  { key: "shoeColor", label: "Shoe color", options: SHOE.labels, colors: SHOE_COLORS },
  { key: "bag", label: "Bag", options: BAGS.map((o) => o.label) },
  { key: "bagColor", label: "Bag color", options: BAG.labels, colors: BAG_COLORS },
  { key: "glasses", label: "Glasses", options: GLASSES.map((o) => o.label) },
  { key: "hat", label: "Hat", options: HATS.map((o) => o.label) },
  { key: "hatColor", label: "Hat color", options: CLOTH.labels, colors: CLOTH_COLORS },
  { key: "scarf", label: "Scarf", options: SCARVES },
  { key: "scarfColor", label: "Scarf color", options: CLOTH.labels, colors: CLOTH_COLORS },
  { key: "headphones", label: "Headphones", options: HEADPHONES },
  { key: "cup", label: "Coffee", options: CUPS },
];

/** Face detail, shaped like LOOK_FIELDS but apart from it: the crowd has no faces, and randomLook's decks must not shift. Option 0 is the original face. */
export const FACE_FIELDS: typeof LOOK_FIELDS = [
  { key: "faceShape", label: "Face shape", options: FACE_SHAPES.map((o) => o.label) },
  { key: "brows", label: "Eyebrows", options: BROWS.map((o) => o.label) },
  { key: "eyeColor", label: "Eye color", options: EYES.labels, colors: EYE_COLORS },
];

/** Face detail for a named or seated person, from its own stream of their stable seed so nothing else about them changes. */
export function faceVariety(seed: number): Pick<Look, "faceShape" | "brows" | "eyeColor"> {
  const rng = mulberry32((seed ^ 0x5eedface) >>> 0), pick = (n: number) => Math.floor(rng() * n);
  return { faceShape: pick(FACE_SHAPES.length), brows: pick(BROWS.length), eyeColor: pick(EYE_COLORS.length) };
}

/** The two on/off fields, labeled like LOOK_FIELDS: option 0 is false, option 1 true. */
export const LOOK_TOGGLES: readonly { key: "female"; label: string; options: readonly [string, string] }[] = [
  { key: "female", label: "Body", options: ["Male", "Female"] },
];

// The defaults keep the old model's colors: skin, dark denim pants, white shoes and a brick backpack.
const HOODIE = 3;
export const defaultLook = (): Look => ({
  female: false, hair: 0, cloth: 4, heritage: 0, skin: 2, height: 2, build: 1, hairStyle: 1,
  top: HOODIE, bottom: 0, bottomColor: 0, shoes: 0, shoeColor: 0, bag: 1, bagColor: 0,
  glasses: 0, hat: 0, hatColor: 0, scarf: 0, scarfColor: 0, headphones: 0, cup: 0,
  faceShape: 0, brows: 0, eyeColor: 0,
});
const LONG_HAIR = 3, SHORT_HAIR = 1;

/** Fills gaps and clamps indexes so an old or hand-edited save can never index outside a list. An old save without a hair style keeps its look: long if female. */
export function normalizeLook(raw?: Partial<Look> | null): Look {
  const d = defaultLook(), female = typeof raw?.female === "boolean" ? raw.female : d.female;
  const idx = (v: unknown, n: number, fallback: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : fallback);
  const out: Look = { ...d, female, hairStyle: female ? LONG_HAIR : SHORT_HAIR };
  for (const f of [...LOOK_FIELDS, ...FACE_FIELDS]) out[f.key] = idx(raw?.[f.key], f.options.length, out[f.key]);
  const facialHair = raw?.facialHair;
  if (facialHair === "mustache" || facialHair === "goatee" || facialHair === "beard") out.facialHair = facialHair;
  // saves from when the hoodie was a separate switch
  const hoodie = (raw as { hoodie?: boolean } | null | undefined)?.hoodie;
  if (hoodie === true) out.top = HOODIE;
  else if (hoodie === false && out.top === HOODIE) out.top = 0;
  return out;
}

export const heightScale = (l: Look): number => HEIGHTS[l.height]?.scale ?? 1;

/** A random student. Pass the same deck to every call and each field deals from its own shuffled deck, so every option of the
 * dealt fields turns up once the crowd is as big as the longest list. Skin, hair color, height and skirts are then nudged toward
 * what is typical, so those can miss an option. */
export function randomLook(rng: () => number, deck = new Map<string, number[]>()): Look {
  const pick = (n: number) => Math.min(n - 1, Math.floor(rng() * n));
  const deal = (key: string, n: number): number => {
    let q = deck.get(key);
    if (!q || q.length === 0) {
      q = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = pick(i + 1); [q[i], q[j]] = [q[j]!, q[i]!]; }
      deck.set(key, q);
    }
    return q.pop()!;
  };
  const l = defaultLook();
  for (const f of LOOK_FIELDS) {
    const n = f.options.length, v = deal(f.key, ACCESSORIES.has(f.key) ? n * 3 : n); // a deck three times as long, the extra cards blank
    l[f.key] = v < n ? v : 0;
  }
  l.female = deal("female", 2) === 1;
  const odds = CONFIG.crowd.lookOdds, h = HERITAGES[l.heritage]!;
  if (rng() < odds.heritageTone) l.skin = h.tones[pick(h.tones.length)]!;
  if (rng() < odds.naturalHair) l.hair = h.hair[pick(h.hair.length)]!;
  if (l.female && l.height > 0 && rng() < odds.shorterWoman) l.height--;
  if (!l.female && l.bottom === 2) l.bottom = 0; // skirts on women only
  return l;
}
