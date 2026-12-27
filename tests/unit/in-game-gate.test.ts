import { NullEngine, Scene } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import type { Walker } from "../../src/player/walker";
import type { FurnitureSeat } from "../../src/props/furnitureSeats";
import type { AmbientLife } from "../../src/systems/ambientLife";
import { FeedSquirrel } from "../../src/systems/feedSquirrel";
import { Furniture } from "../../src/systems/furniture";

it("offers no squirrel and no seat during a game, leaves E alone, and brings both back after", () => {
  const engine = new NullEngine(), scene = new Scene(engine), events = new EventBus();
  try {
    let playing = false;
    const pressed = vi.fn(() => false), input = { pressed } as unknown as Input;
    const walker = { inGame: () => playing, canSit: true, sitting: null, indoors: false, pose: { x: 0, y: 0, z: 0, yaw: 0 }, pointer: { x: 0, y: 1.6, z: -1, dx: 0, dy: -0.77, dz: 0.64, skip: 0 } } as unknown as Walker;
    const seat = { x: 0, y: 0, z: 0, yaw: 0, height: 0.45, kind: "bench" } as FurnitureSeat;
    const shown = { feed: "", seat: "" };
    events.on("feedPrompt", ({ text }) => { shown.feed = text; });
    events.on("furniturePrompt", ({ text }) => { shown.seat = text; });
    const feed = new FeedSquirrel(scene, events, input, walker, { feed: null, feedable: () => 0 } as unknown as AmbientLife, () => 0);
    let seats: FurnitureSeat[] = [];
    const furniture = new Furniture(scene, input, events, walker, () => seats, () => false);
    const frame = (): void => { furniture.update(); feed.update(1 / 60); };

    frame();
    expect(shown).toEqual({ feed: "Feed the squirrel", seat: "" });
    seats = [seat];
    frame(); frame(); // a seat in reach wins over the squirrel
    expect(shown).toEqual({ feed: "", seat: "Sit on bench" });

    playing = true;
    pressed.mockClear();
    frame(); frame();
    expect(shown).toEqual({ feed: "", seat: "" });
    expect(pressed).not.toHaveBeenCalled();

    playing = false;
    seats = [];
    frame();
    expect(shown.feed).toBe("Feed the squirrel");
  } finally { scene.dispose(); engine.dispose(); }
});
