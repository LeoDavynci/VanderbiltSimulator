// A milkshake at the counter of Cook Out, from the prompt to the last sip, with the menu's page and the people stubbed out.
import { NullEngine, Scene } from "@babylonjs/core";
import { afterEach, expect, it, vi } from "vitest";
import { gridPoint } from "../../shared/grid";
import { COOK_OUT_INTERIOR } from "../../shared/interiors/cookOut";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import type { Walker } from "../../src/player/walker";
import { DRINKS, hatchGap, MENUS } from "../../src/props/cafeOrderMath";
import { Cafe } from "../../src/systems/cafe";
import type { BuildingAccess } from "../../src/systems/buildingAccess";

vi.mock("../../src/npc/barks", () => ({ Barks: class { sayText() { return true; } update() {} dispose() {} } }));
vi.mock("../../src/ui/cafeMenu", () => ({
  menuKey: (i: number) => String((i + 1) % 10),
  CafeMenu: class { open = false; constructor(readonly title: string, readonly items: readonly number[]) {} show() { this.open = true; } hide() { this.open = false; } say() {} dispose() {} },
}));
afterEach(() => { vi.unstubAllGlobals(); });

const S = CONFIG.cookOutOrder, A = CONFIG.alumniInterior;

it("sells milkshakes at Cook Out only, each on a key of its own", () => {
  expect(MENUS.cookOut.length).toBeGreaterThan(1);
  expect([...MENUS.alumni, ...MENUS.cookOut].sort((a, b) => a - b)).toEqual(DRINKS.map((_, i) => i));
  for (const m of Object.values(MENUS)) expect(m.length).toBeLessThanOrEqual(10);
});

it("has its counter where the building has one, with customers on one side and staff on the other", () => {
  const { uw: [u, w], pxPerM: cm } = COOK_OUT_INTERIOR.frame, { counter } = S, sides = [u - counter.u[1], u - counter.u[0]].map((v) => v * cm), across = counter.w.map((v) => (v - w) * cm);
  const top = COOK_OUT_INTERIOR.floors[0]!.fixtures!.some((f) => Math.abs(f.y + f.h - S.sill) < 0.01 && [...across, ...sides].every((v, i) => Math.abs(v - f.rect[i]!) < 2));
  expect(top).toBe(true);
  expect(hatchGap(S.counter, S.orderAt[0], S.orderAt[1])).toBeLessThan(A.cafeOrder.reach);
  for (const { at } of [S.till, S.machine, S.window]) expect(at[1]).toBeGreaterThan(S.counter.w[1]);
});

it("takes an order, makes it, and hands over something to drink", () => {
  const page = Object.assign(new EventTarget(), {});
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", { body: { classList: { toggle() {} } } });
  const stand = (u: number, w: number): { x: number; y: number; z: number } => { const [x, z] = gridPoint(COOK_OUT_INTERIOR.grid, u, w); return { x, y: COOK_OUT_INTERIOR.elevation, z }; };
  const taps = new Set<string>(), pose = stand(S.orderAt[0], S.orderAt[1]), held: (number | null)[] = [], drunk: number[] = [], events = new EventBus();
  let cash = 20, prompt = "", building: string | null = COOK_OUT_INTERIOR.buildingId;
  events.on("cafePrompt", ({ text }) => { prompt = text; });
  const walker = { pose, sitting: null as object | null, talkingTo: null, inGame: () => false, enabled: true, clickEats: true, sipping: false, sip: () => true, hold: (i: number | null) => { held.push(i); }, drive: null, gaze: null };
  const cafe = new Cafe(new Scene(new NullEngine()), events, { active: true, pressed: (k: string) => taps.delete(k), setEnabled() {} } as unknown as Input, walker as unknown as Walker,
    { get currentBuilding() { return building; }, hatchOpen: null, openHatch() {}, swingDoor() {} } as unknown as BuildingAccess, () => "Sam",
    { get balance() { return cash; }, spend: (n) => { cash -= n; return true; } }, { release() {}, capture() {} }, (i) => { drunk.push(i); });
  const run = (sec: number): void => { for (let i = 0; i < sec * 30; i++) cafe.update(1 / 30); };
  const key = (code: string): void => { page.dispatchEvent(Object.assign(new Event("keydown", { cancelable: true }), { code })); };

  walker.sitting = {}; // still in the booth
  run(0.1);
  expect(prompt).toBe("");
  walker.sitting = null;
  run(0.1);
  expect(prompt).toBe("Order a milkshake");
  taps.add("KeyE");
  run(0.1);
  key("Digit2");
  const item = MENUS.cookOut[1]!;
  run(A.cafeOrder.makeSec + 0.2);
  expect(prompt).toBe(""); // it waits at the other end
  Object.assign(pose, stand(S.pickup[0], S.orderAt[1]));
  run(0.1);
  expect(prompt).toBe(`Grab the ${DRINKS[item]!.name}`);
  taps.add("KeyE");
  run(0.1);
  expect([held, cash]).toEqual([[item], 20 - DRINKS[item]!.price]);
  building = null; // it goes out of the door with us
  taps.add(A.cafeOrder.sipKey);
  run(0.1);
  expect(drunk).toEqual([item]);
  cafe.dispose();
});
