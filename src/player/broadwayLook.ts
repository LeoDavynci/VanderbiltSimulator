import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";
import type { Look } from "./character";

// Only NPCs carry this trim. Keep the player editor, network and save indexes unchanged.
export type CrowdLook = Look & { nightOut?: "crop" | "mini"; western?: boolean; chapter?: "delta" | "pike"; sleeveless?: boolean; tallBoots?: boolean };

const red = 0, cream = 1, black = 2, navy = 4, green = 5, gold = 6, purple = 8, sky = 9, pink = 10, brown = 11;
const denim = 0, faded = 1, dark = 2, khaki = 4, white = 6;
const pants = 0, shorts = 1, skirt = 2;

/** An independent stream per visitor so changing outfits never changes paths or the campus wardrobe. */
export function broadwayLook(base: Look, seed: number): CrowdLook {
  const rng = mulberry32(seed), pick = (...options: number[]) => options[Math.floor(rng() * options.length)]!;
  const odds = CONFIG.broadway.outfits;
  const look: CrowdLook = { ...base, bag: 0, scarf: 0, cup: 0, headphones: 0, hat: 0, glasses: base.glasses === 3 ? 0 : base.glasses,
    top: 0, cloth: pick(red, black, cream, navy, sky, pink, purple), bottom: pants, bottomColor: pick(denim, faded, dark), shoes: 0, shoeColor: 0 };
  if (!base.female && rng() < odds.chapter) {
    const chapter = rng() < 0.5 ? "delta" : "pike";
    return { ...look, chapter, cloth: chapter === "delta" ? pick(navy, purple) : pick(red, black),
      hat: pick(0, 1), hatColor: pick(cream, navy), bottom: pick(shorts, pants), bottomColor: pick(khaki, faded, white) };
  }
  look.western = rng() < odds.western;
  if (look.western) {
    look.hat = 3; // tuck hair, with a bucket brim as fallback on the realistic rig
    look.hatColor = base.female ? pick(cream, pink, black, brown) : pick(cream, brown, black);
  }
  if (base.female) {
    look.sleeveless = rng() < odds.tank;
    look.bottom = pick(shorts, skirt, skirt, pants);
    if (look.bottom === skirt && rng() < odds.match) {
      // Matching black or ivory separates read as a dress.
      look.cloth = pick(black, cream);
      look.bottomColor = look.cloth === cream ? white : dark;
    }
  } else {
    look.top = pick(0, 1, 1, 2);
    look.cloth = pick(black, cream, green, navy, red, sky, gold);
    if (!look.western) { look.hat = pick(0, 0, 1); look.hatColor = pick(black, navy, cream); }
  }
  if (base.female && rng() < odds.nightOut) {
    look.nightOut = rng() < 0.5 ? "crop" : "mini";
    look.sleeveless = true;
    look.cloth = pick(red, black, pink, cream, purple);
    look.bottom = look.nightOut === "mini" ? skirt : shorts;
    look.bottomColor = look.nightOut === "mini" ? dark : pick(faded, denim, dark);
  }
  if (look.western || rng() < odds.boots) {
    look.shoes = 2;
    look.tallBoots = true;
    look.shoeColor = pick(0, 1, 5);
  }
  return look;
}
