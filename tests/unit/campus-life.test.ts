import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EXCHANGES, fitting, pickExchange, type Exchange } from "../../src/npc/overheard";
import { areFriends, bondKey, hauntAt, readSocial, REGULAR_NAMES } from "../../src/npc/regulars";
import { circleSpot, crewPace, drawOdds, formation, hasSplit, holdOdds, noticeOdds, speakerOf } from "../../src/npc/socialMath";
import { randomLook } from "../../src/player/character";
import { mulberry32 } from "../../src/props/ambientMath";
import { eventAt, partyHouses, stageSpots, type EventKind } from "../../src/props/campusEvents";
import { GREEK_HOUSES, houseWomen } from "../../src/props/campusPlaces";
import { dayPhase, goalWeights, isPartyNight, lateness } from "../../src/props/campusSchedule";
import { Colliders } from "../../src/props/colliders";
import { buildRoadNet } from "../../src/props/roadMath";
import { TrafficSim } from "../../src/sim/trafficSim";
import { strikesAt } from "../../src/systems/campusAudioMath";
import { Crowd } from "../../src/systems/crowd";
import { dogGoal } from "../../src/systems/dogs";
import { Overheard } from "../../src/systems/overheard";

const S = CONFIG.crowd.social;

describe("how people are together", () => {
  it("puts the leader at the origin and nobody on top of anybody", () => {
    for (const n of [2, 3, 4]) {
      const at = Array.from({ length: n }, (_, k) => formation(n, k));
      expect(at[0]!.lat).toBeCloseTo(0); expect(at[0]!.back).toBeCloseTo(0);
      at.forEach((a, i) => at.forEach((b, j) => { if (i < j) expect(Math.hypot(a.lat - b.lat, a.back - b.back)).toBeGreaterThan(0.4); }));
    }
    expect(crewPace(4)).toBeLessThan(crewPace(2));
  });
  it("splits a circle past four, each half with a speaker of its own", () => {
    expect(hasSplit(4, 1e3)).toBe(false); expect(hasSplit(6, 1e3)).toBe(true);
    for (let turn = 0; turn < 12; turn++) {
      for (let k = 0; k < 6; k++) expect(speakerOf(k, 6, turn, false)).toBeLessThan(S.circle.most); // the fifth never gets a word in
      for (let k = 0; k < 6; k++) expect(speakerOf(k, 6, turn, true) < 3).toBe(k < 3);
    }
    for (const split of [false, true]) { const at = Array.from({ length: 6 }, (_, k) => circleSpot(k, 6, split, 5, 5, 1)); at.forEach((a, i) => at.forEach((b, j) => { if (i < j) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.4); })); }
  });
  it("follows the studies: phones notice least, crowds draw crowds, doors are held for whoever is near", () => {
    expect(noticeOdds("phone")).toBeLessThan(noticeOdds("alone")); expect(noticeOdds("group")).toBe(1);
    expect(drawOdds(1).look).toBeCloseTo(0.42); expect(drawOdds(15).look).toBeCloseTo(0.86); expect(drawOdds(40).stop).toBeLessThanOrEqual(0.4);
    expect(holdOdds(1, 1)).toBeGreaterThan(holdOdds(6, 1)); expect(holdOdds(1e3, 3)).toBe(0);
  });
});

describe("the week", () => {
  it("has fewer people in class at the weekend, and parties run past midnight", () => {
    expect(goalWeights(10, 0).class).toBeLessThan(goalWeights(10, 2).class);
    expect(dayPhase(10, 0).rush).toBeLessThanOrEqual(dayPhase(10, 2).rush);
    expect(isPartyNight(1, 6)).toBe(true); expect(isPartyNight(1, 1)).toBe(false); expect(lateness(12)).toBe(0); expect(lateness(1)).toBeGreaterThan(0.5);
  });
  it("rings as class lets out on weekdays, and the hour", () => {
    const m = CONFIG.schedule.endMinute, h = CONFIG.schedule.firstEnd;
    expect(strikesAt(h * 60 + m, 2)).toBeGreaterThan(0); expect(strikesAt(h * 60 + m, 0)).toBe(0);
    expect(strikesAt(15 * 60, 2)).toBe(3); expect(strikesAt(12 * 60, 0)).toBe(12); expect(strikesAt(3 * 60, 2)).toBe(0);
  });
});

