import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseStatusFile } from "../../shared/buildingStatus";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { REVIEWED_FITS } from "../../shared/reviewedFits";
import { interiorBuildingIds } from "../../src/systems/buildingAccess";
import { VIEWS } from "../../tests/e2e/views";
import { fitKind, readBuildingData, resolveBuilding, slugify, windowCosts, windowInventory } from "./windowReport";

interface ReferencePair { ref?: string; view?: string; view2?: string; note?: string }

const statusRoot = "docs/building-status";
const reportRoot = "docs/fit-reports";
const referenceRoot = "data/reference";
const files = (dir: string): string[] => existsSync(dir) ? readdirSync(dir).sort() : [];
const json = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

function inventory(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? entry.name.toLowerCase() === "old" ? [] : inventory(path) : [path];
  }).sort() : [];
}

export function missingReferenceAngles(images: string[]): string[] {
  const available = new Set(images.filter((image) => !/(?:^|[\\/])old[\\/]/i.test(image))
    .map((image) => basename(image).toLowerCase().replace(/\.[^.]+$/, "")));
  return ["ge-ne", "ge-se", "ge-sw", "ge-nw", "ge-top", "ge-u0", "ge-u1", "ge-w0", "ge-w1", "sv-north", "sv-east", "sv-south", "sv-west"]
    .filter((angle) => !available.has(angle));
}

export function isInteriorReference(file: string): boolean {
  return /(?:^|[\\/])interiors?[\\/]/i.test(file)
    || /interior|floor[-_ ]?plan/i.test(basename(file));
}

function reportIssues(path: string): string[] {
  const issues: string[] = [];
  let relevant = false;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (/^#{1,6} /.test(line)) relevant = /ranked fixes|issues|still open|weak angles|remaining|defects/i.test(line);
    else if (relevant && /^(?:[-*]|\d+\.) /.test(line)) issues.push(line);
  }
  return issues;
}

