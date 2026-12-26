// npx tsx tests/e2e/featheringillWalk.ts
// Exercise actual player movement, collision, E interaction and room changes using local sockets.
import assert from "node:assert/strict";
import { gridPoint } from "../../shared/grid";
import { toUw } from "../../shared/interiorPlan";
import { FEATHERINGILL_INTERIOR as plan } from "../../shared/interiors/featheringill";
import { CONFIG } from "../../src/core/config";
import type { Walker } from "../../src/player/walker";
import type { RoomDoor } from "../../src/world/interiorParts";
import type { Scene } from "@babylonjs/core";
import { openGame } from "./openGame";

type Hooks = {
  walker: Walker;
  game: { scene: Scene };
  net: { join(room: string): void; room: string | null };
  buildingAccess: {
    preload(id: string): Promise<boolean>;
    visit(id: string): void;
    room: { hinged: { door: RoomDoor; angle: number }[] };
    prompt: string;
    leave(): void;
  };
};

const { page, close, errors } = await openGame();
try {
  page.setDefaultTimeout(8000);
  await page.routeWebSocket("**/ws?room=featheringill-hall*", (socket) => socket.onMessage(() => {}));
  const measured = await page.evaluate(async ({ id, lobby }) => {
    const { walker, net, buildingAccess } = window as unknown as Hooks;
    net.join(lobby);
    await buildingAccess.preload(id);
    buildingAccess.visit(id);
    const radii = walker.body.ellipsoid;
    return { room: net.room, width: 2 * radii.x, height: 2 * radii.y };
  }, { id: plan.buildingId, lobby: CONFIG.net.lobby });
  assert.equal(measured.room, plan.networkRoom);
  assert.equal(measured.height, CONFIG.student.height);
  assert.equal(measured.width, 2 * CONFIG.student.radius);

  async function place(x: number, z: number, height = 0, turn = 0) {
    const [east, north] = gridPoint(plan.grid, ...toUw(plan.frame, [x, z]));
    await page.evaluate(({ east, north, y, yaw }) => {
      (window as unknown as Hooks).walker.placeAt(east, y, north, yaw);
    }, { east, north, y: plan.elevation + height, yaw: plan.grid * Math.PI / 180 + turn });
  }

  for (const [x, z, name, turn] of [
    [484.5, 737, "134", 0], [578.5, 737, "134", 0],
    [452, 739, "132", -Math.PI / 2], [742, 741, "136", -Math.PI / 2],
    [742, 625, "138", -Math.PI / 2], [742, 643, "138", -Math.PI / 2],
    [401, 755, "office", 0],
  ] as const) {
    await place(x, z, name === "office" ? 4.25 : 0, turn);
    await page.waitForFunction((name) => (window as unknown as Hooks).buildingAccess.prompt === "Open " + name, name);
    // Several classroom doors have the same label. Track the one at this approach.
    const index = await page.evaluate((name) => {
      const { walker, buildingAccess } = window as unknown as Hooks;
      return buildingAccess.room.hinged.findIndex(({ door }) =>
        door.name === name && Math.hypot(walker.pose.x - door.x, walker.pose.y - door.y, walker.pose.z - door.z) < 1.3);
    }, name);
    assert.ok(index >= 0, name);
    // Hold forward long enough to walk through an unblocked doorway.
    await page.keyboard.down("w");
    await page.waitForTimeout(1050);
    await page.keyboard.up("w");
    const distance = await page.evaluate((index) => {
      const { walker, buildingAccess } = window as unknown as Hooks;
      const d = buildingAccess.room.hinged[index]!.door;
      return (walker.pose.z - d.z) * d.tx - (walker.pose.x - d.x) * d.tz;
    }, index);
    assert.ok(distance < 0 && distance > -0.6, name + " should stop the player at the closed leaf");
    await page.keyboard.press("e");
    await page.waitForFunction((index) => {
      const { buildingAccess } = window as unknown as Hooks;
      return buildingAccess.room.hinged[index]?.angle === 1;
    }, index);
    await page.keyboard.down("w");
    try {
      await page.waitForFunction((index) => {
        const { walker, buildingAccess } = window as unknown as Hooks;
        const d = buildingAccess.room.hinged[index]!.door;
        return (walker.pose.z - d.z) * d.tx - (walker.pose.x - d.x) * d.tz > 1.35;
      }, index);
    } finally {
      await page.keyboard.up("w");
    }
    await page.keyboard.press("e");
    await page.waitForFunction((index) => {
      const { buildingAccess } = window as unknown as Hooks;
      return buildingAccess.room.hinged[index]?.angle === 0;
    }, index);
    console.log(name, "opened, walked through, closed");
  }
  for (const [x, z] of [[603, 790], [495, 606], [631, 680], [621, 574]] as const) {
    await place(x, z);
    await page.waitForFunction(() => (window as unknown as Hooks).walker.canSit);
    await page.keyboard.press("e");
    await page.waitForFunction(() => !!(window as unknown as Hooks).walker.sitting);
    await page.keyboard.press("e");
    await page.waitForFunction(() => !(window as unknown as Hooks).walker.sitting);
  }
  const result = await page.evaluate(() => {
    const { game, net, buildingAccess } = window as unknown as Hooks;
    const active = game.scene.getActiveMeshes();
    const outside = active.data.slice(0, active.length).filter((m) => /treeL|paths_|buildings_|terrain/i.test(m.name));
    buildingAccess.leave();
    return { outside: outside.length, room: net.room };
  });
  assert.deepEqual(result, { outside: 0, room: CONFIG.net.lobby });
  assert.deepEqual(errors, []);
  console.log("Four seating checks passed, outdoor meshes culled, lobby restored", measured);
} finally {
  await close();
}
