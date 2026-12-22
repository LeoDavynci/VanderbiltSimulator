// The short lines around a conversation: answers to news, changing the subject and saying goodbye.
import type { Reply } from "./types";

export const HEADLINE_REPLIES: readonly Reply[] = [
  ["Wait, really? What do you think?", "I only read the headline. Like a scholar."],
  ["How did I miss that?", "You have a life. Couldn't be me."],
  ["Send it to me.", "I will. I won't. You know how it is."],
  ["Big if true.", "It's printed. That's at least medium true."],
  ["You read the news?", "I read it in line at Rand. So, for about an hour a day."],
  ["Give me the short version.", "That was the short version. It's a headline."],
];
export const EVENT_REPLIES: readonly Reply[] = [
  ["Maybe. Are you?", "If there's free food. So, probably."],
  ["I can't, I have homework.", "Homework will still be there. Sadly."],
  ["Save me a seat.", "Bet. Don't make me fight someone for it."],
  ["What even is that?", "No clue. That's half the reason to go."],
  ["Is there a free t-shirt?", "There's always a free t-shirt. I own nothing else."],
];

/** Once a topic has run out: 1 changes the subject, 2 ends the talk and they answer with a farewell. */
export const STUDENT_SMALL = {
  moveOn: ["Anyway, what else is new?", "So what else is going on?", "Okay, tell me something else.", "And how's the rest of your day?", "New topic. Go.", "Got any gossip?"],
  bye: ["I gotta run. See you!", "Okay, I have class. Later!", "Alright, I'm heading out.", "Good talk. Bye!"],
  farewell: ["Later!", "Okay bye, text me!", "See you at Rand, probably.", "Good luck with everything. Everything.", "Bye! Drink some water.", "Let's get lunch sometime! We never will!", "Alright. Cool cool cool. Bye.", "Anchor Down, or whatever."],
} as const;
export const PROFESSOR_SMALL = {
  moveOn: ["What else should I know?", "Tell me something else, Professor.", "Okay, one more fact.", "What else are you working on?", "Can we go on a tangent?"],
  bye: ["Thanks, Professor. I should go.", "I have to get to class.", "I'll let you get back to it.", "See you at office hours!"],
  farewell: ["Goodbye. Do the reading.", "My door is always open. Except when it's closed.", "Class dismissed.", "Take care. It's on the syllabus.", "Go well. And cite your sources.", "Until next time. There may be a quiz."],
} as const;
