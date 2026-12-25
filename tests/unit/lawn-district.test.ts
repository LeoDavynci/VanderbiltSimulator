import type { Scene } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import type { Walker } from "../../src/player/walker";
import { LawnGames } from "../../src/systems/lawnGames";

it("drops the lawn shortcut and its hint downtown, then restores both on campus", () => {
  const position = { x: 0, z: 0 }, pressed = vi.fn(() => false);
  const walker = { body: { position }, pose: position } as unknown as Walker;
  const lawn = new LawnGames({} as Scene, new EventBus(), { pressed } as unknown as Input, walker, {
    playing: () => true, heightAt: () => 0, hour: () => 12, allowed: () => true, busyLawn: () => null,
    sky: () => ({ kind: "clear", rain: 0, snow: 0, cover: 0 }),
  });
  expect(lawn.state).toBe("off");
  position.x = 2250;
  lawn.update(1 / 60);
  expect(lawn.state).toBeUndefined();
  expect(pressed).not.toHaveBeenCalled();
  position.x = 0;
  lawn.update(1 / 60);
  expect(lawn.state).toBe("off");
  expect(pressed).toHaveBeenCalledOnce();
});
