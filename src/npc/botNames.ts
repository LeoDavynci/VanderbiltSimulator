// Pure: who a fake player is this time, a name and a map color. No engine imports.
import { CONFIG } from "../core/config";
import { randomGuestName } from "../net/protocol";
import { playerHue } from "../ui/mapMath";

// The hundred most common first names given to girls and to boys in the US from 2000 to 2008, about the age of a student now (see CREDITS.md).
const NAMES = [
  "Emily", "Madison", "Emma", "Hannah", "Olivia", "Abigail", "Isabella", "Ashley", "Samantha", "Elizabeth", "Alexis", "Sarah", "Alyssa", "Grace",
  "Sophia", "Taylor", "Brianna", "Lauren", "Kayla", "Ava", "Jessica", "Natalie", "Chloe", "Anna", "Victoria", "Hailey", "Sydney", "Mia", "Jasmine",
  "Morgan", "Julia", "Destiny", "Rachel", "Megan", "Kaitlyn", "Katherine", "Jennifer", "Savannah", "Ella", "Alexandra", "Haley", "Allison", "Maria",
  "Nicole", "Mackenzie", "Brooke", "Makayla", "Kaylee", "Lily", "Stephanie", "Andrea", "Faith", "Amanda", "Katelyn", "Kimberly", "Madeline",
  "Gabrielle", "Zoe", "Mary", "Jenna", "Trinity", "Alexa", "Paige", "Lillian", "Kylie", "Jordan", "Rebecca", "Sara", "Gabriella", "Michelle", "Addison",
  "Riley", "Vanessa", "Angelina", "Leah", "Caroline", "Sofia", "Audrey", "Maya", "Avery", "Evelyn", "Autumn", "Amber", "Ariana", "Jada", "Jocelyn",
  "Claire", "Danielle", "Bailey", "Sierra", "Isabel", "Arianna", "Mariah", "Aaliyah", "Erin", "Melanie", "Nevaeh", "Brooklyn", "Jacqueline", "Melissa",
  "Jacob", "Michael", "Joshua", "Matthew", "Christopher", "Andrew", "Daniel", "Ethan", "Joseph", "William", "Anthony", "Nicholas", "David", "Ryan",
  "Alexander", "Tyler", "John", "James", "Brandon", "Jonathan", "Christian", "Dylan", "Zachary", "Samuel", "Noah", "Benjamin", "Nathan", "Logan",
  "Justin", "Jose", "Gabriel", "Austin", "Kevin", "Caleb", "Robert", "Elijah", "Thomas", "Cameron", "Hunter", "Jack", "Angel", "Isaiah", "Jackson",
  "Jason", "Luke", "Evan", "Isaac", "Mason", "Aaron", "Connor", "Gavin", "Kyle", "Aidan", "Jayden", "Juan", "Luis", "Charles", "Aiden", "Adam", "Brian",
  "Eric", "Lucas", "Sean", "Nathaniel", "Alex", "Adrian", "Carlos", "Bryan", "Ian", "Jesus", "Owen", "Julian", "Cole", "Landon", "Diego", "Steven",
  "Chase", "Timothy", "Jeremiah", "Sebastian", "Devin", "Cody", "Xavier", "Seth", "Blake", "Richard", "Hayden", "Carter", "Wyatt", "Dominic", "Antonio",
  "Jaden", "Miguel", "Patrick", "Brayden", "Alejandro", "Jesse", "Carson", "Tristan",
];

/** A name nobody in `taken` has: a first name, or for a guest the one the game gives people who never picked any. */
export function botName(rnd: () => number, taken: ReadonlySet<string>, guest: boolean): string {
  if (guest) for (;;) { const name = randomGuestName(rnd); if (!taken.has(name)) return name; }
  const free = NAMES.filter((n) => !taken.has(n));
  return free[Math.floor(rnd() * free.length)]!;
}

/** A room id not in `taken`. Its map color is nothing like that of `was`, the one it replaces (0: nobody), and stands out most from `others`. */
export function botId(taken: ReadonlySet<number>, others: readonly number[], was: number): number {
  const gap = (a: number, b: number): number => Math.abs(((playerHue(a) - playerHue(b)) % 360 + 540) % 360 - 180);
  const apart = (id: number): number => Math.min(360, ...others.map((o) => gap(id, o)));
  const [lo, hi] = CONFIG.bot.ids, ids: number[] = [];
  for (let id = lo; id <= hi; id++) if (!taken.has(id) && id !== was && (!was || gap(id, was) >= CONFIG.bot.hueChange)) ids.push(id);
  return ids.reduce((a, b) => (apart(b) > apart(a) ? b : a));
}
