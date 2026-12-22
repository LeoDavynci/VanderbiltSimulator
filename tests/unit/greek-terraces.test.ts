import { configuredHoles, holeAt } from "../../src/world/terrainHoles";
import { GREEK_WEST } from "../../shared/offcampus/greek-west";
import { expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { GREEK_MID } from "../../shared/offcampus/greek-mid";
import { GREEK_NORTH } from "../../shared/offcampus/greek-north";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";

for (const [id, fit, entrances] of [
  ["way/544597218", GREEK_WEST["way/544597218"]!, 3],
  ["way/544597246", GREEK_NORTH["way/544597246"]!, 4],
  ["way/856050857", GREEK_MID["way/856050857"]!, 4],
  ["way/544597216", GREEK_MID["way/544597216"]!, 4],
  ["way/544597215", GREEK_MID["way/544597215"]!, 5],
  ["way/544597251", GREEK_WEST["way/544597251"]!, 3],
  ["way/544597220", GREEK_WEST["way/544597220"]!, 4],
  ["way/544597222", GREEK_WEST["way/544597222"]!, 3],
  ["way/544597224", GREEK_MID["way/544597224"]!, 2],
] as const) {
  it(
    id +
      " connects every exterior sill to its terrace and keeps stair steps walkable",
    () => {
      const massing = fit.massing!;
      const at = (u: number, w: number) => gridPoint(massing.grid, u, w);
      const { u, w } = massing.volumes[0]!;
      const walk = buildingWalkSurfaces(
        [
          {
            id,
            height: 8,
            footprint: [
              at(u[0], w[0]),
              at(u[1], w[0]),
              at(u[1], w[1]),
              at(u[0], w[1]),
            ],
          },
        ],
        new Map([
          [
            id,
            {
              id,
              massing,
              wall: fit.wall!,
              floorHeight: fit.floorHeight!,
              roof: fit.roof!,
              trim: fit.trim!,
            },
          ],
        ]),
        () => 0,
      );
      if (id === "way/544597218") {
        // Follow both ATO ramp runs, including the level turnaround.
        const path = [
          [-470, -22.08],
          [-463, -22.08],
          [-463, -23.88],
          [-470, -23.88],
        ] as const;
        let last = 1.27;
        for (let i = 1; i < path.length; i++) {
          const [u, w] = path[i - 1]!;
          const [a, b] = path[i]!;
          for (let j = 0; j <= 80; j++) {
            const y = walk(
              ...at(u + ((a - u) * j) / 80, w + ((b - w) * j) / 80),
            );
            expect(Math.abs(y - last)).toBeLessThan(0.01);
            last = y;
          }
        }
        expect(last).toBeCloseTo(1.58);
      }
      if (id === "way/544597220") {
        // Phi Delt: the porch passes the projecting bays before meeting the side ramp.
        const entry = massing.doors!.find((d) => d.axis === "u" && d.flip)!;
        const bay = massing.volumes.find((v) => v.outline && v.u[0] < entry.u)!;
        expect(entry.u - bay.u[0]).toBeGreaterThan(1);
        const ramp = massing.ramps!.find(r => r.axis === "w" && r.rails && r.y[0] === entry.y)!;
        const u = (ramp.u[0] + ramp.u[1]) / 2;
        expect(ramp.u[1] - ramp.u[0]).toBeCloseTo(1.8);
        expect(ramp.u[1]).toBeLessThan(bay.u[0]);
        expect(u).toBeLessThan(bay.u[0] - 0.4);
        for (let w = entry.w; w < 32.9; w += 0.1)
          expect(walk(...at(u, w))).toBeCloseTo(entry.y);
      }
      if (id === "way/544597224") {
        // Both curved paths and the approach meet a single, level landing.
        for (const u of [-406.35, -406, -405.5, -405, -404.65])
          expect(walk(...at(u, 55.16))).toBeCloseTo(1.64);
        for (const w of [54.5, 55.95, 55.97])
          expect(walk(...at(-405.5, w))).toBeCloseTo(1.64);
        // Follow the low court past the tables and along the side of ZTA.
        const holes = configuredHoles();
        for (let w = 32.07; w < 53.9; w += 0.2) {
          const p = at(-397.44, w);
          expect(holeAt(holes, ...p)).not.toBeNull();
          expect(walk(...p)).toBeCloseTo(-0.19);
        }
        for (const table of massing.patioTables!) {
          const p = at(table.u, table.w);
          expect(walk(...p)).toBeCloseTo(table.y);
          expect(Boolean(holeAt(holes, ...p))).toBe(table.y < 0);
        }
      }
      if (id === "way/856050857") {
        // ZTA: descend beside the planting bed, then turn across the patio.
        let last = walk(...at(-382.9, 65));
        expect(last).toBeCloseTo(1.65, 1);
        for (let w = 64.95; w >= 55.6; w -= 0.05) {
          const y = walk(...at(-382.9, w));
          expect(Math.abs(y - last)).toBeLessThan(0.2);
          last = y;
        }
        for (let u = -382.9; u >= -388.9; u -= 0.1)
          expect(walk(...at(u, 55.6))).toBeCloseTo(0.19);
      }
      if (id === "way/544597251") {
        // SAE gate, dance floor and low stage form a continuous walking route.
        let last = walk(...at(-540.55, -31));
        for (let w = -30.9; w < -19.9; w += 0.1) {
          const y = walk(...at(-540.55, w));
          expect(Math.abs(y - last)).toBeLessThan(0.2);
          last = y;
        }
        expect(last).toBeCloseTo(0.755);
      }
      expect(massing.doors).toHaveLength(entrances);
      for (const d of massing.doors!) {
        const step = d.flip ? -0.35 : 0.35;
        expect(
          walk(
            ...at(
              d.u + (d.axis === "u" ? step : 0),
              d.w + (d.axis === "w" ? step : 0),
            ),
          ),
        ).toBeCloseTo(d.y);
      }
      for (const s of massing.stairs!) {
        let last = s.y0! + s.rise!;
        for (
          let i = 0.05;
          i < s.landing! + (s.risers! - 1) * s.tread!;
          i += 0.08
        ) {
          const d = s.flip ? -i : i;
          const h = walk(
            ...(s.axis === "w" ? at(s.u, s.w + d) : at(s.u + d, s.w)),
          );
          expect(Math.abs(h - last)).toBeLessThan(0.2);
          last = h;
        }
        expect(last).toBeCloseTo(s.y0! + s.rise! / s.risers!);
      }
    },
  );
}
