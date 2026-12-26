import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { View } from "./views";

export const OUT = resolve("tests/e2e/out");
export const imagePath = (name: string): string => `${OUT}/${name}-clean.png`;
const manifest = `${OUT}/clean-run.json`;

export function checkNames(names: string[]): void {
  if (!names.length) throw new Error("No matching views. Check the slug and camera names.");
  if (new Set(names).size !== names.length) throw new Error("Duplicate camera names would overwrite a render");
  for (const name of names) if (!name || /[\\/]/.test(name)) throw new Error(`Invalid camera name: ${name}`);
}

export function selectViews(views: View[], slug: string, names: string[], windows: boolean): View[] {
  const prefix = `fit-${slug}-`;
  const requested = names.length ? names : windows ? ["u0", "u1", "w0", "w1"] : [];
  const selected = views.filter(v => v.name.startsWith(prefix) && (!requested.length || requested.includes(v.name.slice(prefix.length))));
  checkNames(selected.map(v => v.name));
  for (const name of requested) if (!selected.some(v => v.name === prefix + name)) throw new Error(`Missing camera ${prefix}${name}`);
  return windows ? selected.flatMap(v => [13, 21.5].map(hour => ({ ...v, hour, name: v.name + (hour === 13 ? "-day" : "-night") }))) : selected;
}

// Invalidate the previous batch before opening Chromium, including on a failed retry.
export function beginBatch(): void {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(manifest, "{}");
}

export function finishBatch(names: string[]): void {
  checkNames(names);
  writeFileSync(manifest, JSON.stringify(Object.fromEntries(names.map(name => [name, statSync(imagePath(name)).mtimeMs]))));
}

export function requireCurrent(names: string[]): void {
  if (!names.length) return;
  const current: Record<string, number> = JSON.parse(readFileSync(manifest, "utf8"));
  for (const name of names) if (!Object.hasOwn(current, name) || statSync(imagePath(name)).mtimeMs !== current[name])
    throw new Error(`Stale render: ${name}. Render all selected views together before making sheets.`);
}

export function comparison(group: string, names: string[], stage: string | undefined) {
  if (!/^[\w.-]+$/.test(group) || group === "." || group === "..") throw new Error("Invalid baseline group");
  const folder = `${OUT}/before/${group}`;
  if (stage === "before") {
    mkdirSync(folder, { recursive: true });
    for (const name of names) copyFileSync(imagePath(name), `${folder}/${name}.png`);
  }
  return names.map(view => ({ view, ref: stage === "after" ? `${folder}/${view}.png` : undefined }));
}
