// "Your first week", for incoming students: where things are and what nobody tells you. The guide only jokes; facts come from signed tips.
import { INSIDE, PLACES } from "../places";
import type { Tour } from "../tourMath";

export const WEEK: Tour = {
  id: "week",
  title: "Your first week",
  guide: "Tour guide (made up)",
  intro: [
    "The guide is a joke machine. The cards signed by students are the real part.",
    "Wander off whenever you like. The guide waits. Skip anything.",
  ],
  stops: [
    { id: "house", place: "Your house on the Commons", at: PLACES.ingram, hour: 9, walk: [],
      say: ["Welcome! This is where you will lose your keys. Everyone picks a different spot for it."], tips: ["commons"], moment: { kind: "look", prompt: "Look around. This is the view from the front door." } },
    { id: "center", place: "Commons Center", at: PLACES.commons, walk: ["Follow me. I would walk backwards, but there was an incident."],
      say: ["The Commons Center. You will say 'meet me at the Commons Center' to eleven people and all of them will be somewhere else in it."], tips: ["people"] },
    { id: "walk", place: "Stevenson Center", at: PLACES.stevenson, hour: 9.6,
      walk: ["This is the walk. The real one. No skipping it in October.", "Bring a jacket. Then carry the jacket.", "If you can still talk, we are going too slowly.", "Nearly there. Look like you meant to be early."],
      say: ["That was the whole walk, at walking speed. Now you know what 'five minutes away' means here."], tips: ["walk", "class"],
      moment: { kind: "enter", building: INSIDE.stevenson, prompt: "Go in and find a seat.", sit: "Sit anywhere. Nobody owns a chair until week three." } },
    { id: "engineering", place: "Featheringill Hall", at: PLACES.featheringill, walk: ["Short one. Try not to look at your phone. I dare you."],
      say: ["Practice finding a room now, while nobody is watching."], tips: ["lab"],
      moment: { kind: "enter", building: INSIDE.featheringill, prompt: "Go in and find a classroom." } },
    { id: "rand", place: "Rand Hall", at: PLACES.rand, hour: 12, walk: ["You smell that? That is ambition. And fries."],
      say: ["Lunch. The line has its own weather."], tips: ["rand"] },
    { id: "library", place: "The library", at: PLACES.library, hour: 15, walk: ["Whisper from here on. I will not be able to."],
      say: ["I have been asked to stop giving this part of the tour out loud."], tips: ["library"] },
    { id: "rec", place: "The Rec", at: PLACES.rec, hour: 17, walk: ["It is far. Going there counts as going there.", "Skipping is allowed. I will not tell the treadmill."],
      say: ["You made it. That was the workout."], tips: ["rec"] },
    { id: "bookstore", place: "The bookstore", at: PLACES.bookstore, hour: 18, walk: ["Last stop. Hold on to your wallet."],
      say: ["The end of the tour, and the start of owning nine sweatshirts."], tips: ["bookstore"] },
  ],
  ending: { ask: "Which student sounded most like you?", body: "That is the whole first week, minus the laundry. The rest of campus is open." },
};
