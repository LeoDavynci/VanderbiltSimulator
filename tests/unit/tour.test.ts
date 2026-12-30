import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { CONFIG } from "../../src/core/config";
import { buildRouteGraph, findRoute, polylineLength, type RouteWay } from "../../src/systems/routeMath";
import { isDraft, tourFor, TOURS } from "../../src/tour";
import { MY_DAY, PLACEHOLDER } from "../../src/tour/content/myDay";
import { isReal, TIPS } from "../../src/tour/content/tips";
import { INSIDE, PLACES } from "../../src/tour/places";
import { alongPath, beatsOf, nextStop, pointAt, readTour, signature, START, startSpot, stepGuide, stepTour, stopsLeft, walkLine, type Tip, type Tour, type TourState } from "../../src/tour/tourMath";

const json = <T>(name: string): T => JSON.parse(readFileSync(new URL(`../../public/world/${name}`, import.meta.url), "utf8")) as T;
const at = { x: 0, z: 0, yaw: 0 };
const TINY: Tour = {
  id: "day", title: "T", guide: "G", intro: [], ending: { ask: "?", body: "." },
  stops: [
    { id: "a", place: "A", at, walk: [], say: ["one", "two"], tips: ["t1"] },
    { id: "b", place: "B", at, walk: [], say: ["pick"], tips: [], ask: { prompt: "?", choices: [{ id: "x", label: "X" }, { id: "y", label: "Y" }] } },
    { id: "x", place: "X", at, only: "x", walk: [], say: ["x"], tips: ["t2"] },
    { id: "y", place: "Y", at, only: "y", walk: [], say: ["y"], tips: ["t3"] },
    { id: "c", place: "C", at, walk: [], say: ["end"], tips: [] },
  ],
};
const run = (s: TourState, ...types: ("next" | "arrive" | "skip" | `pick:${string}`)[]): TourState =>
  types.reduce((state, t) => stepTour(TINY, state, t.startsWith("pick:") ? { type: "pick", id: t.slice(5) } : { type: t as "next" }), s);

describe("the tour's steps", () => {
  it("reads through a stop and walks to the next", () => {
    const there = run(START, "next", "arrive");
    expect(there).toMatchObject({ phase: "stop", stop: 0, beat: 0, seen: [] });
    expect(run(there, "next", "next")).toMatchObject({ beat: 2, seen: ["t1"] });
    expect(run(there, "next", "next", "next")).toMatchObject({ phase: "walk", stop: 1 });
  });

  it("goes only to the stop that was picked, then on to the end", () => {
    const asked = run(START, "next", "arrive", "skip", "arrive", "next");
    expect(stopsLeft(TINY, asked)).toBe(2);
    expect(run(asked, "next")).toBe(asked); // a choice needs an answer
    const y = run(asked, "pick:y");
    expect(TINY.stops[y.stop]!.id).toBe("y");
    expect(run(y, "arrive", "next", "next", "arrive", "next")).toMatchObject({ phase: "end", picks: ["y"], seen: ["t3"] });
    expect(nextStop(TINY, 1, ["x"])).toBe(2);
  });

  it("can be skipped from start to finish", () => {
    let s = run(START, "next");
    for (let i = 0; i < 30 && s.phase !== "end"; i++) s = run(s, "skip");
    expect(s.phase).toBe("end");
  });

  it("starts again on the way to the stop it was left at, and from the start when the save makes no sense", () => {
    expect(readTour(TINY, { phase: "stop", stop: 3, beat: 1, picks: ["y"], seen: ["t1", 5] })).toEqual({ phase: "walk", stop: 3, beat: 0, picks: ["y"], seen: ["t1"] });
    for (const bad of [null, "x", { phase: "walk", stop: 99 }, { phase: "walk", stop: 2, picks: [] }, { phase: "end", stop: 4 }]) expect(readTour(TINY, bad)).toEqual(START);
    expect(startSpot(TINY, START)).toBe(TINY.stops[0]!.at);
  });
});

