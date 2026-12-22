import { expect, it } from "vitest";
import { crashedLastTime, resetGraphics } from "../../src/core/crashGuard";
import { defaultSave } from "../../src/core/save";

function visit(store: Map<string, string>) {
  const page = Object.assign(new EventTarget(), { hidden: false }), win = new EventTarget();
  const crashed = crashedLastTime({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v); }, removeItem: (k) => { store.delete(k); } },
    page as unknown as Document, win as unknown as Window);
  return { crashed, close: () => win.dispatchEvent(new Event("pagehide")), hide: () => { page.hidden = true; page.dispatchEvent(new Event("visibilitychange")); } };
}

it("reports a crash only when the last visit died on screen", () => {
  const store = new Map<string, string>();
  const first = visit(store);
  expect(first.crashed).toBe(false);
  first.close();
  const second = visit(store);
  expect(second.crashed).toBe(false);
  second.hide(); // a phone may throw away a hidden tab at any time
  expect(visit(store).crashed).toBe(false);
  expect(visit(store).crashed).toBe(true);
});

it("drops only the graphics choices", () => {
  const { settings } = defaultSave();
  expect(resetGraphics(settings)).toBe(false);
  Object.assign(settings, { quality: "high", renderDistance: 3, resolution: 1, volume: 0.2 });
  expect(resetGraphics(settings)).toBe(true);
  expect(settings).toEqual({ ...defaultSave().settings, volume: 0.2 });
});
