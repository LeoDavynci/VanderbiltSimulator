// Pure rules for the mode hotbar: which slot is which, which one is active, and what a key press asks for.
export type ModeId = "walk" | "bike" | "squirrel" | "car" | "scooter" | "drone" | "swing";
export interface Slot { id: ModeId; name: string; code: string }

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

export type HotbarId = ModeId | "meteor"; // meteor is a slot on the bar, not a way of getting around

export interface ModeState { squirrel: boolean; ride: "bike" | "scooter" | "car" | null; drone: boolean; swing: boolean }

/** The slot to light up. Something you are in beats the swing switch, which only counts on foot. */
export const activeMode = (s: ModeState): ModeId => (s.drone ? "drone" : s.squirrel ? "squirrel" : s.ride ?? (s.swing ? "swing" : "walk"));

export const slotForCode = (code: string): Slot | undefined => SLOTS.find((s) => s.code === code);

/** Pressing the slot you are already in goes back on foot. */
export const targetMode = (active: ModeId, pressed: ModeId): ModeId => (pressed === active ? "walk" : pressed);

/** The number shown on a slot. */
export const slotNumber = (slot: Slot): string => slot.code.replace("Digit", "");
