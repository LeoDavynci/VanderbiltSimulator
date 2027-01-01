// Run `npm run dev` first, then `npx tsx test.mjs`. Checks join, leave, pose relay and the rules around them.
import { readFileSync } from "node:fs";
import { toWorld } from "../src/modes/kick.ts";
import { scoreKick } from "../src/net/kickBoard.ts";
import { circuitLap, courseAt } from "../src/modes/grandPrixDrive.ts";
import { encodePose, MAX_PLAYERS } from "../src/net/protocol.ts";
import { CONFIG } from "../src/core/config.ts";
import { MAX_PLAYERS } from "../src/net/protocol.ts";
import { roundPoints } from "../src/net/discBoard.ts";
import { K1_LAP_M, k1At, k1World } from "../shared/k1Track.ts";
import { dailyRoutes, raceDay, raceSpots } from "../src/net/race.ts";
const base = process.env.URL ?? "ws://localhost:8788/ws";
const room = "t" + Date.now();
const open = (name, r = room) => new Promise((resolve) => {
  const ws = new WebSocket(`${base}?room=${r}`); ws.binaryType = "arraybuffer";
  const c = { ws, name, id: 0, joins: [], leaves: [], poses: [], hits: [], seats: [], snow: [], helis: [] };
  ws.onmessage = (e) => {
    if (e.data === "pong") return;
    if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "hello") c.id = m.id; else if (m.t === "hit") c.hits.push(m); else if (m.t === "seat") c.seats.push(m); else if (m.t === "snow") c.snow.push(m); else if (m.t === "join") c.joins.push(m); else if (m.t === "leave") c.leaves.push(m.id); else if (m.t === "heli") c.helis.push(m); }
    else c.poses.push(new Uint8Array(e.data));
  };
  ws.onopen = () => resolve(c);
});
const pose = (x) => { const b = new DataView(new ArrayBuffer(20)); b.setUint8(0, 1); b.setFloat32(1, x); b.setFloat32(5, 1); b.setFloat32(9, 2); b.setFloat32(13, 0.5); return b.buffer; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true;
const check = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); ok &&= cond; };

// Run the FSAE time trial alongside the other checks so its real clock adds no wait.
async function campusLap() {
  const circuit = "gp" + Date.now();
  const enter = async (name) => {
    const c = await open(name, circuit);
    c.boards = [];
    c.ws.addEventListener("message", (e) => {
      if (typeof e.data !== "string" || e.data === "pong") return;
      const m = JSON.parse(e.data);
      if (m.t === "gpboard") c.boards.push(m.board);
    });
    c.ws.send(JSON.stringify({ t: "hi", name, look: null, social: true }));
    return c;
  };
  const driver = await enter("Alex"), fan = await enter("Quinn");
  const send = (t, sec) => driver.ws.send(JSON.stringify({ t, sec }));
  send("gpstart"); send("gptime", 78); await wait(200);
  check(driver.boards.at(-1)?.length === 0 && !fan.boards.length, "an unseen Grand Prix lap cannot make the board");
  const start = Date.now(), seconds = 80;
  send("gpstart");
  for (let i = 0; i <= seconds * 4; i++) {
    const { x, z, yaw } = courseAt(circuitLap.length * i / (seconds * 4));
    driver.ws.send(encodePose({ x, y: 0, z, ride: 3, fsae: true, grounded: true, yaw, speed: circuitLap.length / seconds, vy: 0 }));
    if (i < seconds * 4) await wait(Math.max(0, start + (i + 1) * 250 - Date.now()));
  }
  send("gptime", seconds); await wait(300);
  check(fan.boards.at(-1)?.[0]?.name === "Alex" && fan.boards.at(-1)[0].sec === seconds, "the room hears about a lap the FSAE car drove");
  send("gptime", seconds - 1); await wait(200);
  check(driver.boards.at(-1)?.[0]?.sec === seconds && fan.boards.length === 1, "a second finish cannot replace the first lap");
  driver.ws.close(); fan.ws.close();
  const late = await enter("Jean");
  late.ws.send(JSON.stringify({ t: "gpask" })); await wait(200);
  check(late.boards.at(-1)?.[0]?.sec === seconds, "the Grand Prix leaderboard survives the racers leaving");
  late.ws.close();
}
const grandPrix = campusLap();

