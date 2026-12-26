import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { BuildingSpec, Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { layoutInterior, type InteriorPlan, type UwRect } from "../../shared/interiorPlan";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { featureWindowFace } from "../../src/world/buildingCollegiate";
import { PLAN_DIMS } from "../../src/world/planInterior";

const SEARCH_M = 1;
const PARALLEL = Math.cos(10 * Math.PI / 180);

export function checkWindowAccuracy(plan: InteriorPlan, mass: Massing | undefined, datumM?: number) {
  if (datumM !== undefined && !Number.isFinite(datumM)) throw new Error("Expected a finite vertical datum in meters");
  const { floors, problems } = layoutInterior(plan, PLAN_DIMS);
  // Exterior base plus datumM corresponds to interior floor y=0.
  const levels = floors.map((floor) => ({ id: floor.id, bottomM: floor.y, topM: floor.y + floor.height }));
  const interior = floors.map((floor) => {
    const panes = floor.trim.filter((pane) => pane.surface === "exteriorWindow");
    const project = ({ u, w, y, h }: UwRect & { y: number; h: number }, source: "opening" | "fixture") => {
      const du = u[1] - u[0], dw = w[1] - w[0];
      const [x, z] = gridPoint(plan.grid, (u[0] + u[1]) / 2, (w[0] + w[1]) / 2);
      const normal = du > dw ? gridPoint(plan.grid, 0, 1) : gridPoint(plan.grid, 1, 0);
      return { floor: floor.id, source, x, z, normal, sillM: floor.y + y, headM: floor.y + y + h, widthM: Math.max(du, dw) };
    };
    const fixtures = panes.filter(({ u, w, h }) => {
      const du = u[1] - u[0], dw = w[1] - w[0];
      return Math.min(du, dw) <= 0.3 && Math.max(du, dw) >= 2 * Math.min(du, dw) && h >= 0.2;
    });
    const windows = [
      ...floor.pieces.filter((piece) => piece.kind === "exteriorWindow").map((piece) => project(piece, "opening")),
      ...fixtures.map((pane) => project(pane, "fixture")),
    ];
    return { windows, excludedFixtures: panes.length - fixtures.length };
  });
  const exterior = !mass ? [] : (mass.featureWindows ?? []).map((window, i) => {
    const face = featureWindowFace(mass.grid, window, 0);
    const floor = datumM === undefined ? undefined : levels.find(({ bottomM, topM }) => face.y - datumM >= bottomM && face.y - datumM < topM)?.id;
    return { ...face, number: i + 1, floor };
  });
  const limitation = !exterior.length ? "No fitted feature windows in generated exterior data"
    : !interior.some(({ windows }) => windows.length) ? "No eligible explicit exterior glazing in the interior plan"
    : datumM === undefined ? "A vertical datum is required to compare window levels" : undefined;
  const observations = interior.map(({ windows, excludedFixtures }, i) => {
    const level = levels[i]!;
    const features = exterior.filter((f) => f.floor === level.id);
    const candidates = limitation || datumM === undefined ? [] : windows.map((pane) => features.flatMap((f) => {
      const dx = pane.x - f.x, dz = pane.z - f.z;
      if (Math.hypot(dx, dz) > SEARCH_M || Math.abs(pane.normal[0] * f.nx + pane.normal[1] * f.nz) < PARALLEL) return [];
      const sill = pane.sillM + datumM, head = pane.headM + datumM;
      return [{ number: f.number, planeGapM: Math.abs(dx * f.nx + dz * f.nz), alongGapM: Math.abs(dx * f.nz - dz * f.nx),
        sillDeltaM: sill - f.y, headDeltaM: head - f.y - f.height,
        verticalOverlapM: Math.max(0, Math.min(head, f.y + f.height) - Math.max(sill, f.y)),
        widthDeltaM: pane.widthM - f.width }];
    }));
    const claims = new Map<number, number>();
    for (const list of candidates) {
      for (const { number } of list) claims.set(number, 1 + (claims.get(number) ?? 0));
    }
    return { ...level, interiorGlazing: windows.length, excludedFixtures, exteriorFeaturesBySill: datumM === undefined ? undefined : features.length,
      windows: limitation ? undefined : windows.map(({ normal: _normal, ...pane }, j) => {
        const choices = candidates[j]!;
        const only = choices.length === 1 ? choices[0] : undefined;
        if (only && claims.get(only.number) === 1) return { ...pane, result: "pair" as const, pair: only };
        if (choices.length) return { ...pane, result: "ambiguous" as const, candidates: choices.map(({ number }) => number) };
        return { ...pane, result: "no nearby same-level candidate" as const };
      }),
    };
  });
  return { slug: plan.slug, buildingId: plan.buildingId, datumM, limitation, layoutProblems: problems,
    exteriorFeatureCount: exterior.length,
    exteriorSillsOutsidePlanLevels: datumM === undefined ? undefined : exterior.filter((f) => !f.floor).map((f) => f.number),
    levels: observations };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const query = args.find((arg) => !arg.startsWith("--"));
  const rawDatum = args.find((arg) => arg.startsWith("--datum-m="))?.slice("--datum-m=".length);
  const plans = INTERIOR_PLANS.filter((plan) => !query || query === plan.slug || query === plan.buildingId);
  if (!plans.length || args.length !== Number(query !== undefined) + Number(rawDatum !== undefined)
    || (rawDatum !== undefined && (plans.length !== 1 || !rawDatum.trim() || !Number.isFinite(Number(rawDatum))))) {
    console.error("Usage: npx tsx tools/ready/accuracy.ts [exact interior slug or building id] [--datum-m=2.05]");
    process.exitCode = 1;
  } else {
    const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as BuildingSpec[];
    const fits = new Map(specs.map((spec) => [spec.id, spec.massing]));
    const reports = plans.map((plan) => checkWindowAccuracy(plan, fits.get(plan.buildingId), rawDatum === undefined ? undefined : Number(rawDatum)));
    console.log(JSON.stringify(reports, null, 2));
  }
}
