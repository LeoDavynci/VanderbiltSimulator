// Starts a new building fit: writes the current massing (reviewed draft or lidar) into shared/fit<Name>.ts,
// points the LANDMARKS entry at it, adds the standard views (capture.ts photographs the real building from them) and prints the capture command.
// Run: npx tsx tests/e2e/scaffold.ts <slug> "<Building Name>" [osmId]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { BuildingSpec, Massing } from "../../shared/buildingSpecs";

const SPECS = "shared/buildingSpecs.ts", VIEWS = "tests/e2e/views.ts";

export function codeNames(name: string): { pascal: string; constant: string } {
  const words = name.normalize("NFKD").replace(/['’̀-ͯ]/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!words.length) throw new Error(`no usable letters in "${name}"`);
  const pascal = words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join("");
  const constant = words.join("_").toUpperCase();
  return /^\d/.test(pascal) ? { pascal: `B${pascal}`, constant: `B_${constant}` } : { pascal, constant };
}

/** Centre, longest side (at least 30 m) and top eave of a massing, in its grid frame. */
export function spotOf({ grid, volumes }: Massing): { grid: number; u: number; w: number; reach: number; height: number } {
  if (!volumes.length) throw new Error("massing has no volumes");
  const us = volumes.flatMap((v) => v.u), ws = volumes.flatMap((v) => v.w);
  const [u0, u1, w0, w1] = [Math.min(...us), Math.max(...us), Math.min(...ws), Math.max(...ws)];
  const round = (n: number) => Math.round(n * 10) / 10;
  return { grid, u: round((u0 + u1) / 2), w: round((w0 + w1) / 2), reach: Math.round(Math.max(u1 - u0, w1 - w0, 30)), height: Math.max(...volumes.map((v) => v.eave)) };
}

export function massingSource(constant: string, id: string, massing: Massing): string {
  const { volumes, ...rest } = massing;
  const fields = Object.entries(rest).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},\n`).join("");
  const rows = volumes.map((v) => `    ${JSON.stringify(v)},\n`).join("");
  return `import type { Massing } from "./buildingSpecs";\n\n// Starter massing for ${id}, not fitted yet: replace with the fitted model.\n`
    + `export const ${constant}: Massing = {\n${fields}  volumes: [\n${rows}  ],\n};\n`;
}

const addImport = (source: string, line: string): string => {
  const imports = [...source.matchAll(/^import .*;.*$/gm)];
  const last = imports.at(-1);
  if (!last) throw new Error("no import line to follow");
  const end = last.index + last[0].length;
  return `${source.slice(0, end)}\n${line}${source.slice(end)}`;
};

type Current = Pick<BuildingSpec, "family" | "levels" | "roof" | "wall" | "parapet" | "parts">;

/** buildingSpecs.ts with the building's LANDMARKS entry (added if missing) using the new massing. */
export function addLandmark(source: string, name: string, slug: string, constant: string, module: string, spec: Current): string {
  const start = source.indexOf("export const LANDMARKS");
  const end = start < 0 ? -1 : source.indexOf("\n};", start);
  if (end < 0) throw new Error("LANDMARKS block not found");
  let block = source.slice(start, end);
  const key = JSON.stringify(name);
  const line = block.split("\n").find((l) => l.startsWith(`  ${key}:`));
  if (line) {
    if (/\bmassing:/.test(line)) throw new Error(`${name} already has a massing: edit that file instead`);
    const entry = /^(.*?) \},(\s*\/\/.*)?$/.exec(line);
    if (!entry) throw new Error(`cannot edit the ${name} entry by script: add massing by hand`);
    let body = entry[1]!.replace(/needsPhoto: true/, "needsPhoto: false");
    if (!body.includes("needsPhoto:")) body += ", needsPhoto: false";
    block = block.replace(line, () => `${body}, massing: ${constant} },${entry[2] ?? ""}`);
  } else {
    const { family, levels, roof, wall, parapet, parts } = spec;
    block += `\n  ${key}: { family: ${JSON.stringify(family)}, recipe: ${JSON.stringify(slug)}, levels: ${levels}, roof: ${JSON.stringify(roof)}, `
      + `wall: ${JSON.stringify(wall)}, parapet: ${parapet}, parts: ${JSON.stringify(parts)}, confidence: "medium", needsPhoto: false, massing: ${constant} },`;
  }
  return addImport(source.slice(0, start) + block + source.slice(end), `import { ${constant} } from "./${module}";`);
}

export function viewsSource(slug: string, constant: string, spot: ReturnType<typeof spotOf>): string {
  const { grid, u, w, reach, height } = spot;
  return `import { fitViews } from "./fitViews";\nimport type { View } from "./views";\n\n`
    + `// Add two photo matches with streetView("${slug}", 1 | 2, "<Street View address>") or photoView from ./fitViews.\n`
    + `export const ${constant}_VIEWS: View[] = [\n  ...fitViews("${slug}", { grid: ${grid}, u: ${u}, w: ${w}, reach: ${reach}, height: ${height} }),\n];\n`;
}

export function addViews(source: string, constant: string, module: string): string {
  const open = "export const VIEWS: View[] = [";
  if (!source.includes(open)) throw new Error("VIEWS array not found");
  return addImport(source.replace(open, () => `${open}\n  ...${constant}_VIEWS,`), `import { ${constant}_VIEWS } from "./${module}";`);
}

function main(): void {
  const [slug, name, idArg] = process.argv.slice(2);
  if (!slug || !/^[a-z0-9-]+$/.test(slug) || !name) throw new Error('usage: scaffold.ts <slug> "<Building Name>" [osmId]');
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as BuildingSpec[];
  const found = specs.filter((s) => (idArg ? s.id === idArg : s.name === name));
  if (found.length !== 1) throw new Error(`${found.length} buildings match "${name}"${found.length ? `, pass an id: ${found.map((s) => s.id).join(" ")}` : ", check public/world/building-specs.json"}`);
  const spec = found[0]!;
  if (spec.massing && !spec.lidarMassing) throw new Error(`${name} is already hand fitted: edit its massing instead`);
  const lidarFile = "public/world/lidar-massing.json";
  const lidar = existsSync(lidarFile) ? (JSON.parse(readFileSync(lidarFile, "utf8")) as Record<string, { massing: Massing }>)[spec.id]?.massing : undefined;
  const massing = spec.massing ?? (lidar && { ...lidar, volumes: lidar.volumes.map((v) => v.roof === "gable" ? { ...v, smoothRoof: true } : v) });
  if (!massing) throw new Error(`no lidar massing for ${spec.id}: write shared/fit file by hand`);

  const { pascal, constant } = codeNames(name);
  const fitFile = `shared/fit${pascal}.ts`, viewsFile = `tests/e2e/views${pascal}.ts`;
  for (const file of [fitFile, viewsFile]) if (existsSync(file)) throw new Error(`${file} already exists`);
  const spot = spotOf(massing);
  // Build every edit before writing, so a refusal leaves the tree untouched.
  const writes: [string, string][] = [
    [SPECS, addLandmark(readFileSync(SPECS, "utf8"), name, slug, constant, `fit${pascal}`, spec)],
    [VIEWS, addViews(readFileSync(VIEWS, "utf8"), constant, `views${pascal}`)],
    [fitFile, massingSource(constant, spec.id, massing)],
    [viewsFile, viewsSource(slug, constant, spot)],
  ];
  for (const [file, text] of writes) {
    writeFileSync(file, text);
    console.log("wrote", file);
  }
  console.log(`next: npx tsx tests/e2e/capture.ts ${slug}`);
}

if (process.argv[1]?.endsWith("scaffold.ts")) main();
