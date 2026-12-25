import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { buckPose, fallFrame } from "../../src/player/bullPose";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import type { Walker } from "../../src/player/walker";
import type { FurnitureSeat } from "../../src/props/furnitureSeats";
import { BullGame } from "../../src/systems/bullGame";
import { Furniture } from "../../src/systems/furniture";
import { buildHonkyTonk } from "../../src/world/honkyTonkInterior";
import { buildLuckyClub } from "../../src/world/luckyClubInterior";

vi.mock("../../src/ui/bullMeter", () => ({ BullMeter: class { update() {} remove() {} } }));

it.each([["Kevin", buildHonkyTonk], ["Sir Loin", buildLuckyClub]] as const)("rides %s from the ring, falls, retries and bails", (name, build) => {
  const engine = new NullEngine(), scene = new Scene(engine), events = new EventBus();
  const score = vi.fn();
  events.on("toast", score);
  let seats = build().seats!;
  const seat = seats.find(s => s.ride)!;
  expect(seat.ride?.name).toBe(name);
  expect(seat.playerOnly).toBe(true);
  let key = "KeyE";
  const input = { pressed: (code: string) => code === key, held: (code: string) => code === key } as Input;
  const player = {
    setBullPose: vi.fn(), canSit: true, sitting: null as FurnitureSeat | null, body: { position: Vector3.Zero() },
    pose: { x: seat.x, y: seat.y, z: seat.z - 2.6, yaw: 0 },
    sit(s: FurnitureSeat) { this.sitting = s; },
    stand() { this.sitting = null; },
  };
  const walker = player as unknown as Walker;
  const furniture = new Furniture(scene, input, events, walker, () => seats, () => false);
  const game = new BullGame(scene, events, input, walker, () => seats, () => false);
  const frame = () => { furniture.update(); game.update(1 / 60); };
  try {
    frame();
    expect(player.sitting).toBe(seat);
    expect(scene.getMeshByName(name)?.getTotalVertices()).toBeGreaterThan(100);
    expect(player.body.position.y).toBeGreaterThan(seat.y + 1);
    key = "KeyD";
    for (let i = 0; i < 90; i++) frame();
    expect(player.sitting).toBe(seat);
    for (let i = 0; i < 150 && Math.abs(player.setBullPose.mock.lastCall?.[1].tilt) < 1; i++) frame();
    expect(player.setBullPose.mock.lastCall?.[1].tilt).toBeLessThanOrEqual(-1);
    for (let i = 0; i < 42; i++) frame();
    expect(player.sitting).toBe(seat);
    expect(score).not.toHaveBeenCalled();
    const at = player.body.position;
    expect(Math.hypot(at.x - seat.x, at.z - seat.z)).toBeCloseTo(CONFIG.luckyClub.show.ride.fall.sideM);
    expect(at.y - seat.y).toBeLessThan(CONFIG.student.height / 2);
    for (let i = 0; i < 35; i++) frame();
    expect(player.sitting).toBeNull();
    expect(score).toHaveBeenCalledOnce();
    key = "KeyE"; frame();
    expect(player.sitting).toBe(seat);
    key = "Space"; frame();
    expect(player.sitting).toBeNull();
    expect(score).toHaveBeenCalledOnce();
    seats = []; frame();
    expect(scene.getMeshByName(name)).toBeNull();
  } finally { game.dispose(); scene.dispose(); engine.dispose(); }
});

it.each([-1, 1])("keeps the hip path continuous and lands on the lost side %i", side => {
  const b = CONFIG.luckyClub.show.ride;
  const pose = buckPose(side, -side * b.tilt, 0.2, false);
  const frame = (time: number) => fallFrame(time, 1.6, pose.tilt, pose.pitch, false);
  expect(frame(0).hip).toBeCloseTo(1.6);
  expect(frame(0).pose).toEqual(pose);
  expect(frame(0.1).hip).toBeGreaterThan(1.6);
  const impact = frame(b.fall.flight);
  expect(impact.side).toBe(side * b.fall.sideM);
  expect(impact.hip).toBeCloseTo(b.fall.matHip);
  expect(impact.pose.tilt).toBeCloseTo(-side * b.fall.roll);
  expect(impact.done).toBe(false);
  expect(frame(b.fall.flight + b.fall.settle).done).toBe(true);
});
