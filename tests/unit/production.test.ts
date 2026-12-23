import { expect, it } from "vitest";
import { productionGame } from "../../shared/production";
import { defaultSave } from "../../src/core/save";
import { EventBus } from "../../src/core/events";
import { StatsTracker } from "../../src/systems/stats";
import { ResumePoint } from "../../src/systems/resumePoint";

const site = "https://game.example.org";
it("requires a production build and deployment for gameplay reporting", () => {
  expect(productionGame(true, "production", site)).toBe(true);
  expect(productionGame(true, "", site, site)).toBe(true);
  expect(productionGame(true, "", site)).toBe(false);
  expect(productionGame(false, "production", site, site)).toBe(false);
  expect(productionGame(true, "preview", site, site)).toBe(false);
  expect(productionGame(true, "development", site)).toBe(false);
  expect(productionGame(true, "production", site, "https://other.example.org")).toBe(false);
  for (const origin of ["http://localhost:5173", "https://127.0.0.1:4173", "https://[::1]", "https://dev.localhost", "null"])
    expect(productionGame(true, "production", origin)).toBe(false);
});

it("keeps development playtime and resume position on the device", async () => {
  const save = defaultSave(), spot = { x: 12, y: 2, z: 4 };
  const tracker = new StatsTracker(save, null, () => {}, () => true, () => spot,
    () => ({ swinging: false, driving: false, own: true, speed: 0, height: 0 }), () => {}, new EventBus());
  const resume = new ResumePoint(save, null, () => {}, () => true, () => spot);
  tracker.update(10);
  resume.update(10);
  await Promise.all([tracker.flush(), resume.flush()]);
  expect(save.timePlayedSec).toBe(10);
  expect(save.position).toEqual(spot);
  expect(tracker.state).toBe("local");
});
