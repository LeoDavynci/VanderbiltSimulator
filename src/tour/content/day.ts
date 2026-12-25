// "Shadow a student", for prospective students: one invented day with a made up host, a first-year in October. The host's own lines come from
// the interview (myDay.ts). The jokes here are scenery. Facts come only from signed tips.
import { INSIDE, PLACES } from "../places";
import type { Tour } from "../tourMath";
import { fromMyDay as my } from "./myDay";

export const DAY: Tour = {
  id: "day",
  title: "Shadow a student",
  guide: "Your host (made up)",
  intro: [
    "This day is made up. The tips are real: every signed card is from a student.",
    "Wander off whenever you like. Your host waits. Skip anything.",
  ],
  stops: [
    { id: "morning", place: "The Commons, 9 in the morning", at: PLACES.commons, hour: 9, walk: [],
      say: ["Hi! You are my shadow today. Stay close, or do not. I am not your mom.", my("morning"), my("want")], tips: ["commons"] },
    { id: "class", place: "Class in Stevenson", at: PLACES.stevenson, hour: 10,
      walk: ["This is the real walk, at real speed. Sorry in advance.", my("walk"), my("wrong"), "Okay. Act natural."],
      say: ["We go in, we sit down, we look like we did the reading.", my("class")], tips: ["class"],
      moment: { kind: "enter", building: INSIDE.stevenson, prompt: "Go in with your host.", sit: "Take a seat. Any seat." } },
    { id: "lunch", place: "Lunch at Rand", at: PLACES.rand, hour: 12, walk: ["Food. Then feelings. In that order."],
      say: [my("lunch"), my("worry")], tips: ["rand"], moment: { kind: "sit", prompt: "Sit down outside for a minute. Benches and patio chairs both count." } },
    { id: "free", place: "Two free hours", at: PLACES.alumniLawn, hour: 14, walk: [my("boring")],
      say: ["Nothing until four. This is the part nobody puts on a tour."], tips: [],
      ask: { prompt: "What do you want to do with two free hours?", choices: [
        { id: "alone", label: "Be on my own for a bit" }, { id: "people", label: "Find some people" }, { id: "new", label: "Try something I have never done" }] } },
    { id: "alone", place: "On your own, by the library", only: "alone", at: PLACES.library, hour: 15, walk: ["Good choice. I will be quiet. I will try."], say: [my("alone")], tips: ["alone", "library"] },
    { id: "people", place: "With people, on the lawn by Kirkland", only: "people", at: PLACES.kirkland, hour: 15, walk: ["Good choice. I know some people. I know of some people."], say: [my("people")], tips: ["people"] },
    { id: "new", place: "Something new, at the Rec", only: "new", at: PLACES.rec, hour: 15, walk: ["Good choice. I have no idea what we are doing either.", "It is a long way. Skip it if you like."], say: [my("new")], tips: ["new", "rec"] },
    { id: "night", place: "10 at night, Featheringill", at: PLACES.featheringill, hour: 22, walk: ["Real tours end at four. This is where it gets interesting."],
      say: [my("night")], tips: ["night"], moment: { kind: "enter", building: INSIDE.featheringill, prompt: "Go in. The lights are still on." } },
    { id: "home", place: "The walk home", at: PLACES.commons, hour: 23, walk: ["Walk back with me? You can skip it. But this is when people talk.", "It is quieter at night. I like it."],
      say: [my("belong")], tips: ["belong"] },
  ],
  ending: { ask: "Which student sounded most like you?", body: "It is fine if the answer is nobody. That is worth knowing too." },
};