describe("events", () => {
  it("come from the clock alone, at hours that suit them, with a gap between", () => {
    const seen = new Set<EventKind>();
    for (let id = 1000; id < 1200; id++) { const e = eventAt(id * CONFIG.campusEvents.everySec + 5, 12); if (e) { seen.add(e.kind); expect(CONFIG.campusEvents.venues[e.venue]).toBeDefined(); } }
    expect(seen.size).toBeGreaterThan(2);
    expect(eventAt(1000 * CONFIG.campusEvents.everySec + CONFIG.campusEvents.lastSec + 1, 12)).toBeNull();
    expect(eventAt(1000 * CONFIG.campusEvents.everySec + 5, 4)).toBeNull();
  });
  it("gives everyone at one their own place", () => {
    for (const kind of ["clubs", "singers", "truck", "squirrels"] as const) { const at = stageSpots(kind, 3, 4, 1); at.forEach((a, i) => at.forEach((b, j) => { if (i < j) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.35); })); }
  });
  it("keeps a party at the same houses past midnight", () => {
    const names = ["a", "b", "c", "d", "e", "f"];
    expect(partyHouses(names, 101, 0.5, 6)).toEqual(partyHouses(names, 100, 23.5, 5)); expect(partyHouses(names, 100, 23, 1)).toEqual([]);
  });
});

describe("overheard talk", () => {
  it("only gives a group lines it has people for, and does not repeat itself", () => {
    for (const e of EXCHANGES) for (const [, text] of e.lines) { expect(text).not.toContain("—"); expect(text.length).toBeLessThanOrEqual(60); }
    expect(fitting(2, []).every((e) => e.mood === "any" && e.lines.every(([who]) => who < 2))).toBe(true);
    const recent: Exchange[] = [], rnd = mulberry32(3);
    for (let k = 0; k < 10; k++) { const e = pickExchange(3, [], rnd, recent)!; expect(recent).not.toContain(e); recent.push(e); }
  });
  it("says one line at a time and stops when the friends part", () => {
    const said: string[] = []; let here = true;
    const o = new Overheard({ talkers: () => [[4, 7]], cue: () => here }, (_i, text) => { said.push(text); return true; }, () => ({ x: 0, z: 0 }), () => false, () => []);
    for (let t = 0; t < 5; t += 0.1) o.update(0.1);
    expect(said.length).toBeGreaterThanOrEqual(1); expect(said.length).toBeLessThanOrEqual(2);
    here = false; const n = said.length;
    for (let t = 0; t < 60; t += 0.1) o.update(0.1);
    expect(said.length).toBe(n);
  });
});

describe("regulars", () => {
  it("have names, haunts and friends, and survive a broken save", () => {
    expect(REGULAR_NAMES.length).toBe(CONFIG.crowd.regulars.count); expect(hauntAt(0, 9)).not.toBe(hauntAt(0, 20));
    expect(areFriends(3, 9, {})).toBe(false); expect(areFriends(9, 3, { [bondKey(3, 9)]: CONFIG.crowd.regulars.bondAt })).toBe(true);
    expect(readSocial({ met: "x", bonds: { "1-2": -4, junk: 9, "1-3": 2 } })).toEqual({ met: new Array(CONFIG.crowd.regulars.count).fill(0), bonds: { "1-3": 2 } });
  });
});

describe("dogs", () => {
  it("heel on the left and strain no farther than the leash", () => {
    const o = { x: 0, z: 0, yaw: 0 }, D = CONFIG.dogs;
    expect(dogGoal(o, null, D.leash, D.heel).x).toBeLessThan(0);
    const g = dogGoal(o, { x: 9, z: 0 }, D.leash, D.heel);
    expect(g.lunging).toBe(true); expect(Math.hypot(g.x, g.z)).toBeCloseTo(D.leash);
  });
});

describe("the shuttle", () => {
  it("is one car that stops, waits and leaves again", () => {
    const sim = new TrafficSim([{ width: 10, points: [[0, 0], [0, 4000]] }], () => 0, () => true, [], () => 0, 12, [], true), calls: boolean[] = [];
    sim.onStop = (_c, leaving) => calls.push(leaving);
    for (let t = 0; t < 400; t += 0.1) sim.update(0.1, [{ x: 20, z: 2000 }]);
    expect(sim.cars.filter((c) => c.bus).length).toBe(1);
    expect(calls.slice(0, 2)).toEqual([false, true]);
  });
});

