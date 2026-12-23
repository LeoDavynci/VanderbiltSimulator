import test from "node:test";
import assert from "node:assert/strict";
import { HOME, MAX_ZOOM, pan, playerColor, zoom } from "../src/mapview";

test("map zoom keeps the cursor point, stays bounded, and players differ in color", () => {
  const z = zoom(HOME, 2, 0, 0);
  assert.equal((0 - z.x) / z.w, (0 - HOME.x) / HOME.w);
  assert.equal(zoom(HOME, 1000).w, HOME.w / MAX_ZOOM);
  assert.deepEqual(zoom(z, 0.001), HOME);
  assert.deepEqual(pan(HOME, 500, -500), HOME);
  assert.equal(new Set([1, 2, 3, 4, 5, 6].map((id) => playerColor("lobby", id))).size, 6);
});
