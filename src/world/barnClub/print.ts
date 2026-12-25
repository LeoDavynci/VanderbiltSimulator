// The barn's signs: painted boards, feed sacks and a few words in tube.
import { CONFIG } from "../../core/config";
import { signSheet } from "../luckyClub/print";

export const BARN_SHEET = signSheet({
  tires: { size: [620, 170], lines: ["WIPE YOUR TIRES"], ink: "#2b1a0e", bg: "#e9c46a", font: "slab" },
  rules: { size: [520, 620], lines: ["BARN RULES", "1. Shut the gate", "2. Do not feed the tractor", "3. The corn is watching", "4. No plowing before midnight", "5. Hay is for bales", "6. If it rains, it is soda"], ink: "#fff1d0", bg: "#5a2416", font: "slab", small: [1.5, 1, 1, 1, 1, 1, 1] },
  dipstick: { size: [560, 150], lines: ["THE DIPSTICK"], ink: "#ffb52e", font: "tall" }, diesel: { size: [760, 150], lines: ["DIESEL & DAZZLE"], ink: "#7dff6a", font: "tall" }, hayloft: { size: [560, 150], lines: ["THE HAYLOFT"], ink: "#ffd35a", font: "west" },
  maze: { size: [760, 200], lines: ["CORN MAZE", "one path. people still get lost."], ink: "#7dff6a", font: "slab", small: [1, 0.42] }, chute: { size: [520, 260], lines: ["GRAIN CHUTE", "arms in, dignity optional"], ink: "#2b1a0e", bg: "#e9c46a", font: "slab", small: [1, 0.5] }, bin: { size: [520, 170], lines: ["CORN PIT", "not for eating (again)"], ink: "#2b1a0e", bg: "#f0dca2", font: "slab", small: [1, 0.5] },
  beast: { size: [700, 230], lines: ["TRACTULA", "eight legs, one gear"], ink: "#ff6a2e", font: "slab", small: [1, 0.44] }, dj: { size: [620, 120], lines: ["DJ CROP TOP"], ink: "#fff0c8", font: "slab" }, silo: { size: [240, 640], lines: ["G", "R", "A", "I", "N"], ink: "#fff0c8", font: "slab" },
  menu: { size: [440, 540], lines: ["ON TAP", "Premium Unleaded  $17", "Hydraulic Fluid (blue)  $15", "Combine Harvester  $24", "Mud Season  $12", "Water, still warm  $5"], ink: "#fff1d0", bg: "#26331c", font: "slab", small: [1.4, 1, 1, 1, 1, 1] },
  out: { size: [520, 120], lines: ["BROADWAY", "mind the livestock"], ink: "#7dffa0", font: "tall", small: [1, 0.6] }, up: { size: [420, 120], lines: ["TO THE HAYLOFT"], ink: "#ffd35a", font: "tall" }, sack: { size: [360, 420], lines: ["50 LB", "GLITTER", "FEED", "for show use only"], ink: "#7a2a1a", bg: "#e8d7ae", font: "slab", small: [0.7, 1, 1, 0.4] },
  horsepower: { size: [900, 170], lines: ["HORSEPOWER HOUR"], ink: "#ffb52e", font: "west" }, mudflap: { size: [420, 300], lines: ["HONK", "IF YOU LOVE", "SILAGE"], ink: "#e9e2cf", bg: "#14110d", font: "tall", small: [1, 0.6, 1] },
} as const, CONFIG.barnClub.sheet);
export type BarnSign = keyof typeof BARN_SHEET.place;
export const BARN_RIBBON = "TONIGHT: DJ CROP TOP   *   TRACTULA HAS BEEN FED   *   LOST: ONE SCARECROW, DO NOT APPROACH   *   THE CORN IS LISTENING   *   PLEASE RETURN THE COMBINE BY SUNDAY   *   ";