// Karting: its clocks run for 40 s, so the race starts here and is checked at the end.
const hall = "k1" + Date.now(), driver = async (name) => {
  const c = await open(name, hall); c.kart = []; c.tops = [];
  c.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "kart") { c.kart.push(m.state); if (m.state.phase === "race") c.lit ??= Date.now(); } if (m.t === "ktop") c.tops.push(m.board); } });
  c.ws.send(JSON.stringify({ t: "hi", name, look: null, social: true }));
  return c;
};
const k1 = await driver("Kay"), k2 = await driver("Lee"); await wait(200);
const kart = (c, m) => c.ws.send(JSON.stringify(m)), race = () => k1.kart.at(-1);
check(race()?.phase === "open" && !race().next.length, "whoever comes into the karting room is told where the races stand");
kart(k1, { t: "kjoin" }); kart(k2, { t: "kjoin" }); await wait(100); kart(k2, { t: "kvote", mode: "trial" }); kart(k1, { t: "kvote", mode: "grid" }); await wait(150);
check(race().phase === "countdown" && race().next.map((e) => e.name).join() === "Kay,Lee" && race().next[1].vote === "trial" && k2.kart.at(-1).phase === "countdown", "checking in starts the countdown, and everyone hears");

const a = await open("A"); await wait(200);
a.ws.send(pose(1)); await wait(100); // before hi
const b = await open("B"); await wait(200);
check(a.id > 0 && b.id > 0 && a.id !== b.id, "players get different ids");
check(b.joins.length === 0, "a player who has not said hi is not announced");
a.ws.send(JSON.stringify({ t: "hi", name: "  Ann<>  ", look: { hair: 2 } })); await wait(200);
check(b.joins.some((j) => j.id === a.id && j.name === "Ann" && j.look.hair === 2), "B hears A join, with a cleaned name and the look");
b.ws.send(JSON.stringify({ t: "hi", name: "Bo", look: "not an object" })); await wait(200);
const bj = a.joins.find((j) => j.id === b.id);
check(bj && bj.name === "Bo" && bj.look === null, "a bad look is dropped, not relayed");
const late = await open("C"); await wait(300);
check(late.joins.length === 2, "a late joiner is told about everyone already here");
check(b.poses.length === 0, "a pose sent before hi was not relayed");
a.ws.send(pose(7)); await wait(200);
const got = b.poses.at(-1);
check(got && got.length === 21 && got[0] === 1 && got[1] === a.id && late.poses.length === 1, "A's pose reaches B and C with A's id");
check(a.poses.length === 0, "A does not get its own pose back");
a.ws.send(new Uint8Array(30).buffer); a.ws.send("garbage"); await wait(150);
check(b.poses.length === 1, "malformed packets are not relayed");
const snow = JSON.stringify({ t: "snow", id: b.id, origin: { x: 1, y: 2, z: 3 }, direction: { x: 0, y: 0, z: 1 } });
a.ws.send(snow);
a.ws.send(snow);
await wait(200);
check(b.snow.length === 1 && b.snow[0].id === a.id && a.snow.length === 0, "snow throws use the real sender ID, exclude the thrower, and are rate limited");
// Sports: what a ball or disc does reaches the others with the real id, is checked and limited, and is kept for whoever joins later.
const sports = (c) => { const got = []; c.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "sport") got.push(m); } }); return got; };
const bSport = sports(b), aSport = sports(a), lateSport = sports(late), tell = (c, e) => c.ws.send(JSON.stringify({ t: "sport", ...e }));
const shot = { g: "ball", a: "fly", hoop: 0, p: { x: 7, y: 2, z: 2 }, v: { x: 0, y: 8, z: 5 } };
tell(a, { g: "off" }); tell(late, { g: "ball", a: "hold" }); await wait(150);
check(bSport.length === 0, "an end without a start, or a sport from someone who has not said hi, is dropped");
tell(a, { ...shot, id: b.id, junk: 1 }); await wait(150);
check(bSport.length === 1 && lateSport.length === 1 && aSport.length === 0 && JSON.stringify(bSport[0]) === JSON.stringify({ t: "sport", ...shot, id: a.id }), "a shot reaches the others exactly, with the sender's own id and nothing extra");
tell(a, { ...shot, v: { x: 500, y: 0, z: 0 } }); tell(a, { ...shot, p: { x: 400, y: 2, z: 2 } }); tell(a, { ...shot, hoop: "0" }); tell(a, { g: "disc", hole: 10, a: "wind" }); await wait(150);
check(bSport.length === 1, "one that is too fast, far from the thrower or malformed is dropped");
await wait(400);
const seer = await open("E"), seen = sports(seer); await wait(250);
check(seen.length === 1 && seen[0].id === a.id && seen[0].ago > 400 && seen[0].ago < 3000 && seen[0].p.x === 7, "a late joiner is told what is going on, and since when");
for (let i = 0; i < 40; i++) tell(a, { g: "ball", a: "hold" });
await wait(200);
check(bSport.length > 10 && bSport.length < 25, `a flood of them is thinned out (${bSport.length - 1} of 40)`);
tell(a, { g: "off" }); await wait(150);
check(bSport.at(-1).g === "off", "the end is told even then");
const after = await open("F"), none = sports(after); await wait(250);
check(none.length === 0, "and there is nothing left to tell a joiner");
seer.ws.close(); after.ws.close();
a.ws.close(); await wait(300);
check(b.leaves.includes(a.id) && late.leaves.includes(a.id), "others are told when A leaves");
late.ws.send(JSON.stringify({ t: "hi", name: "Cy", look: null, social: true })); const c2 = await open("D"); c2.ws.send(JSON.stringify({ t: "hi", name: "Di", look: null })); await wait(300);
const socialPose = new Uint8Array(22);
socialPose.set(new Uint8Array(pose(5)));
socialPose[20] = 47;
socialPose[21] = 1;
b.ws.send(socialPose);
await wait(200);
check(late.poses.at(-1)?.length === 23 && late.poses.at(-1)[21] === 47 && late.poses.at(-1)[22] === 1, "new clients receive furniture and emote data");
check(c2.poses.at(-1)?.length === 21, "older clients still receive the base pose");
late.ws.send(JSON.stringify({ t: "hit", to: b.id, yaw: 1.5, move: 2 })); await wait(300);
check(b.hits.length === 1 && b.hits[0].from === late.id && b.hits[0].yaw === 1.5 && b.hits[0].move === 2, "a hit reaches only its victim, naming the attacker");
check(late.hits.length === 0 && c2.hits.length === 0, "nobody else hears about it");
late.ws.send(JSON.stringify({ t: "hit", to: late.id, yaw: 0, move: 0 })); late.ws.send(JSON.stringify({ t: "hit", to: 99, yaw: 0, move: 0 })); late.ws.send(JSON.stringify({ t: "hit", to: b.id, yaw: 0, move: 7 })); await wait(300);
check(late.hits.length === 0 && b.hits.length === 1, "hits on yourself, on nobody, or with a made-up move are dropped");
const ridePose = (ride) => { const b = new DataView(new ArrayBuffer(20)); b.setUint8(0, 1); b.setFloat32(1, 5); b.setFloat32(5, 1); b.setFloat32(9, 2); b.setUint8(19, 1 | (ride << 4)); return b.buffer; };
const board = (c, to) => c.ws.send(JSON.stringify({ t: "board", to }));
board(late, b.id); await wait(300);
check(late.seats.length === 0, "nobody can board a driver who is on foot");
b.ws.send(ridePose(1)); await wait(200); // B rides a scooter
c2.ws.send(JSON.stringify({ t: "hit", to: late.id, yaw: 1.5, move: 5 }));
await wait(200);
check(late.hits.length === 0, "a mounted kick cannot be sent on foot");
b.ws.send(JSON.stringify({ t: "hit", to: late.id, yaw: 1.5, move: 5 }));
await wait(200);
check(late.hits.at(-1)?.move === 5, "a scooter rider can kick another player");
board(late, b.id); await wait(300);
check([b, late, c2].every((c) => c.seats.some((m) => m.id === late.id && m.on === b.id)), "boarding a scooter is told to everyone");
board(c2, b.id); await wait(300);
check(!c2.seats.some((m) => m.id === c2.id), "a scooter takes one passenger");
b.ws.send(ridePose(0)); await wait(300);
check([b, late, c2].every((c) => c.seats.some((m) => m.id === late.id && m.on === 0)), "the passenger is out when the driver gets off");
b.ws.send(ridePose(3)); await wait(200);
board(late, b.id); board(c2, b.id); await wait(300);
check(c2.seats.some((m) => m.id === c2.id && m.on === b.id) && late.seats.filter((m) => m.id === late.id).pop().on === b.id, "a car takes more than one");
late.ws.send(JSON.stringify({ t: "unboard" })); await wait(300);
check(b.seats.filter((m) => m.id === late.id).pop().on === 0, "a passenger can get off");
b.ws.send(ridePose(0)); await wait(300);
const webPose = () => { const b = new DataView(new ArrayBuffer(33)); b.setUint8(0, 1); b.setFloat32(1, 5); b.setFloat32(5, 1); b.setFloat32(9, 2); b.setUint8(20, 1 | 4); b.setFloat32(21, 9); b.setFloat32(25, 30); b.setFloat32(29, 7); return b.buffer; };
const before = late.poses.length; b.ws.send(webPose()); await wait(300);
const webGot = late.poses.slice(before).find((p) => p.byteLength === 34);
check(webGot && webGot[1] === b.id && new DataView(webGot.buffer, webGot.byteOffset).getFloat32(26) === 30, "a pose with a web is relayed whole");
// Three helicopters: each joiner hears all of them by index, boarding names one, and an old style board (no index) means the first.
const ha = await open("HA", "heli" + Date.now()); await wait(200);
check([0, 1, 2].every((h) => ha.helis.some((m) => m.h === h && m.state.phase === "parked")), "a joiner hears each of the three helicopters by index");
ha.ws.send(JSON.stringify({ t: "hi", name: "Ha", look: null })); await wait(150);
ha.ws.send(JSON.stringify({ t: "hboard", h: 2 })); await wait(200);
check(ha.helis.some((m) => m.h === 2 && m.state.pilot === ha.id), "boarding helicopter 2 makes us its pilot");
const heard = ha.helis.length;
ha.ws.send(JSON.stringify({ t: "hboard", h: 1 })); await wait(200);
check(ha.helis.length === heard, "nobody boards a second helicopter while in one");
ha.ws.send(JSON.stringify({ t: "hleave", h: 2, grounded: true, at: { x: 1, y: 2, z: 3, yaw: 0, vx: 0, vy: 0, vz: 0 } })); await wait(200);
check(ha.helis.at(-1).h === 2 && ha.helis.at(-1).state.phase === "parked", "climbing out on the ground parks it");
ha.ws.send(JSON.stringify({ t: "hboard" })); await wait(200);
check(ha.helis.at(-1).h === 0 && ha.helis.at(-1).state.pilot === ha.id, "a board without an index is the first helicopter, as older clients send");
ha.ws.close();
const status = async (r) => (await fetch(`${base.replace(/^ws/, "http").replace(/\/ws$/, "/status")}?room=${r}`)).json();
const s1 = await status(room);
check(s1.online === 3 && s1.max === MAX_PLAYERS, "status counts who is connected and reports the cap");
const full = "full" + Date.now(), crowd = [];
for (let i = 0; i < MAX_PLAYERS; i++) crowd.push(await open("p" + i, full));
await wait(200);
check((await status(full)).online === MAX_PLAYERS, "a full room reports every player online");
const over = await new Promise((res) => { const w = new WebSocket(`${base}?room=${full}`); w.onopen = () => res(true); w.onerror = () => res(false); w.onclose = () => res(false); });
check(over === false, "one more player is turned away");
crowd[0].ws.close(); await wait(300);
check((await status(full)).online === MAX_PLAYERS - 1, "a seat frees up when someone leaves");
const noRoom = await fetch(`${base.replace(/^ws/, "http").replace(/\/ws$/, "/status")}`);
check(noRoom.status === 400 && noRoom.headers.get("access-control-allow-origin") === "*", "status without a room is a 400, and answers cross-origin");
// The one FSAE car: the room remembers where it is.
const lot = "fsae" + Date.now(), lastFsae = (c) => c.fsae.at(-1);
const listen = async (name) => { const c = await open(name, lot); c.fsae = []; c.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "fsae") c.fsae.push(m); } }); c.ws.send(JSON.stringify({ t: "hi", name, look: null, social: true })); return c; };
const e1 = await listen("E"), e2 = await listen("F"); await wait(300);
const fsaePose = (x, ride, code) => { const b = new DataView(new ArrayBuffer(22)); b.setUint8(0, 1); b.setFloat32(1, x); b.setFloat32(9, 7); b.setFloat32(13, 1); b.setUint8(19, 1 | (ride << 4)); b.setUint8(21, code); return b.buffer; };
const FSAE_CODE = 4 + 4 + 64 + 1; // emotes, mounted strikes, squirrel codes
e1.ws.send(fsaePose(30, 3, FSAE_CODE)); await wait(200);
e1.ws.send(fsaePose(40, 3, FSAE_CODE)); await wait(200);
const seatsBefore = e2.seats.length;
board(e2, e1.id); await wait(200);
check(e2.seats.length === seatsBefore, "nobody can ride along in the FSAE car");
e1.ws.send(fsaePose(41, 0, 0)); await wait(300);
check(lastFsae(e2)?.at?.x === 40 && lastFsae(e2).at.z === 7 && lastFsae(e1)?.at?.x === 40, "getting out tells everyone where the FSAE car was left");
e2.ws.send(fsaePose(50, 3, FSAE_CODE)); await wait(200);
e2.ws.close(); await wait(300);
check(lastFsae(e1)?.at?.x === 50, "a driver who drops leaves the FSAE car where it was last seen");
const e3 = await listen("G"); await wait(300);
check(lastFsae(e3)?.at?.x === 50, "a late joiner is told where the FSAE car is");
e1.ws.close(); e3.ws.close();
b.ws.close(); late.ws.close(); crowd.forEach((c) => c.ws.close());
{ // tag
  const tr = "tag" + Date.now(), join = async (name) => {
    const c = await open(name, tr); c.tag = [];
    c.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (/^(tag|tinvited|trefused)$/.test(m.t)) c.tag.push(m); } });
    c.ws.send(JSON.stringify({ t: "hi", name, look: null })); await wait(150); return c;
  };
  const x = await join("X"), y = await join("Y"), z = await join("Z"), send = (c, m) => c.ws.send(JSON.stringify(m));
  send(y, { t: "tanswer", from: x.id, yes: true }); await wait(150);
  check(!y.tag.length, "nobody joins without an invite");
  send(x, { t: "tinvite", to: y.id, x: 1, z: 2 }); await wait(150);
  check(y.tag.at(-1)?.from === x.id && !z.tag.length, "an invite reaches only its target");
  send(y, { t: "tanswer", from: x.id, yes: true }); await wait(150);
  check(z.tag.at(-1)?.game.it === x.id && z.tag.at(-1).game.players.length === 2, "accepting starts a game the room hears about");
  await wait(3100);
  send(x, { t: "hit", to: y.id, yaw: 0, move: 0 }); await wait(150);
  check(z.tag.at(-1).game.it === y.id, "a punch passes it");
  send(y, { t: "hit", to: x.id, yaw: 0, move: 0 }); await wait(150);
  check(z.tag.at(-1).game.it === y.id, "no instant tag back");
  send(z, { t: "tinvite", to: x.id, x: 0, z: 0 }); await wait(150);
  check(z.tag.at(-1).t === "trefused" && z.tag.at(-1).busy, "outsiders cannot invite into a running game");
  y.ws.close(); await wait(300);
  check(z.tag.at(-1).t === "tag" && z.tag.at(-1).game === null && !z.tag.at(-1).loser, "the game ends when a player leaves");
  send(x, { t: "tinvite", to: z.id, x: 0, z: 0 }); await wait(150);
  send(z, { t: "tanswer", from: x.id, yes: true }); await wait(150);
  check(Math.round(x.tag.at(-1).left) === 60, "a round lasts a minute");
  await wait(60500);
  check(x.tag.at(-1).game === null && x.tag.at(-1).loser === x.id, "when time runs out, whoever is it loses");
  x.ws.close(); z.ws.close();
}
// Basketball: a streak from someone who was never at a hoop is refused, one that had the time to happen is told to the room.
{
  const { HOOP_SITES } = await import("../shared/basketballHoops.ts"), hoop = HOOP_SITES[0];
  const p = await open("P", room + "-hoops"), q = await open("Q", room + "-hoops"), got = [];
  q.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "bboard") got.push(m); } });
  p.ws.send(JSON.stringify({ t: "hi", name: "Pat" })); q.ws.send(JSON.stringify({ t: "hi", name: "Quin" })); await wait(200);
  const score = async (points) => { p.ws.send(JSON.stringify({ t: "bscore", points })); await wait(200); };
  await score(2);
  check(got.length === 0, "a basketball streak from nowhere near a hoop is refused");
  const b = new DataView(pose(hoop.x)); b.setFloat32(9, hoop.z); p.ws.send(b.buffer); await wait(1600);
  await score(300);
  check(got.length === 0, "so is one there was no time for");
  await score(5);
  check(got.length === 1 && got[0].board[0].name === "Pat" && got[0].board[0].points === 5 && got[0].top.points === 5 && got[0].record === true, "a real streak is told to the room, the highest as a record");
  await score(3);
  check(got.length === 1, "a lower streak changes nothing");
  q.ws.send(JSON.stringify({ t: "bask" })); await wait(200);
  check(got.length === 2 && got[1].board.length === 1 && got[1].top.name === "Pat" && !got[1].record, "asking gets the board");
  p.ws.close(); q.ws.close();
}
// Daily race: asking gets today's board, a run the relay saw is told to the room, and one it did not see is refused.
const [, [start, finish]] = dailyRoutes(raceDay(new Date()), raceSpots(JSON.parse(readFileSync(new URL("../public/world/buildings.json", import.meta.url), "utf8"))));
const route = `${start.id}>${finish.id}`, at = (s) => { const b = new DataView(pose(s.x)); b.setFloat32(9, s.z); return b.buffer; };
const runner = await open("R", room + "-race"), fan = await open("F", room + "-race"); await wait(200);
const boards = [];
fan.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "rboard") boards.push(m); } });
runner.ws.send(JSON.stringify({ t: "hi", name: "Run" })); fan.ws.send(JSON.stringify({ t: "hi", name: "Fan" })); await wait(200);
const finishRun = async (sec) => { runner.ws.send(JSON.stringify({ t: "rtime", route, sec })); await wait(200); };
await finishRun(30);
check(boards.length === 0, "a time from someone who never ran is refused");
runner.ws.send(at(start)); await wait(200);
await finishRun(30);
check(boards.length === 0, "so is one from someone still at the start");
runner.ws.send(at(finish)); await wait(200);
await finishRun(60);
check(boards.length === 1 && boards[0].board[0].sec === 60 && boards[0].record === true, "a run from start to finish is told to the room, the first of the day as a record");
await finishRun(40);
check(boards.length === 1, "one run gives one time");
const riding = (s, ride) => { const b = new Uint8Array(at(s)); b[19] = ride << 4; return b.buffer; };
const rideRun = async (ride, sec) => { for (const s of [start, finish]) { runner.ws.send(riding(s, ride)); await wait(200); } await finishRun(sec); };
await rideRun(3, 45);
check(boards.length === 1, "a run by car is refused");
await rideRun(1, 15);
check(boards.length === 2 && boards.at(-1).board[0].sec === 15 && boards.at(-1).record === true, "a short run by scooter counts, and a faster time is a record");
fan.ws.send(JSON.stringify({ t: "rask", route })); fan.ws.send(JSON.stringify({ t: "rask", route: "w1>w2" })); await wait(200);
check(boards.length === 3 && boards.at(-1).board.length === 1 && !("record" in boards.at(-1)), "asking gets today's board, and a made-up route gets nothing");
await rideRun(1, 15);
check(boards.length === 4 && !("record" in boards.at(-1)), "matching the fastest time is not a record");
// Field goals: a kick from beside the tee scores and comes back to the kicker alone, one from elsewhere or too soon does not.
const kicks = [], fanKicks = [];
for (const [c, list] of [[runner, kicks], [fan, fanKicks]]) c.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "kboard") { list.push(m.board); list.top = m.top; } } });
const tee = { t: "kick", end: 1, x: 0, z: -30, needle: 0 }, shoot = async () => { runner.ws.send(JSON.stringify(tee)); await wait(200); };
await shoot();
check(kicks.length === 1 && kicks[0].length === 0, "a kick from off the field scores nothing");
runner.ws.send(at(toWorld(1, tee))); await wait(200);
await shoot(); await shoot();
check(kicks.at(-1)[0]?.pts === scoreKick(tee, 0).pts && fanKicks.length === 0, "a kick from the tee scores once, and only the kicker is told");
await wait(2600); await shoot();
check(kicks.at(-1)[0].pts === scoreKick(tee, 0).pts + scoreKick(tee, 2).pts, "the next one stacks on it");
fan.ws.send(JSON.stringify({ t: "kask" })); await wait(200);
check(fanKicks.at(-1)?.[0].name === "Run", "anyone can ask for the points");
const best = kicks.at(-1)[0].pts;
check(fanKicks.top?.name === "Run" && fanKicks.top.pts === best, "the best visit is the top score");
runner.ws.send(JSON.stringify({ t: "kask", start: true })); await wait(2600); await shoot();
check(kicks.at(-1)[0].pts === best && kicks.top.pts === best, "a new visit starts from zero, so a worse one leaves the week's best alone");
await wait(2600); await shoot();
check(kicks.at(-1).length === 1 && kicks.at(-1)[0].pts > best && kicks.top.pts === kicks.at(-1)[0].pts, "a better visit takes the week and the top score");
// Disc golf: a round the relay timed, thrown from the ring, is told to the room. One it did not see begin, or too quick, is refused.
const discs = [], golf = CONFIG.discGolf, card = Array(golf.round).fill(1), hand = async () => { runner.ws.send(JSON.stringify({ t: "disc", throws: card })); await wait(200); };
fan.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "dboard") discs.push(m); } });
runner.ws.send(at(golf.venues[0])); await wait(200);
await hand();
runner.ws.send(JSON.stringify({ t: "dask", start: true })); await wait(200);
await hand();
check(discs.length === 0, "a round that never began, or was too quick, is refused");
await wait(32000); runner.ws.send(at(golf.venues[0])); await wait(200);
await hand();
check(discs.length === 1 && discs[0].record === true && discs[0].board[0].name === "Run" && discs[0].board[0].pts === roundPoints(raceDay(new Date()), card) && discs[0].board[0].sec > 32, "a full round is scored and timed by the relay and told to the room");
await hand();
check(discs.length === 1, "one round gives one score");
const guestLine = new Promise((r) => { runner.ws.addEventListener("message", (e) => { if (typeof e.data !== "string" || e.data === "pong") return; const m = JSON.parse(e.data); if (m.t === "say") r(m.text); }); setTimeout(() => r(null), 1000); });
fan.ws.send(JSON.stringify({ t: "say", text: "hi" }));
check(await guestLine === "hi", "a guest can chat");
// Limits: a flood and a connection that never says hi are both closed.
const closed = (c, ms) => new Promise((r) => { c.ws.addEventListener("close", () => r(true)); setTimeout(() => r(false), ms); });
const flood = closed(runner, 3000);
for (let i = 0; i < 300; i++) runner.ws.send("x");
check(await flood, "a flood of messages is cut off");
check(await closed(await open("Quiet", room + "-race"), 20000), "a connection that never says hi is closed");
fan.ws.close();

