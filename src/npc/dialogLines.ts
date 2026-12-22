// The lines NPCs have on their own. Generic and comedic: no real people, nobody gets hurt.
import type { WeatherKind } from "../world/weatherKinds";

export type Activity = "dancing" | "riding" | "flying" | "swimming" | "disguised" | "squirrel";

export const ACTIVITY_LINES: Record<Activity, readonly string[]> = {
  dancing: ["Okay, I see you. Do not stop on my account.", "Is there music, or is this a you thing?", "I'd join, but I have a reputation."],
  riding: ["You're going to park that here? Bold.", "Can I get a lift? No? Cool. Cool cool.", "That thing goes faster than my GPA goes up."],
  flying: ["Some of us walk to class, you know.", "Show off.", "Is that how you get a parking spot around here?"],
  swimming: ["That water has seen things.", "Is this a dare? It looks like a dare.", "You know there's a pool for that."],
  disguised: ["You look familiar. Suspiciously familiar.", "Great outfit. Very official.", "I'm not saying anything. I'm just looking."],
  squirrel: ["That squirrel just looked me in the eye.", "I am not sharing my granola bar.", "Since when do you talk back?"],
};

export const WEATHER_LINES: Record<WeatherKind, readonly string[]> = {
  clear: ["It's so nice out that I almost feel bad skipping it for the library.", "Everyone on this lawn is pretending to study."],
  cloudy: ["The sky can't commit. Relatable.", "Gray day. Perfect for a second coffee."],
  rain: ["My umbrella and I are no longer on speaking terms.", "I didn't shower this morning. The sky handled it."],
  fog: ["I can't find Kirkland. Then again, I never can.", "Very spooky. Very midterm season."],
  snow: ["It's snowing! Classes are probably still on. Sadly.", "Nashville has one snow plow and it's scared."],
};

/** Hours are [from, to) on the game's 24 hour clock. */
export const HOUR_LINES: readonly { from: number; to: number; lines: readonly string[] }[] = [
  { from: 5, to: 11, lines: ["Who schedules a class at 8 AM? Name them.", "I'm awake. That's the whole update."] },
  { from: 11, to: 14, lines: ["The Rand line is a lifestyle.", "Lunch? I've been in line since Tuesday."] },
  { from: 14, to: 18, lines: ["I have one more class and zero more thoughts.", "Is it too late for coffee? Don't answer."] },
  { from: 18, to: 23, lines: ["Dinner, then homework. Or dinner, then a second dinner.", "The squirrels own the lawn after dark."] },
  { from: 23, to: 24, lines: ["Why are we out here? Go to bed. You first."] },
  { from: 0, to: 5, lines: ["If you're awake too, it's not a problem. It's a club.", "I came out for one snack. That was two hours ago."] },
];
