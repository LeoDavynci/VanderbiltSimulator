// Quest 1, "Move-In". Everything said here is made up.
import type { Quest } from "./questMath";

const YES = "Bless you. Hank Ingram House, over in the Commons. Lift with your legs. Or with somebody else's legs.";
const AGAIN = "Another one. They came in a twelve pack. Please do not ask me who ordered a twelve pack.";
const NO = "Totally fine. I'll just stand here with it. Forever. We'll be buried together.";

export const MOVE_IN: Quest = {
  id: "move-in",
  title: "Move-In",
  giver: {
    x: 345, z: -520, yaw: -0.9, label: "Move-in volunteer",
    look: { female: true, hair: 6, hairStyle: 5, top: 0, cloth: 6, bottom: 1, bottomColor: 4, bag: 0, hat: 1, hatColor: 2 },
  },
  prop: { x: 346.6, z: -521 },
  steps: [
    { id: "meet", kind: "talk", objective: "Find the flustered move-in volunteer", until: YES },
    {
      id: "haul", kind: "carry", to: { x: 536.6, z: -832.2, yaw: -1.44 }, again: AGAIN, // on the patio, against the wall beside the front door
      objective: "Carry the mini-fridge to the front door of Hank Ingram House", hint: "Take a ride and the fridge stays behind",
      fetch: "Go back for the mini-fridge",
    },
    {
      id: "thief", kind: "chase", objective: "Catch the squirrel. It has your ID card", hint: "On foot. It respects nothing else",
      den: { x: 537.7, z: -825.2 }, // in the bush on the other side of the door
      // Off the open north end of the patio, along the walk and round the lawn, clear of the patio wall, the stairs, the lamps and the chairs.
      stops: [{ x: 536, z: -820.6 }, { x: 519, z: -821 }, { x: 517, z: -836 }, { x: 501, z: -842 }, { x: 489, z: -836 }, { x: 499, z: -830 }],
      alarm: { title: "Stop, thief", body: "You put the fridge down for one second and a squirrel took your ID card." },
    },
  ],
  lines: {
    meet: [
      "Hi! Welcome! Are you strong? You look like you own a back. I have one mini-fridge left and it is not mini.",
      ["Fine. Where does it go?", YES],
      ["How is that a mini-fridge?", [
        "It says MINI right on it. I'm a volunteer, not a scientist. It goes to the front door of Hank Ingram House and I go to lunch. Deal?",
        ["Deal. Hand it over.", YES],
        ["Absolutely not.", NO],
      ]],
    ],
    haul: [
      "You're back! Without a fridge! Those are two different feelings for me.",
      ["I may have misplaced it.", AGAIN],
      ["Just stretching. It's on its way.", "Great. I believe you. I have to. I have no other plan."],
    ],
    holding: [
      "You're doing great! Hank Ingram House is the other way from my face.",
      ["It's getting heavier.", "That's the freezer drawer. I think there's a turkey in it."],
      ["Which way again?", "Follow the line on your map. If you see a river, you went to a different school."],
    ],
    thief: [
      "A squirrel took your ID? Yeah, they do that. We put it on slide nine of orientation.",
      ["Nobody reads slide nine.", "Nobody ever reads slide nine."],
      ["Why would a squirrel need an ID?", "Laundry. Dining. Ambition. Go get it back."],
    ],
    done: [
      "The fridge made it to Hank Ingram! And you got your ID back! Wait. The squirrel was wearing a what?",
      ["A lanyard. Like staff.", "Nope. No. I hand out the lanyards, and I counted them. Give me a few days. Trust no one with a tail."],
      ["Probably nothing.", "Probably nothing. That's what they said about the fridge."],
    ],
  },
  ending: {
    objective: "Got it. Hang on. Is that squirrel wearing a lanyard?", hint: "To be continued in The Lanyard",
    title: "Move-In complete", body: "One fridge at the door of Hank Ingram House, one ID card recovered, one very official squirrel.",
  },
};