describe("the crowd", () => {
  it("walks in company and stays out of what the footing says is solid", () => {
    const engine = new NullEngine(), scene = new Scene(engine), lines = [-30, -10, 10, 30].flatMap((a) => [{ kind: "sidewalk", width: 3, points: [[a, -90], [a, 90]] as [number, number][] }, { kind: "sidewalk", width: 3, points: [[-90, a], [90, a]] as [number, number][] }]);
    const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), new Colliders(), () => true, () => false, () => -Infinity, buildRoadNet(lines), () => true, () => 12, () => [], []);
    const inside = (x: number, z: number): boolean => x > 8 && x < 12 && z > 14 && z < 18; // a planter in the middle of a walk
    crowd.footing = { version: 1, floor: (_x, _z, y) => y, blocked: inside };
    let grouped = 0, all = 0, sunk = 0;
    for (let k = 0; k < 900; k++) {
      crowd.update(0.1);
      if (k > 300 && k % 20 === 0) for (let i = 0; i < CONFIG.crowd.count; i++) { const p = crowd.poseAt(i); if (!p) continue; all++; if (inside(p.x, p.z)) sunk++; }
      if (k > 300 && k % 20 === 0) grouped += crowd.talkers(0, 0, 90).flat().length;
    }
    expect(all).toBeGreaterThan(500); expect(sunk).toBe(0); expect(grouped / all).toBeGreaterThan(0.1);
    crowd.dispose(); engine.dispose();
  });
});

describe("Greek houses", () => {
  it("are each for women or for men, and the shared one for anybody", () => {
    expect(GREEK_HOUSES.filter((n) => houseWomen(n) === null)).toEqual([]);
    expect(houseWomen("Chi Omega House")).toBe(true); expect(houseWomen("Sigma Chi House")).toBe(false);
    for (const n of ["NPHC House", "Rand Hall", undefined]) expect(houseWomen(n)).toBeNull();
  });
  it("only have their own people on the porch, at the door and on the lawn", () => {
    const engine = new NullEngine(), scene = new Scene(engine), lines = [-30, 0, 30].flatMap((a) => [{ kind: "sidewalk", width: 3, points: [[a, -90], [a, 90]] as [number, number][] }, { kind: "sidewalk", width: 3, points: [[-90, a], [90, a]] as [number, number][] }]);
    const door = (name: string, x: number, z: number) => ({ building: name, name, x, z, y: 0, nx: 0, nz: 1, width: 2, height: 2.5 });
    const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), new Colliders(), () => true, () => false, () => -Infinity, buildRoadNet(lines), () => true, () => 23, () => [door("Chi Omega House", -33, 33), door("Sigma Chi House", 33, 33), door("Rand Hall", 0, -40)], []);
    const women = (x: number, z: number): boolean | null => (Math.hypot(x + 33, z - 38) < 12 ? true : Math.hypot(x - 33, z - 38) < 12 ? false : null);
    crowd.houseAt = women;
    crowd.addSeats([-33, 33].flatMap((x) => [0, 1, 2, 3].map((k) => ({ x: x + k * 1.2 - 2, y: 0, z: 42, yaw: 0, height: CONFIG.furniture.chairHeight, kind: "chair" as const }))));
    const looks = (crowd as unknown as { looks: ReturnType<typeof randomLook>[] }).looks, st = (crowd as unknown as { st: { live: boolean; act: unknown; origin: string; dest: { building: string } | null; x: number; z: number }[] }).st;
    let hanging = 0, using = 0, wrong = 0;
    for (let k = 0; k < 900; k++) {
      crowd.update(0.1);
      if (k % 5 === 0) for (const x of [-33, 33]) crowd.stage(`party${x}`, [0, 1, 2, 3].map((n) => ({ x: x + n * 1.5 - 2, z: 37, yaw: 0, role: "mingle" as const })), 40);
      if (k % 10 === 0) st.forEach((s, i) => {
        if (!s.live) return;
        const here = women(s.x, s.z), from = houseWomen(s.origin), to = houseWomen(s.dest?.building);
        if (s.act && here !== null) { hanging++; if (looks[i]!.female !== here) wrong++; }
        for (const h of [from, to]) if (h !== null) { using++; if (looks[i]!.female !== h) wrong++; }
      });
    }
    expect(wrong).toBe(0); expect(hanging).toBeGreaterThan(200); expect(using).toBeGreaterThan(20);
    crowd.dispose(); engine.dispose();
  });
});