describe("the guide", () => {
  const P = CONFIG.tour, path = [[0, 0], [0, 100], [50, 100]] as const;
  it("leads, waits for a player who falls behind or wanders off, and goes on when they are back", () => {
    let g = { s: 0, waiting: false };
    for (let i = 0; i < 100; i++) g = stepGuide(g, 150, { s: 0, off: 0 }, 0.1, P);
    expect(g).toEqual({ s: P.leadM, waiting: false });
    const lost = stepGuide(g, 150, { s: 0, off: P.waitM + 5 }, 0.1, P);
    expect(lost).toEqual({ s: P.leadM, waiting: true });
    expect(stepGuide(lost, 150, { s: 0, off: P.backM + 1 }, 0.1, P).waiting).toBe(true);
    expect(stepGuide(lost, 150, { s: 2, off: 0 }, 0.1, P).waiting).toBe(false);
    expect(stepGuide({ s: 149, waiting: false }, 150, { s: 148, off: 0 }, 10, P).s).toBe(150);
  });

  it("knows where it is on the path", () => {
    expect(pointAt(path, 120)).toMatchObject({ x: 20, z: 100 });
    expect(alongPath(path, { x: 3, z: 40 })).toEqual({ s: 40, off: 3 });
    expect([0, 0.4, 0.99, 2].map((k) => walkLine(["a", "b", "c"], k))).toEqual(["a", "b", "c", "c"]);
    expect(walkLine([], 0.5)).toBeNull();
  });
});

describe("the tours", () => {
  const buildings = json<{ footprint: [number, number][] }[]>("buildings.json"), ways = json<RouteWay[]>("paths.json");
  const inRing = (x: number, z: number, r: readonly (readonly [number, number])[]): boolean => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i]!, [d, e] = r[j]!; if ((b > z) !== (e > z) && x < ((d - a) * (z - b)) / (e - b) + a) c = !c; }
    return c;
  };

  it("stop outdoors, at places joined by walkways", () => {
    for (const [name, p] of Object.entries(PLACES)) expect(buildings.some((b) => inRing(p.x, p.z, b.footprint)), name).toBe(false);
    const R = CONFIG.ui.route, graph = buildRouteGraph(ways, R.kinds, R.joinM);
    for (const tour of TOURS) for (const [i, stop] of tour.stops.entries()) {
      const before = tour.stops.slice(0, i).filter((s) => !s.only || s.only === stop.only).at(-1);
      if (!before || (before.at.x === stop.at.x && before.at.z === stop.at.z)) continue;
      const way = findRoute(graph, [before.at.x, before.at.z], [stop.at.x, stop.at.z], R.snapM);
      expect(way.routed, `${tour.id}: ${before.id} to ${stop.id}`).toBe(true);
      expect(polylineLength(way.points)).toBeLessThan(1500);
    }
  });

  it("only go into buildings that have an inside", () => {
    for (const id of Object.values(INSIDE)) expect(INTERIOR_PLANS.some((p) => p.buildingId === id)).toBe(true);
  });

  it("have a tip or a choice at every stop, all of them known", () => {
    const known = new Set<string>(TIPS.map((t) => t.id));
    for (const tour of TOURS) for (const stop of tour.stops) {
      expect(stop.tips.length + (stop.ask ? 1 : 0), stop.id).toBeGreaterThan(0);
      for (const id of stop.tips) expect(known.has(id), id).toBe(true);
      expect(beatsOf(stop).length).toBeGreaterThan(1);
      if (stop.only) expect(tour.stops.some((s) => s.ask?.choices.some((c) => c.id === stop.only))).toBe(true);
    }
  });

  it("never pass off our own words as a student's", () => {
    const signed: readonly Tip[] = TIPS;
    for (const tip of signed.filter((t) => t.signed || t.agreed)) {
      expect(isReal(tip), `${tip.id} needs a signature and a second student`).toBe(true);
      expect(tip.text.length).toBeLessThanOrEqual(240);
      expect(signature(tip.signed!)).toMatch(/\d{4}$/);
    }
    const drafts = signed.some((t) => !isReal(t));
    for (const tour of TOURS) if (drafts) expect(isDraft(tour)).toBe(true);
  });

  it("show the unanswered questions of the interview as placeholders", () => {
    const day = TOURS.find((t) => t.id === "day")!, words = day.stops.flatMap((s) => [...s.walk, ...s.say]).join("\n");
    for (const { ask, line } of Object.values(MY_DAY)) expect(words).toContain(line || `${PLACEHOLDER} ${ask}`);
  });

  it("carry a draft notice on their page until every tip is real, and none after", () => {
    const page = readFileSync(new URL("../../tour/index.html", import.meta.url), "utf8");
    expect(page.includes("data-draft")).toBe(TOURS.some(isDraft));
    for (const tour of TOURS) expect(page).toContain(`/?tour=${tour.id}`);
    expect(page).toContain("Unofficial");
  });

  it("open from their links only", () => {
    expect(tourFor(new URLSearchParams("tour=week"))?.id).toBe("week");
    for (const q of ["", "tour=", "tour=x", "tour"]) expect(tourFor(new URLSearchParams(q))).toBeNull();
  });
});
