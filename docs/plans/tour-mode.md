# Tour mode

A calm version of the campus for prospective and incoming students. A guide leads, the player can wander off, and what students really say
appears on signed cards. Unofficial, and not admissions advice.

- `/tour/` has the two links. `/?tour=day` is "Shadow a student" (prospective), `/?tour=week` is "Your first week" (incoming).
- Status: a working skeleton. Both tours play from start to finish, but every student tip and every personal line of the day is a
  marked placeholder, and the card says "Draft" until they are filled in. Do not share the links before that.

## To finish it

**1. The interview (about 20 minutes).** Fill in `src/tour/content/myDay.ts`. It has 13 questions, one per line of the invented day. Nothing
else needs editing: the day is built from the answers. Ask them in this order, one at a time, and write the answer the way it was said:

| Part of the day | Keys |
|---|---|
| Who the host is | `want`, `worry` |
| Morning and the walk | `morning`, `walk`, `wrong` |
| Class and lunch | `class`, `lunch` |
| Two free hours | `boring`, `alone`, `people`, `new` |
| Night and the walk home | `night`, `belong` |

For each one, ask "what did you see or do right then?" until there is something small and specific. "I liked the library" is not a line yet.
Keep it to one to three short sentences. The host is made up, so change any detail. No names, nothing private.

**2. Student tips.** Fill in `src/tour/content/tips.ts`. These cannot be written by us. A tip ships when it is specific, belongs to that spot,
is something an official tour would not say, and a second student agrees. The student approves the exact words and how they are signed, and
can have it taken out later. Nothing about named people, rumors, drinking, health or admissions. A test refuses a signature without a second
student, and unsigned tips always show as placeholders.

When the last one is in, take the draft notice off `tour/index.html` (a test asks for it).

**3. Two students play it** and answer "would this actually happen?".

## How it is built

| File | What |
|---|---|
| `src/tour/tourMath.ts` | The rules: stops, beats, choices, saving, how the guide leads and waits. Pure |
| `src/tour/content/` | The two tours, the interview and the tips |
| `src/tour/places.ts` | Where each stop is |
| `src/systems/tour.ts` | The guide in the world and what is on the card |
| `src/ui/tourHud.ts` | The card. A signed tip looks like nothing else in the game |
| `tests/e2e/tourRun.ts` | Takes a whole tour in the real game: `npx tsx tests/e2e/tourRun.ts day` |

A stop is: lines on the walk, lines on arrival, a thing to do (look, sit, go in), tips, and maybe a choice. A choice opens the stops marked
`only`. Keys are Enter, 1 to 4 and Z, and every button can be tapped.

## What a tour turns off

Many visitors are under 18. One constant, `tour` in `src/main.ts`, turns off other players and chat, talking to students and professors,
professors themselves (they carry real names), chatter over heads, the Chancellor and Mr. C, races, quests, sport rings and game pop-ups. The player stays
on foot: no rides, powers, punches or games. The weather is clear and the clock follows the story. A tour does not move the spot where the
ordinary game starts again.

## Assumed, change if wrong

- The tour has its own link, and is not in the title menu.
- It is for one player. Going with a friend comes later, by invitation only.
- The host is a first-year in October.
- Lunch is outside Rand and the evening is in Featheringill, because no dining hall or first-year room has an inside yet.

## Not done

- Tried on a real laptop or phone, including how fast it runs. Only headless so far.
- Counting how many people finish. That needs a decision about tracking visitors under 18.
- A first-year room and a dining hall. Rehearsing your own class schedule. More hosts.
