// J and Right Shift stand in for the left mouse button (src/core/shiftClick.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installShiftClick } from "../../src/core/shiftClick";
import { CONFIG } from "../../src/core/config";

type Key = { code: string; repeat?: boolean; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; target?: unknown };
const on: Record<string, ((e: Key) => void)[]> = {};
let sent: string[] = [], locked: unknown = null;
const canvas = { dispatchEvent: (e: { type: string }) => { sent.push(e.type); return true; } };
const send = (type: string, e: Key): void => on[type]?.forEach((f) => f(e));
class FakeEvent { constructor(public type: string) {} }
class Field {}

beforeEach(() => {
  for (const k of Object.keys(on)) delete on[k];
  sent = []; locked = canvas;
  vi.stubGlobal("window", { addEventListener: (type: string, f: (e: Key) => void) => { (on[type] ??= []).push(f); } });
  vi.stubGlobal("document", { get pointerLockElement() { return locked; }, elementFromPoint: () => canvas });
  for (const name of ["PointerEvent", "MouseEvent"]) vi.stubGlobal(name, FakeEvent);
  for (const name of ["HTMLTextAreaElement", "HTMLInputElement"]) vi.stubGlobal(name, Field);
  installShiftClick();
});
afterEach(() => vi.unstubAllGlobals());

describe("keys that click", () => {
  it.each(["KeyJ", "ShiftRight"])("%s holds the button down until it is let go", (code) => {
    send("keydown", { code });
    send("keydown", { code, repeat: true });
    expect(sent).toEqual(["pointerdown", "mousedown"]);
    send("keyup", { code });
    expect(sent).toEqual(["pointerdown", "mousedown", "pointerup", "mouseup", "click"]);
  });
  it("lets go only with the key that pressed", () => {
    send("keydown", { code: "KeyJ" }); send("keydown", { code: "ShiftRight" }); send("keyup", { code: "ShiftRight" });
    expect(sent).toEqual(["pointerdown", "mousedown"]);
  });
  it("leaves J alone in menus, while typing and in browser shortcuts", () => {
    send("keydown", { code: "KeyJ", ctrlKey: true }); send("keydown", { code: "KeyJ", metaKey: true });
    locked = null;
    send("keydown", { code: "KeyJ" });
    expect(sent).toEqual([]);
  });
  it("keeps tag on O and nothing else on J", () => {
    expect(CONFIG.tag.inviteKey).toBe("KeyO");
    expect(CONFIG.lawnGames.key).not.toBe("KeyJ");
  });
});
