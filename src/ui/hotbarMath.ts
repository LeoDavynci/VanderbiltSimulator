import type { RideModel } from "../player/rideFit";
// Pure rules for the mode hotbar: which slot is which, which one is active, and what a key press asks for.
export type ModeId = "walk" | "bike" | "squirrel" | "car" | "scooter" | "onewheel" | "drone" | "swing"; // the onewheel shares the scooter slot
export type SlotId = Exclude<ModeId, "onewheel">;
export interface Slot { id: SlotId; name: string; code: string }

/** Left to right. The number on the slot is its key. */
export const SLOTS: readonly Slot[] = [
  { id: "walk", name: "On foot", code: "Digit1" },
  { id: "bike", name: "Bike", code: "Digit2" },
  { id: "squirrel", name: "Squirrel", code: "Digit3" },
  { id: "car", name: "Car", code: "Digit4" },
  { id: "scooter", name: "Scooter", code: "Digit5" },
  { id: "drone", name: "Drone", code: "Digit6" },
  { id: "swing", name: "Web swing", code: "Digit7" },
];

/** The bikes and scooters behind their slots, in the picker's order: what each is called and what it is good at. */
export interface RideType { model: RideModel; name: string; about: string }
export const RIDE_TYPES: Readonly<Record<"bike" | "scooter", readonly RideType[]>> = {
  bike: [
    { model: "bike", name: "City bike", about: "A bit of everything" },
    { model: "roadBike", name: "Road bike", about: "Fastest on pavement, hates grass" },
    { model: "mountainBike", name: "Mountain bike", about: "Grass and hills are nothing" },
    { model: "cruiser", name: "Cruiser", about: "Rolls and rolls without pedaling" },
    { model: "bmx", name: "BMX", about: "Big hops, spins in the air" },
  ],
  scooter: [
    { model: "scooter", name: "Electric scooter", about: "Quick to start and stop" },
    { model: "kickScooter", name: "Kick scooter", about: "Foot power: slow but nimble" },
    { model: "trailScooter", name: "Off-road scooter", about: "Big, fast and rough anywhere" },
    { model: "onewheel", name: "Onewheel", about: "Lean to carve, floats on grass" },
  ],
};
export type TypedSlot = keyof typeof RIDE_TYPES;
export const isTyped = (id: string): id is TypedSlot => id in RIDE_TYPES;
/** The slot a mode lights. */
export const slotOf = (mode: ModeId): SlotId => (mode === "onewheel" ? "scooter" : mode);
export const typeOf = (model: RideModel): RideType & { slot: TypedSlot } => {
  for (const slot of ["bike", "scooter"] as const) { const t = RIDE_TYPES[slot].find((q) => q.model === model); if (t) return { ...t, slot }; }
  throw new Error(`no slot for ${model}`);
};
/** The next type along in the picker, round and round. */
export function stepType(slot: TypedSlot, model: RideModel, step: number): RideModel {
  const list = RIDE_TYPES[slot], n = list.length, i = list.findIndex((t) => t.model === model);
  return list[(((i + step) % n) + n) % n]!.model;
}

/** Scroll into steps: a notched wheel moves one a notch, and a trackpad's stream of small ones is added up. at: when the last step was, s. */
export interface WheelSteps { sum: number; at: number }
export function wheelStep(s: WheelSteps, dy: number, now: number, px: number, restSec: number): -1 | 0 | 1 {
  if (now - s.at < restSec) return 0;
  s.sum = s.sum * dy < 0 ? dy : s.sum + dy;
  if (Math.abs(s.sum) < px) return 0;
  const step = s.sum > 0 ? 1 : -1;
  s.sum = 0; s.at = now;
  return step;
}

export type HotbarId = SlotId | "meteor"; // meteor is a slot on the bar, not a way of getting around

export interface ModeState { squirrel: boolean; ride: "bike" | "scooter" | "onewheel" | "car" | null; drone: boolean; swing: boolean }

/** The slot to light up. Something you are in beats the swing switch, which only counts on foot. */
export const activeMode = (s: ModeState): ModeId => (s.drone ? "drone" : s.squirrel ? "squirrel" : s.ride ?? (s.swing ? "swing" : "walk"));

export const slotForCode = (code: string): Slot | undefined => SLOTS.find((s) => s.code === code);

/** Pressing the slot you are already in goes back on foot. */
export const targetMode = (active: ModeId, pressed: ModeId): ModeId => (pressed === active ? "walk" : pressed);

/** The number shown on a slot. */
export const slotNumber = (slot: Slot): string => slot.code.replace("Digit", "");