// Fake players: only in the lobby, only for games that ask, one message a second. Not against a deployed relay: real people are in that lobby.
if (!process.env.URL) {
  const BOTS = 2, idle = (await status("lobby")).online;
  check(idle >= 0 && idle <= 10 && (await status("t" + Date.now())).online === 0, "an empty lobby reports its fake players, other rooms none");
  const meet = async (q) => {
    const c = { joins: [], leaves: [], news: [], refused: [], tags: [], seats: [] };
    c.ws = new WebSocket(`${base}?room=lobby${q}`); c.ws.binaryType = "arraybuffer";
    c.ws.onmessage = (e) => { if (typeof e.data !== "string") { if (new Uint8Array(e.data)[0] === BOTS) c.news.push(new DataView(e.data)); return; } const m = JSON.parse(e.data); if (m.t === "hello") c.id = m.id; if (m.t === "join" && m.bot) c.joins.push(m); if (m.t === "leave") c.leaves.push(m); if (m.t === "trefused") c.refused.push(m); if (m.t === "tag") c.tags.push(m.game); if (m.t === "seat") c.seats.push(m); };
    await new Promise((r) => { c.ws.onopen = r; });
    c.ws.send(JSON.stringify({ t: "hi", name: "Me", look: null })); await wait(200);
    return c;
  };
  const me = await meet("&bots=1"), old = await meet("");
  check(me.joins.length === idle && old.joins.length === 0, "a joiner that asks is told about them, an older game is not");
  check((await status("lobby")).online === idle + 2, "real players count on top of the fake ones");
  const stand = () => { const b = new DataView(new ArrayBuffer(20)); b.setUint8(0, 1); b.setFloat32(1, 40); b.setFloat32(9, 60); b.setUint8(19, 1); return b.buffer; };
  await wait(1200);
  check(me.news.length === 0, "they stand by until somebody real is in the world");
  const feet = setInterval(() => me.ws.send(stand()), 200); await wait(5300);
  if (idle > 0) {
    check(me.news.length >= 4 && me.news.length <= 6 && old.news.length === 0, `about one message a second (${me.news.length} in 5 s, ${me.news.at(-1)?.byteLength} bytes)`);
    const gaps = me.news.slice(1).map((n, i) => n.getFloat64(1) - me.news[i].getFloat64(1));
    check(gaps.every((g) => g % 100 === 0 && g >= 900 && g <= 1100), "each picks up where the last one ended: " + gaps.join(" "));
    const id = me.news.at(-1).getUint8(10), before = me.news.length;
    me.ws.send(JSON.stringify({ t: "hit", to: id, yaw: 0, move: 0 })); await wait(80);
    const fall = me.news.slice(before).find((n) => n.getUint8(9) === 1);
    check(fall && fall.getUint8(10) === id && (fall.getUint8(12 + 14) & 16) !== 0, "one that is hit goes down at once, not at the next second");
    const say = (m) => me.ws.send(JSON.stringify(m)), playing = () => me.tags.at(-1);
    let asked = 0;
    while (!playing() && asked < 20) { asked++; say({ t: "tinvite", to: id, x: 40, z: 60 }); await wait(2200); }
    check(playing()?.players.join() === `${me.id},${id}` && me.refused.length === asked - 1, `one that is invited to tag joins in or says no (joined at invite ${asked})`);
    await wait(3100); // nobody can be tagged right at the start
    for (let i = 0; i < 20 && playing()?.it !== id; i++) { say({ t: "hit", to: id, yaw: 0, move: 0 }); await wait(200); }
    check(playing()?.it === id, "punching it makes it \"it\"");
    say({ t: "tgot", from: id }); await wait(100);
    check(playing()?.it === id, "no tag backs");
    await wait(3000); say({ t: "tgot", from: id }); await wait(100);
    check(playing()?.it === me.id, "a punch it landed on us makes us \"it\"");
    say({ t: "tquit" }); await wait(100);
    check(playing() === null, "quitting ends the game");
    const riding = (n) => { for (let o = 10, k = n.getUint8(9); k > 0; k--, o += 2 + n.getUint8(o + 1) * 16) if (((n.getUint8(o + 2 + 14) >> 2) & 3) && ((n.getUint8(o + 2 + (n.getUint8(o + 1) - 1) * 16 + 14) >> 2) & 3)) return n.getUint8(o); return 0; };
    let ride = 0;
    for (let i = 0; i < 900 && !me.seats.length; i++) { ride = riding(me.news.at(-1)); if (ride) say({ t: "board", to: ride }); await wait(100); }
    check(me.seats[0]?.id === me.id && me.seats[0].on === ride, "one on a bike or scooter gives us a lift");
    await wait(4000);
    check(me.seats.length === 1, "and does not throw us off");
    say({ t: "unboard" }); await wait(100);
    check(me.seats.at(-1).on === 0, "until we get off");
  } else {
    check(me.news.length === 0 && old.news.length === 0, "no fake players are simulated when the schedule is at 0");
  }
  clearInterval(feet); me.ws.close(); old.ws.close(); await wait(300);
  const after = (await status("lobby")).online;
  check(after >= 0 && after <= 10, "back to the fake players alone when everyone has gone");
}

