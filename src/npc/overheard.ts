// Pure: what friends say to each other when nobody is talking to them. Each line is who says it (0, 1 or 2 in the group) and the words. Generic voices, never real people.
export type Mood = "any" | "morning" | "night" | "weekend" | "rain" | "snow";
export interface Exchange { mood: Mood; lines: readonly (readonly [number, string])[] }
const on = (mood: Mood, ...lines: (readonly [number, string])[]): Exchange => ({ mood, lines });

export const EXCHANGES: readonly Exchange[] = [
  on("any", [0, "Did you do the reading?"], [1, "There was reading?"]),
  on("any", [0, "I'm basically done with my essay."], [1, "How many words?"], [0, "The title."]),
  on("any", [0, "Is this the way to Stevenson?"], [1, "Nobody knows the way to Stevenson."]),
  on("any", [0, "My professor knows my name."], [1, "Good or bad?"], [0, "Unclear."]),
  on("any", [0, "That squirrel looked at me."], [1, "They all look at you."], [0, "This one took notes."]),
  on("any", [0, "I joined eleven clubs."], [1, "Which ones?"], [0, "I was hoping you knew."]),
  on("any", [0, "The group project is going great."], [1, "Who is in your group?"], [0, "Just me, spiritually."]),
  on("any", [0, "I only came for the free shirt."], [1, "What is it for?"], [0, "I run the event now."]),
  on("any", [0, "We should get lunch sometime."], [1, "We're at lunch."], [0, "Another one."]),
  on("any", [0, "I have a system."], [1, "Does it work?"], [0, "It's more of a feeling."]),
  on("any", [0, "Are you on the meal plan?"], [1, "It's on me, honestly."]),
  on("any", [0, "Did you hear about the wizard?"], [1, "Which wizard?"], [0, "Exactly."]),
  on("any", [0, "I'm switching majors."], [1, "Again?"], [0, "I'm collecting them."]),
  on("any", [0, "He biked down the stairs."], [1, "On purpose?"], [0, "At first."]),
  on("any", [0, "What's your next class?"], [1, "It started in March."]),
  on("any", [0, "I emailed him at 3 a.m."], [1, "What did it say?"], [0, "Hey."], [1, "Bold."]),
  on("any", [0, "I walked nine miles today."], [1, "Exercise?"], [0, "Parking."]),
  on("any", [0, "She waved at me."], [1, "She waved at me."], [2, "She was waving at me."]),
  on("any", [0, "Everyone vote on dinner."], [1, "Tacos."], [2, "Tacos."], [0, "So we're split."]),
  on("any", [0, "Who has the notes?"], [1, "I thought you did."], [2, "I drew a horse."]),
  on("morning", [0, "I'm a morning person now."], [1, "Since when?"], [0, "I never went to bed."]),
  on("morning", [0, "Coffee first."], [1, "Class first."], [0, "Which one is this?"]),
  on("morning", [0, "Why is it so bright?"], [1, "That's the sun."], [0, "Can we email someone?"]),
  on("night", [0, "One more hour, then sleep."], [1, "You said that yesterday."], [0, "Still true."]),
  on("night", [0, "Food?"], [1, "Food."], [0, "This is why we're friends."]),
  on("night", [0, "The library closed on me."], [1, "It's open all night."], [0, "Emotionally."]),
  on("night", [0, "Is that music?"], [1, "That's my roommate."], [0, "From here?"]),
  on("weekend", [0, "Big plans today?"], [1, "Laundry."], [0, "Wild."]),
  on("weekend", [0, "I slept until two."], [1, "p.m.?"], [0, "I hope so."]),
  on("weekend", [0, "Let's be productive."], [1, "Tomorrow."], [0, "Great meeting."]),
  on("rain", [0, "It's barely raining."], [1, "My backpack is a pond."]),
  on("rain", [0, "I left my umbrella."], [1, "Where?"], [0, "In every building."]),
  on("snow", [0, "Is class canceled?"], [1, "It's one snowflake."], [0, "So yes."]),
  on("snow", [0, "Do you know how to drive in this?"], [1, "I'm from Florida."]),
];

export const BROADWAY_EXCHANGES: readonly Exchange[] = [
  on("any", [0, "Which bar was it?"], [1, "The one with live music."], [0, "That narrows it down to Broadway."]),
  on("any", [0, "I lost my hat on the party bus."], [1, "Look up. The drummer's wearing it."]),
  on("any", [0, "I love your boots."], [1, "Wanna buy them? Right now?"]),
  on("any", [0, "Is that our pedal tavern?"], [1, "Ours had a guy with a tambourine."]),
  on("any", [0, "You said one song."], [1, "It's still the fiddle solo."]),
  on("any", [0, "Meet me by the tractor."], [1, "We're downtown."], [0, "Inside Aldean's!"]),
  on("any", [0, "Did you tip the band?"], [1, "Twice. They learned my song."]),
  on("any", [0, "Where's the bride?"], [1, "On the dance floor."], [2, "Which bride?"]),
  on("any", [0, "How hot was the chicken?"], [1, "I can hear colors."]),
  on("morning", [0, "Breakfast on Broadway?"], [1, "Biscuits and a sound check."]),
  on("morning", [0, "Who's playing this early?"], [1, "Same guy from last night."]),
  on("night", [0, "See that rooftop?"], [1, "The one with all the lights?"], [0, "Okay, fair."]),
  on("night", [0, "My ears are ringing."], [1, "What?"], [0, "Exactly."]),
  on("weekend", [0, "How long's the line at Tootsie's?"], [1, "We're in it."]),
  on("weekend", [0, "Another bachelorette party?"], [1, "That's us in the window."]),
  on("rain", [0, "My boots are soaked."], [1, "Indoor line dancing it is."]),
  on("snow", [0, "Snow on Broadway!"], [1, "How's the traction on those boots?"]),
];

/** The exchanges a group of n could have now. */
export const fitting = (n: number, moods: readonly Mood[], exchanges = EXCHANGES): readonly Exchange[] =>
  exchanges.filter((e) => (e.mood === "any" || moods.includes(e.mood)) && e.lines.every(([who]) => who < n));

/** The next exchange: one that suits the moment half the time when there is one, never a recent one again while another is left. */
export function pickExchange(n: number, moods: readonly Mood[], rnd: () => number, recent: readonly Exchange[] = [], exchanges = EXCHANGES): Exchange | null {
  const all = fitting(n, moods, exchanges), fresh = all.filter((e) => !recent.includes(e)), pool = fresh.length ? fresh : all;
  const special = pool.filter((e) => e.mood !== "any"), from = special.length && rnd() < 0.5 ? special : pool;
  return from[Math.floor(rnd() * from.length)] ?? null;
}
