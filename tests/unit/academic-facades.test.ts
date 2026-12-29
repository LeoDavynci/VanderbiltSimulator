import { describe, expect, it } from "vitest";
import { specFor } from "../../shared/buildingSpecs";
import { CALHOUN } from "../../shared/fitCalhoun";
import { FURMAN } from "../../shared/fitFurman";
import { FURMAN_INTERIOR } from "../../shared/interiors/furman";
import { gridPoint } from "../../shared/grid";
import { toUw } from "../../shared/interiorPlan";
import { captureWindowSnapshot } from "../../tools/validate/windowReport";

describe("Calhoun and Furman exterior openings", () => {
  for (const [name, id, massing] of [
    ["Calhoun Hall", "way/261715433", CALHOUN],
    ["Furman Hall", "way/261715434", FURMAN],
  ] as const) {
    it(`${name} keeps all fitted openings clear of doors, returns and each other`, () => {
      const spec = specFor({ id, name, area: 900, lat: 36.143, lon: -86.805 });
      const volume = massing.volumes[0]!;
      const footprint = [volume.u[0], volume.u[1]].flatMap((u, i) =>
        (i ? [...volume.w].reverse() : volume.w).map(w => gridPoint(massing.grid, u, w)));
      const building = { id, name, footprint, height: volume.eave };
      const snapshot = captureWindowSnapshot(id, { buildings: [building], specs: [spec] }, undefined, { heightAt: () => 0 });
      expect(snapshot.rejections).toEqual({});
      expect(snapshot.windows).toHaveLength(massing.featureWindows!.length);
      expect(snapshot.doors).toHaveLength(massing.doors!.length);
    });
  }

  it("follows the six triplets on each side of Furman's three teaching levels", () => {
    for (const [index, floor] of FURMAN_INTERIOR.floors.slice(1, 4).entries()) {
      const frame = floor.frame ?? FURMAN_INTERIOR.frame;
      const sides = floor.walls.filter(w => w.dir === "y");
      // A partition ending at a mullion splits a triplet in the interior plan.
      for (const flip of [true, false]) {
        const at = (flip ? Math.min : Math.max)(...sides.map(w => w.at));
        const panes = sides.filter(w => w.at === at).flatMap(w => w.openings ?? [])
          .filter(o => o.kind === "window" || o.kind === "exteriorWindow").sort((a, b) => a.a - b.a);
        const groups: { a: number; b: number }[] = [];
        for (const { a, b } of panes) {
          const last = groups.at(-1);
          if (last && a - last.b < 0.5 * frame.pxPerM) last.b = b;
          else groups.push({ a, b });
        }
        expect(groups).toHaveLength(6);
        const stacks = FURMAN.featureWindows!.filter(w => w.axis === "u" && w.columns === 3 && w.flip === flip && w.y > 2);
        const row = [...new Set(stacks.map(w => w.y))].sort((a, b) => a - b)[index];
        const lights = stacks.filter(w => w.y === row);
        expect(lights).toHaveLength(6);
        for (const { a, b } of groups) {
          const [, station] = toUw(frame, [at, (a + b) / 2]);
          expect(lights.some(l => Math.abs(l.w - station) < 0.35)).toBe(true);
        }
      }
    }
  });
});