{ // matches: football's many messages go only to the two in its seats, the other games' to the whole room
  const mr = "match" + Date.now(), join = async (name) => {
    const c = await open(name, mr); c.match = []; c.evs = []; c.full = 0;
    c.ws.addEventListener("message", (e) => { if (typeof e.data === "string") { const m = JSON.parse(e.data); if (m.t === "match") c.match.push(m); else if (m.t === "mevt") c.evs.push(m); else if (m.t === "mfull") c.full++; } });
    c.ws.send(JSON.stringify({ t: "hi", name, look: null })); await wait(150); return c;
  };
  const home = await join("Home"), away = await join("Away"), fan = await join("Fan"), send = (c, t, game, ev) => c.ws.send(JSON.stringify({ t, game, spot: 0, ...(ev ? { ev } : {}) }));
  send(home, "mjoin", "football"); await wait(100); send(away, "mjoin", "football"); await wait(100); send(fan, "mjoin", "football"); await wait(150);
  check(fan.match.at(-1)?.seats.join() === `${home.id},${away.id}` && fan.match.at(-1).host === home.id && fan.full === 1, "football seats two, home first, and turns a third away");
  send(home, "mevt", "football", { k: "fb", n: 1 }); send(away, "mevt", "football", { k: "fb", n: 2, id: home.id }); await wait(150);
  check(away.evs.length === 1 && away.evs[0].id === home.id && home.evs.length === 1 && home.evs[0].id === away.id, "the two in the seats hear each other, each under their own id");
  check(!fan.evs.length, "a bystander does not hear their football");
  send(fan, "mevt", "football", { k: "fb", n: 3 }); send(home, "mevt", "football", { k: "fb", pad: "x".repeat(1100) }); await wait(150);
  check(home.evs.length === 1 && away.evs.length === 1, "nor speak in it, and one that is too long goes nowhere");
  send(fan, "mjoin", "pong"); await wait(100); send(fan, "mevt", "pong", { k: "shot" }); await wait(150);
  check(home.evs.at(-1).game === "pong" && away.evs.at(-1).game === "pong", "beer pong still reaches the whole room");
  home.ws.close(); await wait(300);
  check(away.match.at(-1).game === "football" && away.match.at(-1).host === away.id && away.match.at(-1).seats[0] === null, "when the host drops the other one is host");
  away.ws.close(); fan.ws.close();
}

