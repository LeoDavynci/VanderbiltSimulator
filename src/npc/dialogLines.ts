// The conversations students have on their own. Generic and comedic: no real people, nobody gets hurt.
// An exchange alternates: what they say, what you say back, what they say to that. It always ends on them.
import type { WeatherKind } from "../world/weatherKinds";

export type Activity = "dancing" | "riding" | "flying" | "swimming" | "disguised" | "squirrel";
export type Exchange = readonly string[];

export const ACTIVITY_LINES: Record<Activity, readonly Exchange[]> = {
  dancing: [
    ["Okay, I see you. Do not stop on my account.", "You should join me.", "Absolutely not. I'll hype you from here."],
    ["Is there music, or is this a you thing?", "It's in my head. It's great.", "Honestly? Jealous. Mine is just due dates."],
    ["I'd join, but I have a reputation.", "What reputation?", "Fair. Still not doing it."],
    ["Is this for a class or for fun?", "Both. Don't ask.", "I respect a double dip."],
    ["You've been practicing that, haven't you?", "Three hours a night.", "And your grades? Actually, don't answer."],
  ],
  riding: [
    ["You're going to park that here? Bold.", "I'll be quick.", "That's what everyone says before the ticket."],
    ["Can I get a lift? No? Cool. Cool cool.", "Where are you headed?", "Across the lawn. It's like four minutes. I'm so tired."],
    ["That thing goes faster than my GPA goes up.", "That's not a high bar.", "Wow. Okay. I started this, I guess."],
    ["You almost clipped a squirrel back there.", "He started it.", "He always does. Still."],
    ["How late are you right now?", "Super late.", "Then why are you talking to me? Go!"],
  ],
  flying: [
    ["Some of us walk to class, you know.", "Walking is so last year.", "My legs are so last year. I still need them."],
    ["Show off.", "You could do it too.", "I can barely do stairs."],
    ["Is that how you get a parking spot around here?", "Only way that works.", "Honestly I'd consider it."],
    ["Did you just come out of the sky?", "Shortcut.", "I have got to start taking your shortcuts."],
  ],
  swimming: [
    ["That water has seen things.", "It's refreshing.", "That's the fever talking."],
    ["Is this a dare? It looks like a dare.", "Twenty bucks.", "Worth it. No notes."],
    ["You know there's a pool for that.", "This is closer.", "Lazy and wet. A rare combo."],
    ["You're dripping on the path.", "I'll air dry.", "In this economy? Sure."],
  ],
  disguised: [
    ["You look familiar. Suspiciously familiar.", "Never seen me before.", "That's exactly what you'd say."],
    ["Great outfit. Very official.", "Thank you. It's laundry day.", "Your laundry is way fancier than mine."],
    ["I'm not saying anything. I'm just looking.", "Act natural.", "I don't know how. I never have."],
    ["Should I be standing up straighter right now?", "At ease.", "Oh good, because that was my max."],
  ],
  squirrel: [
    ["That squirrel just looked me in the eye.", "Got any snacks?", "It talks. I need to sleep more."],
    ["I am not sharing my granola bar.", "Half. Final offer.", "You negotiate better than my group partner."],
    ["Since when do you talk back?", "Since midterms.", "Yeah, midterms changed all of us."],
    ["You're bigger up close.", "That's rude.", "Sorry. You carry it well."],
  ],
};

