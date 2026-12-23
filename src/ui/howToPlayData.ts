import { SLOTS, slotNumber, type ModeId } from "./hotbarMath";

// Pure data for the HOW TO PLAY guide on the title screen: what each step says and which pictures it shows.
// howToPlay.ts draws it. Key names arrive as labels so a rebound swing, glider or dive key is shown as the player set it.

/** One picture on a step's illustration panel. */
export type GuideFigure =
  | { kind: "keys"; keys: readonly string[]; caption: string; layout?: "wasd" } // keycaps, WASD laid out as a cross
  | { kind: "mouse"; caption: string; button?: "left" } // button: which mouse button to light up
  | { kind: "slot"; mode: ModeId; number: string; caption: string } // a hotbar slot
  | { kind: "marker"; shape: "swing" | "zip"; caption: string } // what the web crosshair draws in the world
  | { kind: "map"; caption: string }
  | { kind: "photo"; src: string; caption: string }; // a screenshot from the game, in public/news

export interface GuideStep { id: string; title: string; body: readonly string[]; figures: readonly GuideFigure[] }

/** Labels for the keys the player can rebind. */
export interface GuideKeys { swing: string; glider: string; dive: string; map: string }

// [K] in a line of text becomes a keycap, so the copy and the key stay in one place.
export type GuidePart = { text: string } | { key: string };

/** Splits copy like "Press [M] to open it" into text and keycap parts. An unclosed bracket stays text. */
export function splitKeys(line: string): GuidePart[] {
  const parts: GuidePart[] = [];
  const re = /\[([^\[\]]+)\]/g;
  let last = 0;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m.index > last) parts.push({ text: line.slice(last, m.index) });
    parts.push({ key: m[1]! });
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

export function guideSteps(k: GuideKeys): readonly GuideStep[] {
  return [
    {
      id: "walk", title: "Walk and look around",
      body: ["Move the mouse to look around and use [W] [A] [S] [D] to walk.", "Hold [Shift] to run and tap [Space] to jump."],
      figures: [
        { kind: "keys", keys: ["W", "A", "S", "D"], caption: "Walk", layout: "wasd" },
        { kind: "keys", keys: ["Shift"], caption: "Hold to run" },
        { kind: "keys", keys: ["Space"], caption: "Jump" },
        { kind: "mouse", caption: "Look" },
      ],
    },
    {
      id: "modes", title: "Pick how you get around",
      body: ["Press [1] to [7] to switch: on foot, bike, squirrel, car, scooter, drone or web swing.", "The car needs a road beside you. Press the same number again to go back on foot."],
      figures: SLOTS.map((s) => ({ kind: "slot" as const, mode: s.id, number: slotNumber(s), caption: s.name })),
    },
    {
      id: "swing", title: "Swing through campus",
      body: [
        `Press [7] for web swing. A diamond marker means swing: hold [Click] to attach, release to coast, and tap [Space] to hop off.`,
        `No mouse? Hold [${k.swing}] instead.`,
        "A circle marker means zip: you shoot toward that point.",
        `In the air, jump again for a double jump, press [${k.glider}] to open the glider and hold [${k.dive}] to dive.`,
      ],
      figures: [
        { kind: "marker", shape: "swing", caption: "Swing" },
        { kind: "marker", shape: "zip", caption: "Zip" },
        { kind: "mouse", button: "left", caption: "Hold to swing" },
        { kind: "keys", keys: [k.glider], caption: "Glider" },
        { kind: "keys", keys: [k.dive], caption: "Dive" },
      ],
    },
    {
      id: "map", title: "Find your way",
      body: [`Press [${k.map}] to open the map and see where you are on campus.`, "For today's speed runs, walk into a green ring marked on the map and press [E].", "Online, walk up to a player and press [O] to play tag."],
      figures: [{ kind: "keys", keys: [k.map], caption: "Open map" }, { kind: "map", caption: "Map" }],
    },
    {
      id: "talk", title: "Talk to people",
      body: ["Walk up to a student or professor and press [E] to talk.", "Press [1] or [2] to choose a reply. Walk away to end the conversation.", "Near a wild squirrel, but not too near, press [E] to feed it.", "In good weather press [J] to start volleyball on the closest lawn, then [E] on the court to play. [J] again clears it."],
      figures: [{ kind: "keys", keys: ["E"], caption: "Talk" }, { kind: "keys", keys: ["1", "2"], caption: "Choose a reply" }],
    },
    {
      id: "pause", title: "Take a break",
      body: ["Press [Esc] to pause and get the mouse back.", "Settings, your key bindings and the character screen are there."],
      figures: [{ kind: "keys", keys: ["Esc"], caption: "Pause" }],
    },
  ];
}

/** Bump this each week; the popup shows once per player per id. */
export const NEWS_ID = "2026-12-w3";

/** The NEW THIS WEEK pages shown when a player joins. */
export function newsSteps(k: GuideKeys): readonly GuideStep[] {
  return [
    {
      id: "meteor", title: "Meteors",
      body: ["Press [8] for meteor mode, aim at the ground or a building and [Click] to call one down. It has a 10 second cooldown.", "Press [N] to rebuild everything you flattened."],
      figures: [{ kind: "photo", src: "/news/meteor.jpg", caption: "A meteor hits campus" }],
    },
    {
      id: "roth", title: "Inside Roth dining hall",
      body: ["Rothschild College is open inside now: the dining hall and the Great Room.", "Walk up to a door and press [E] to go in. Press [E] at the door again to leave."],
      figures: [{ kind: "photo", src: "/news/roth.jpg", caption: "The Roth dining hall" }],
    },
    {
      id: "alumni", title: "Alumni Cafe",
      body: ["Alumni Hall has its cafe, west hall, stairs and rooms to explore.", "Press [E] at the front door to go in, and grab a seat in the cafe."],
      figures: [{ kind: "photo", src: "/news/alumni.jpg", caption: "The Alumni Cafe counter" }],
    },
    {
      id: "swing", title: "Web swinging",
      body: [
        "Press [7] for web swing. A diamond marker means swing: hold [Click] to attach, release to coast, and tap [Space] to hop off.",
        `No mouse? Hold [${k.swing}] instead. A circle marker means zip: you shoot toward that point.`,
      ],
      figures: [{ kind: "photo", src: "/news/swing.jpg", caption: "Swinging past Alumni Hall" }],
    },
  ];
}

/** Next step index when the player presses BACK (-1) or NEXT (+1), kept inside the guide. */
export const stepAfter = (index: number, delta: -1 | 1, count: number): number => Math.min(count - 1, Math.max(0, index + delta));