{ // karting: the race started at the top
  for (let i = 0; i < 400 && race().phase !== "race"; i++) await wait(100);
  check(race().phase === "race" && race().mode === "grid" && race().racers.length === 2, "the countdown, the grid and the lights lead to a race, a tied vote for position");
  check(k1.kart.some((s) => s.phase === "lights" && s.left === null), "the lights never say when they go out");
  kart(k1, { t: "klap", lap: 1, sec: 20 }); kart(k1, { t: "hit", to: k2.id, yaw: 0, move: 0 }); await wait(200);
  check(race().racers.every((r) => r.laps === 0), "a lap nobody was seen to drive is refused");
  check(!k2.hits.length, "a punch does nothing to someone in a race");
  { // Lee drives round, which goes on the all time board
    const at = (p) => { const w = k1World(p), b = new DataView(new ArrayBuffer(20)); b.setUint8(0, 1); b.setFloat32(1, w.x); b.setFloat32(5, 900); b.setFloat32(9, w.z); return b.buffer; };
    for (let s = -5; s < K1_LAP_M; s += 5) { k2.ws.send(at(k1At(s))); await wait(260); }
    const sec = (Date.now() - k2.lit) / 1000;
    kart(k2, { t: "klap", lap: 1, sec }); await wait(300);
    const late = await driver("Moe"); await wait(300);
    check(k1.tops.at(0)?.length === 0 && k1.tops.at(-1)?.[0]?.name === "Lee" && k1.tops.at(-1)[0].sec === sec, "a lap that counts goes on the all time board, and everyone hears");
    check(late.tops.at(-1)?.[0]?.name === "Lee", "whoever comes in later is told the all time board");
    late.ws.close();
  }
  kart(k1, { t: "kquit" }); await wait(100);
  k2.ws.close(); await wait(300);
  check(race().phase === "results" && race().racers.every((r) => r.out), "quitting and leaving end the race");
  k1.ws.close();
}

await grandPrix;
process.exit(ok ? 0 : 1);
