# DECISIONS
Format: date | decision | reason
2026-12-04 | Nesting test: worked (normal mode, orchestrator spawns lead and expert only) | lead successfully launched a quick agent
2026-12-04 | Fun Mode added as new scope (not in PRD), user approved | user request with screenshot
2026-12-04 | Double-tap Space toggles flight only while grounded; in air the second press is double jump | user choice
2026-12-04 | Charge jump gets its own default key Q, not C; C keeps slide, ledge let-go, fly down | user choice
2026-12-04 | Settings become tabs Controls / Fun Mode / Display plus Reset keys and Resume; skip Online, Sign in, Character, Main menu | user choice, avoids auth scope
2026-12-04 | ledgeGrab toggle applies regardless of Fun Mode master switch | keeps existing ledge grab behavior when Fun Mode is off
2026-12-09 | Multiplayer: one authoritative sim on a Cloudflare Durable Object at 10 Hz (poses and NPC ticks), world budget of NPCs and cars shared across players | user choice after a live relay test (experiments/do-relay); a free-tier request limit rules out 20 Hz
2026-12-09 | Headless sims live in src/sim/ with no engine imports (enforced by a test) and the server imports them from there; the client systems become thin renderers | the pure helpers (roadMath, junctions, campusSchedule, sidewalkGraph, config) already import no engine, so moving them to shared/ would be churn
2026-12-14 | Vanderbilt V, logos and lettering are allowed in the game; the V is saved in shared/veeMark.ts | user decision, replaces the no logos rule
2026-12-17 | Accounts are in scope: guests can still play, accounts need a vanderbilt.edu email, everything including position is saved | user decision, replaces the no accounts non-goal
2026-12-17 | Sign-in is an emailed code, not Google | vanderbilt.edu mail is on Microsoft 365, and no passwords to store
2026-12-17 | Flight and teleport are permissions granted to chosen accounts | user decision, flight is no longer open to everyone
2026-12-17 | A player may add an NPC of themselves that follows their real class schedule | user request, the one exception to no real people
2026-12-17 | Only accounts can send chat messages | user decision, ties what is said to a vanderbilt.edu address
2026-12-17 | Accounts run on Supabase, with code emails sent through a Gmail account made for the game | user decision, free and needs no domain; the relay stays on Cloudflare
2026-12-17 | Accounts have a name and a password; the emailed code only verifies the address and resets passwords | user decision, replaces code-only sign in
2026-12-17 | No landmark log: the map shows "?" until a place is discovered. The settings menu has a Profile tab (name, account, Edit character, statistics) and only Main menu and Resume below | user decision
2026-12-17 | Settings tabs are Controls, Graphics, Sound, Profile. World and Fun Mode tabs removed: FPS and key hints always show, minimap is heading up, time and weather run on their own, web swing tricks are always on with their keys under Controls. Auto resolution removed | user decision
2026-12-17 | Profile also counts people bonked, fender benders, top speed and highest point. Primary buttons are white with black text; selected tabs and options are a brighter highlight | user decision
2026-12-17 | Sign up and sign in live only in Settings > Profile, in place of the settings panel; no account button on the title screen and no "Continue as guest". Guests see "Create an account to use chat" | user decision
2026-12-17 | Chat is recorded in Supabase under the sender's account and kept 30 days; the relay shows a line only once it is recorded | user decision, so a defamatory message can be traced
2026-12-17 | The title screen plays a video of the campus rendered offline at full detail (tools/title-video) and the world is not drawn behind it; the menu appears at once and Play waits for loading | user decision, the live camera tour lagged
2026-12-20 | Vercel Web Analytics (@vercel/analytics, page views only, no cookies) is loaded in production builds | user request; needs Analytics turned on for the project in the Vercel dashboard
2026-12-25 | The lecture in Featheringill 134 is a file under public/lectures that is only downloaded when somebody sits down there; each player sees their own playback | user request, the video itself, syncing and captions are still to be decided
2026-12-25 | A second kind of lecture is a live class with an invented professor in Featheringill 136, run from the wall clock | user request; no real professor teaches it
2026-12-25 | Vercel Speed Insights (@vercel/speed-insights) is loaded in production builds, same gate as analytics | user request; real visitors' load and input timings, not game frame rate
2026-12-24 | Lower Broadway is a second area at its true place, joined to campus by a shuttle, with its own map | user decision, the bar strip matters most and it may be disconnected
2026-12-23 | Shops round 21st and Grand carry their real names in plain lettering, no logos; empty or closed ones say so | user asked for the restaurants and stores, up to date; replaces the plain sign bands of the midtown strip