export const WEATHER_LINES: Record<WeatherKind, readonly Exchange[]> = {
  clear: [
    ["It's so nice out that I almost feel bad skipping it for the library.", "So skip the library.", "Don't tempt me. I'm very temptable."],
    ["Everyone on this lawn is pretending to study.", "Are you?", "My book is open. To the wrong class."],
    ["This is brochure weather. Someone's definitely touring today.", "Smile and wave.", "I've been smiling for an hour. My face hurts."],
    ["I said I'd study outside. I have been napping outside.", "That counts.", "Thank you. Put that in writing."],
    ["You could not pay me to go indoors right now.", "I have class in ten.", "Then I'll enjoy it for both of us."],
    ["Sunglasses on. Problems off.", "Do they work?", "For about four minutes."],
  ],
  cloudy: [
    ["The sky can't commit. Relatable.", "What can't you commit to?", "My major. Lunch. This sentence, kind of."],
    ["Gray day. Perfect for a second coffee.", "You've had two already.", "Then perfect for a third. Keep up."],
    ["It's sweater weather or it's nothing weather. I can't tell.", "Bring both.", "Layers. You're a genius."],
    ["Today feels like a Tuesday no matter what day it is.", "It does.", "Right? I'm so glad it's not just me."],
    ["Good napping sky.", "Don't you have class?", "I have a suggestion of a class."],
  ],
  rain: [
    ["My umbrella and I are no longer on speaking terms.", "What happened?", "It turned inside out in front of a tour group."],
    ["I didn't shower this morning. The sky handled it.", "Efficient.", "I'm optimizing."],
    ["These shoes were not built for this.", "Take the long way, under cover.", "There is no long way. There's only wet."],
    ["Who just leaves a puddle that deep on a path?", "That's a lake.", "It should have its own zip code."],
    ["My notes are soup now.", "You can borrow mine.", "You're a real one. I mean it."],
    ["I love the rain. From inside. With a blanket.", "Same.", "So why are we out here? Terrible planning."],
  ],
  fog: [
    ["I can't find Kirkland. Then again, I never can.", "It's the tall one.", "They're all the tall one right now."],
    ["Very spooky. Very midterm season.", "You scared?", "Of the fog, no. Of organic chemistry, yes."],
    ["I waved at a friend. It was a trash can.", "Did it wave back?", "No. Cold. Very cold."],
    ["If I'm late, the fog did it.", "That excuse won't work.", "It worked on me and I'm the one saying it."],
  ],
  snow: [
    ["It's snowing! Classes are probably still on. Sadly.", "Check your email.", "I've refreshed it nine times."],
    ["Nashville has one snow plow and it's scared.", "Poor plow.", "It's doing its best. Like me."],
    ["I've never been this excited about frozen water.", "Snowball fight?", "Say less. Give me a head start."],
    ["People here see one flake and buy all the bread.", "Did you get some?", "Two loaves. I'm part of the problem."],
    ["My hands stopped working about a building ago.", "Get inside.", "Legs are next. Good idea."],
  ],
};

/** Hours are [from, to) on the game's 24 hour clock. */
export const HOUR_LINES: readonly { from: number; to: number; lines: readonly Exchange[] }[] = [
  { from: 5, to: 11, lines: [
    ["Who schedules a class at 8 AM? Name them.", "You did. You picked it.", "Past me is not my friend."],
    ["I'm awake. That's the whole update.", "Proud of you.", "Thank you. It was not easy."],
    ["I put my shirt on backwards and I'm committing.", "No one will notice.", "You noticed. I saw you notice."],
    ["Breakfast was a granola bar and hope.", "Get real food.", "After class. I say every day."],
    ["I slept through three alarms. A personal best.", "How are you here?", "Alarm four. Alarm four is a hero."],
    ["Why is everyone on a morning run? Who hurt them?", "You could join.", "I could also not."],
    ["Is it too early to already need a nap?", "Yes.", "Wrong answer, but okay."],
  ] },
  { from: 11, to: 14, lines: [
    ["The Rand line is a lifestyle.", "Is it worth it?", "Ask me when I'm holding a cookie."],
    ["Lunch? I've been in line since Tuesday.", "What's for lunch?", "At this point, whatever's left."],
    ["I have twelve minutes to eat between classes.", "Go to a Munchie Mart.", "Sushi on the run. Living dangerously."],
    ["I said I'd meal prep this week.", "How's that going?", "I prepped the intention."],
    ["If I eat one more chicken tender I'll become one.", "Try a salad.", "Let's not say things we can't take back."],
    ["I swiped for someone behind me and now we're best friends.", "What's their name?", "I didn't ask. It's that kind of friendship."],
    ["Every table is full. I'm eating on the grass like a deer.", "Sit with me.", "You're my favorite person today. Low bar. Still."],
  ] },
  { from: 14, to: 18, lines: [
    ["I have one more class and zero more thoughts.", "What's the class?", "Something with a syllabus. That's all I've got."],
    ["Is it too late for coffee? Don't answer.", "It's definitely too late.", "I said don't. I'm getting it anyway."],
    ["The afternoon slump is winning.", "Take a walk.", "This is the walk. It's not working."],
    ["My lab ran two hours over. I live there now.", "Did it work?", "It did something. We're calling it data."],
    ["Office hours had a line out the door.", "Did you get in?", "I got a nod from the hallway. I'll take it."],
    ["I'm going to the Rec. Probably. Maybe. No.", "Come on, go.", "Fine. I'll go and look at a treadmill."],
    ["My group project has four people and one of me doing it.", "Say something.", "I sent a very polite message with a period."],
  ] },
  { from: 18, to: 23, lines: [
    ["Dinner, then homework. Or dinner, then a second dinner.", "Second dinner.", "I knew I liked you."],
    ["The squirrels own the lawn after dark.", "Should we be worried?", "Stay calm and don't show them food."],
    ["I have a paper due at midnight. It's going great.", "How much is done?", "The title. It's a really good title."],
    ["Club meeting ran long. There was pizza, so no complaints.", "What's the club?", "I honestly followed the pizza."],
    ["The library is full. People brought pillows.", "Try another one.", "And lose my outlet? Never."],
    ["I'm doing laundry. Both machines on my floor are haunted.", "Haunted how?", "They say two minutes left for an hour."],
    ["Tonight is a study night. I said so out loud.", "I'll hold you to it.", "Please don't. That was for morale."],
    ["The lights on this path make me feel like I'm in a movie.", "What kind?", "One where the lead has a lot of reading."],
  ] },
  { from: 23, to: 24, lines: [
    ["Why are we out here? Go to bed. You first.", "I'm not tired.", "Liar. Your eyes are doing the thing."],
    ["Midnight snack run. Don't judge me.", "Bring me something.", "That's a big ask from someone I just met."],
    ["I told myself one episode.", "How many was it?", "The season is over. So are we all."],
  ] },
  { from: 0, to: 5, lines: [
    ["If you're awake too, it's not a problem. It's a club.", "Do we have dues?", "One yawn a week. Easy."],
    ["I came out for one snack. That was two hours ago.", "Get any?", "No. I got lost in my own thoughts."],
    ["It's so quiet I can hear my deadlines.", "Go sleep.", "If I sleep, they get closer."],
    ["The vending machine ate my money and my will.", "Shake it.", "I did. We're both shaken."],
    ["I'm not pulling an all nighter. I'm pulling a long evening.", "It's morning.", "Not until I've slept. That's the rule."],
  ] },
];

