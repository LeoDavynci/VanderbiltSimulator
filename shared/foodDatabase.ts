// The food database: every food and drink the player can buy, in one place. The menus of the Alumni cafe and Cook Out, prices and boosts all read it.
// The order matters: an item's position is its 3D model (src/props/cafeModels.ts) and its picture
// (public/cafe/<position>.png). Add new items at the end, with a model.

export interface Food {
  name: string;
  kind: "coffee" | "cold" | "boba" | "food" | "shake"; // food is bitten from a plate, the rest are drunk. Shakes are sold at Cook Out, everything else at Alumni
  price: number; // Commodore Cash
  speed: number; // running speed multiplier, 1 for none
  jump: number; // jump strength multiplier, 1 for none
  sec: number; // how long the boost lasts from the latest sip or bite
  line: string; // what the barista says when you order it
}

export const FOODS: readonly Food[] = [
  { name: "Oat Milk Existential Latte", kind: "coffee", price: 6, speed: 1.15, jump: 1, sec: 60, line: "Comes with a light foam of dread. On it." },
  { name: "Finals Week Quad Shot", kind: "coffee", price: 5, speed: 1.6, jump: 1, sec: 30, line: "Legally I have to ask if you've slept. Don't answer." },
  { name: "Decaf (Why?)", kind: "coffee", price: 4, speed: 1, jump: 1.15, sec: 60, line: "Bold choice. Wrong, but bold." },
  { name: "Pumpkin Spice Everything", kind: "coffee", price: 6, speed: 1.4, jump: 1.4, sec: 60, line: "It's not October? The pumpkin doesn't care." },
  { name: "Iced Water, But Fancy", kind: "cold", price: 2, speed: 1.05, jump: 1.05, sec: 45, line: "One water. I'll make it look expensive." },
  { name: "Brown Sugar Group Project Boba", kind: "boba", price: 7, speed: 1.1, jump: 1.55, sec: 60, line: "The pearls did all the work. As usual." },
  { name: "Taro Existential Crisis Boba", kind: "boba", price: 7, speed: 1, jump: 1.8, sec: 45, line: "It's purple. That's the whole plan." },
  { name: "Emotional Support Bagel", kind: "food", price: 5, speed: 1.2, jump: 1, sec: 60, line: "Toasted. It believes in you." },
  { name: "Third-Lunch Burrito", kind: "food", price: 9, speed: 1.25, jump: 1.25, sec: 90, line: "I'm not judging. I'm counting." },
  { name: "The Original Cookie", kind: "food", price: 50, speed: 1.7, jump: 1.9, sec: 90, line: "We found one in the back. Don't ask how far back." },
  { name: "Chocolate Shake of Defeat", kind: "shake", price: 4, speed: 1.2, jump: 1, sec: 60, line: "Rough night? The chocolate doesn't judge. I might." },
  { name: "Strawberry Alibi Shake", kind: "shake", price: 4, speed: 1, jump: 1.4, sec: 60, line: "If anyone asks, you were here the whole time." },
  { name: "Cookie Dough Rematch Shake", kind: "shake", price: 5, speed: 1.3, jump: 1.2, sec: 60, line: "Thick enough to stand a paddle in. Please don't try." },
  { name: "Banana Pudding Apology Shake", kind: "shake", price: 5, speed: 1.15, jump: 1.5, sec: 60, line: "Say sorry to your liver. Extra wafer on me." },
];