export function inspectBuilding(query: string) {
  const data = readBuildingData();
  const status = files(statusRoot).filter((file) => file.endsWith(".json")).flatMap((file) => {
    const path = join(statusRoot, file);
    const { places, date } = parseStatusFile(basename(file, ".json"), json(path));
    return places.map((place) => ({ ...place, date, path, slug: basename(file, ".json"), single: places.length === 1 && place.buildings.length === 1 }));
  });
  const ids = new Set([...data.buildings.map(({ id }) => id), ...data.specs.map(({ id }) => id),
    ...Object.keys(REVIEWED_FITS), ...interiorBuildingIds, ...INTERIOR_PLANS.map(({ buildingId }) => buildingId),
    ...status.flatMap(({ buildings }) => buildings)]);
  const names = new Map<string, Set<string>>([...ids].map((id) => [id, new Set()]));
  for (const entry of [...data.specs, ...data.buildings]) if (entry.name) names.get(entry.id)!.add(entry.name);
  for (const place of status) for (const id of place.buildings) {
    names.get(id)!.add(place.name);
    if (place.single) names.get(id)!.add(place.slug);
  }
  for (const plan of INTERIOR_PLANS) names.get(plan.buildingId)!.add(plan.slug);
  for (const { id, recipe } of data.specs) if (recipe) names.get(id)!.add(recipe);
  const { id, names: aliases } = resolveBuilding([...names].map(([id, names]) => ({ id, names: [...names] })), query);
  const spec = data.specs.find((entry) => entry.id === id);
  const footprint = data.buildings.find((entry) => entry.id === id);
  const statusEntries = status.filter(({ buildings }) => buildings.includes(id));
  const plans = INTERIOR_PLANS.filter(({ buildingId }) => buildingId === id);
  const handwritten = interiorBuildingIds.has(id) && plans.length === 0;
  const interiorSources = plans.length ? inventory("shared/interiors").filter((file) => file.endsWith(".ts")
    && readFileSync(file, "utf8").includes(JSON.stringify(id))) : [];
  const interiors = handwritten ? [{ type: "handwritten" as const, source: "src/systems/buildingAccess.ts" }]
    : plans.map(({ slug, floors, entranceNames }) => ({ type: "plan" as const, slug, floors: floors.length, entranceNames }));
  const slugs = new Set([...aliases.map(slugify), ...statusEntries.map(({ slug }) => slug), ...(spec?.recipe ? [slugify(spec.recipe)] : [])]);
  const references = [...slugs].map((slug) => join(referenceRoot, slug)).filter(existsSync).map((path) => {
    const assets = inventory(path);
    const images = assets.filter((file) => /\.(png|jpe?g|webp|avif|tiff?)$/i.test(file));
    const pairs = assets.filter((file) => /^pairs.*\.json$/.test(basename(file))).flatMap((file) =>
      json<ReferencePair[]>(file).map((pair) => ({ ...pair, file,
        referenceExists: pair.ref ? existsSync(resolve(dirname(file), pair.ref)) : undefined,
        cameraExists: pair.view ? VIEWS.some(({ name }) => name === pair.view) : undefined,
        secondCameraExists: pair.view2 ? VIEWS.some(({ name }) => name === pair.view2) : undefined })));
    return { path, assets, available: images, pairs };
  });
  const pairedViews = new Set(references.flatMap(({ pairs }) => pairs.flatMap(({ view, view2 }) => [view, view2])));
  const cameras = VIEWS.filter(({ name }) => pairedViews.has(name) || [...slugs].some((slug) => name.startsWith(`fit-${slug}-`)));
  const reports = [...slugs].flatMap((slug) => [`${slug}.md`, `${slug}-interior.md`]).map((file) => join(reportRoot, file)).filter(existsSync)
    .map((path) => ({ path, issues: reportIssues(path) }));
  const fit = fitKind(id, spec);
  const landmark = aliases.map((name) => LANDMARKS[name]).find(Boolean);
  const sourceConfigs = files("shared").filter((file) => /fit.*\.ts$/i.test(file)).filter((file) => {
    const stem = basename(file, ".ts").replace(/^fit/i, "").replace(/fit$/i, "");
    return [...slugs].some((slug) => slug.replaceAll("-", "") === stem.toLowerCase())
      || readFileSync(join("shared", file), "utf8").split(/[^a-z0-9/#]+/i).includes(id);
  }).map((file) => join("shared", file));
  if (landmark || spec?.source === "landmark") sourceConfigs.push("shared/buildingSpecs.ts");
  if (fit === "reviewed LiDAR fit") sourceConfigs.push("shared/reviewedFits.ts");
  if (interiors.length) sourceConfigs.push("src/systems/buildingAccess.ts");
  if (plans.length) sourceConfigs.push("shared/interiors/index.ts", ...interiorSources);
  const windows = spec && windowInventory(spec);
  const cost = footprint && spec && windowCosts(id, data);
  return { id, name: spec?.name ?? footprint?.name ?? aliases[0], aliases, slugs: [...slugs], sourceConfigs,
    exterior: { fit, footprint: footprint && { height: footprint.height, vertices: footprint.footprint.length },
      specSource: spec?.source, recipe: spec?.recipe, family: spec?.family,
      volumes: spec?.massing?.volumes.length ?? 0, modeledWindows: spec?.massing?.modeledWindows ?? false },
    interiors,
    status: statusEntries, reports,
    references: references.map(({ available, ...reference }) => ({ ...reference, missingStandardAngles: missingReferenceAngles(available) })),
    missingReferenceAngles: missingReferenceAngles(references.flatMap(({ available }) => available)), cameras, windows, cost,
    recommendedSkills: [fit === "footprint shell" || fit === "automatic LiDAR fit" ? "building-fit" : "building-refine",
      ...(fit !== "automatic LiDAR fit" && windows && (windows.painted.length || windows.placed.length || windows.slabGlazing) ? ["new-windows"] : []),
      ...(interiors.length || references.some(({ assets }) => assets.some(isInteriorReference)) ? ["interior-fit"] : [])],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const query = process.argv.slice(2).join(" ");
    if (!query.trim()) throw new Error("Usage: tsx tools/validate/building.ts <name, slug or OSM id>");
    console.log(JSON.stringify(inspectBuilding(query), null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