/** Any hour, any weather. */
export const TOPIC_LINES: readonly Exchange[] = [
  // Classes and exams
  ["I'm so cooked for this midterm.", "When is it?", "Soon enough that the answer hurts."],
  ["Did you do the reading?", "What reading?", "Perfect. We can be lost together."],
  ["The curve better be generous or I'm moving to the woods.", "How bad was it?", "I wrote my name really nicely.", "That's something.", "It's about all of it."],
  ["I studied the wrong chapter. Very thoroughly.", "Oh no.", "I know so much about something nobody asked."],
  ["My professor said the exam is very fair.", "Run.", "That's what I said. Quietly. To myself."],
  ["I'm dropping this class. I say, every week.", "You won't.", "I won't. I'm too nosy about the ending."],
  ["Attendance is ten percent. I'm here for the ten percent.", "And the other ninety?", "A problem for future me."],
  ["I raised my hand and forgot the question on the way up.", "What did you do?", "Asked if this is on the exam. Classic."],
  ["The lecture hall was so warm I time traveled.", "How far?", "Forty minutes. Missed the whole point."],
  ["I color coded my notes and learned nothing.", "They look good though?", "Gorgeous. Museum quality."],
  ["Finals are coming and I've started cleaning everything.", "Clean my room next.", "Book it. Anything but studying."],
  ["I'm one reply all away from dropping out.", "What happened?", "Someone asked a whole class if the homework's due."],
  ["My laptop picked today to update.", "During class?", "During the quiz. It has a sense of humor."],
  // Majors and the future
  ["My major is undecided and so is everything else.", "What are you into?", "Naps and vibes. Still looking for the degree."],
  ["I changed my major again.", "To what?", "Ask me Friday. It may move."],
  ["Career fair was forty tables of me saying I'm very passionate.", "About what?", "The free pens, mostly.", "Did you get one?", "Six. It was a great day."],
  ["I have an interview and one blazer.", "You'll be fine.", "The blazer is doing all the heavy lifting."],
  ["Everyone already has an internship except me and one squirrel.", "You'll get one.", "The squirrel had better not get it first."],
  ["My parents asked what I'm doing after graduation.", "What did you say?", "I said the signal was bad and hung up."],
  // Food and coffee
  ["Rand cookies are the only stable thing in my life.", "Which one's best?", "Chocolate chunk. I will not be debating this."],
  ["I've spent my whole meal plan on coffee.", "All of it?", "It's called priorities. Bad ones."],
  ["I put everything on the Card and now the Card knows too much.", "Check the balance.", "I'd rather not know her opinion."],
  ["I made ramen in a mug and felt like a chef.", "Any tips?", "Don't leave the room. Learned that one."],
  ["Lowkey I'd trade a textbook for a good taco.", "Which textbook?", "Any. All. Make me an offer."],
  // Dorm life
  ["My roommate alphabetizes our snacks.", "Is that bad?", "It's how I get caught."],
  ["My roommate's alarm goes off every nine minutes.", "Talk to them.", "We communicate only through heavy sighing."],
  ["The fire alarm went off during my shower.", "What did you do?", "Met my whole building in a towel. Networking."],
  ["I decorated my room. Well, I taped up one poster.", "A poster of what?", "A cat hanging in there. We both are."],
  ["My dorm is either a freezer or the sun.", "Which today?", "I'll let you know after I guess the wrong jacket."],
  ["I haven't seen my floor in a week.", "Clean it.", "Then where would my clothes live?"],
  // Sleep and stress
  ["I slept four hours and feel amazing. Which is worrying.", "Sit down.", "If I sit, it's over."],
  ["I'm running on caffeine and spite.", "Spite for what?", "A grade. It knows which one."],
  ["I made a to do list and added things I already did.", "Why?", "So I could feel something."],
  ["I'm fine. I'm so fine. Ask me anything.", "You good?", "No. But thanks for checking, seriously."],
  ["I keep opening my email hoping it says class is canceled.", "Any luck?", "Just a survey. Always a survey."],
  // Campus
  ["I just walked into the wrong building and sat through ten minutes.", "Of what?", "No idea. I might switch majors."],
  ["A tour group asked me for directions. I panicked.", "What did you say?", "Pointed confidently. They may never come back."],
  ["The squirrels here have no fear. One took my fry.", "Take it back.", "You take it back. He made eye contact."],
  ["I tried to take a cute photo and got a stranger's elbow.", "Try again.", "The moment's gone. The elbow lives forever."],
  ["I lost my water bottle. That's the third one.", "Check the lost and found.", "I am the lost and found's best customer."],
  ["Someone's always playing frisbee right where I'm walking.", "Join them.", "I throw like a printer jam."],
  ["I've been circling for parking since last semester.", "Just walk.", "Too late. The car and I are one now."],
  ["My printer credits died for one very long syllabus.", "Who prints a syllabus?", "Someone who wanted to feel organized."],
  ["I waved at someone who was waving behind me.", "Classic.", "I'm transferring. Tell no one."],
  ["I've walked past the same person five times today.", "Say hi.", "It's gone too far. We just nod now."],
  // Weekend and home
  ["Any plans this weekend?", "Sleeping. You?", "Same, but aggressively."],
  ["I was going to be productive this weekend.", "And?", "And then there was a blanket."],
  ["My mom sent a care package and it's all socks.", "Good socks?", "Incredible socks. I teared up a little."],
  ["I called home and they turned my room into a gym.", "Harsh.", "Nobody even uses it. That's what hurts."],
  ["I'm joining a club to make friends.", "Which one?", "Whichever has snacks and low expectations."],
  ["My friends want to go out and I want to go horizontal.", "Go for an hour.", "An hour is how they get you."],
  // Small talk
  ["Sorry, do I know you? You have that face.", "Probably from class.", "Which one? Don't say the one I skip."],
  ["Wait, what day is it?", "Does it matter?", "It does if something's due. Oh no."],
  ["I've been saying 'you too' to everything today.", "Have a good class.", "You too. See? Help me."],
  ["No because why did I just walk up three flights for nothing.", "Wrong floor?", "Wrong building. It's deeper than that."],
  ["Lowkey this campus is pretty when you look up.", "You never look up?", "I'm usually reading my phone into a pole."],
  ["Tell me something good.", "You look well rested.", "That's a lie and I love it."],
];

/** What you can say back to a headline or an event, and their answer. */
export const HEADLINE_REPLIES: readonly Exchange[] = [
  ["Wait, really? What do you think?", "I only read the headline. Like a scholar."],
  ["How did I miss that?", "You have a life. Couldn't be me."],
  ["Send it to me.", "I will. I won't. You know how it is."],
  ["Big if true.", "It's printed. That's at least medium true."],
];
export const EVENT_REPLIES: readonly Exchange[] = [
  ["Maybe. Are you?", "If there's free food. So, probably."],
  ["I can't, I have homework.", "Homework will still be there. Sadly."],
  ["Save me a seat.", "Bet. Don't make me fight someone for it."],
];

/** What you say once a topic has run out. */
export const MOVE_ON: readonly string[] = ["Anyway, what else is new?", "So what else is going on?", "Okay, tell me something else.", "And how's the rest of your day?"];
