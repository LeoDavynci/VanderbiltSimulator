import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { toLatLon } from "../../shared/coords";
import { missingStreets, type PathOut } from "../../tools/build/paths";

const way = (id: number, highway: string, xs: number[]): Parameters<typeof missingStreets>[0][number] => ({ type: "way", id, tags: { highway, name: "S" }, geometry: xs.map((x) => toLatLon({ x, z: 0 })) });

it("adds only streets the map lacks, cut one step past the edge of the ground", () => {
  const got = missingStreets([way(1, "primary", [0, 10]), way(2, "service", [0, 10]), way(3, "residential", [-30, -20, -10, 0, 10]), way(4, "primary", [-30, -20])], new Set(["way/1"]), (x) => x > -15);
  expect(got.map((p) => p.id)).toEqual(["way/3"]);
  expect(got[0]!.points.map(([x]) => Math.round(x))).toEqual([-20, -10, 0, 10]);
});
it("leaves no hole in West End Avenue between the corners on the map", () => {
  const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as PathOut[], ids = new Set(paths.map((p) => p.id));
  expect(ids.size).toBe(paths.length);
  for (const id of [1144702051, 1144702052, 1144702053, 1343946810, 1137586082]) expect(ids).toContain(`way/${id}`);
});
