import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { View } from "./views";

export const OUT = resolve("tests/e2e/out");
export const imagePath = (name: string): string => `${OUT}/${name}-clean.png`;

/** One capture run. `pid` is there while it runs. A picture has no time until the whole run has succeeded. */
interface Batch { pid?: number; pictures: Record<string, number | null> }
const manifest = (key: string): string => `${OUT}/batch-${key}.json`;
const written = (name: string): number | undefined => statSync(imagePath(name), { throwIfNoEntry: false })?.mtimeMs;

/** One that another run just removed, or that cannot be read, counts as absent. */
function read(key: string): Batch | undefined {
  try { return JSON.parse(readFileSync(manifest(key), "utf8")) as Batch; } catch { return undefined; }
}
const keys = (): string[] => (existsSync(OUT) ? readdirSync(OUT) : []).flatMap(file => /^batch-(.+)\.json$/.exec(file)?.[1] ?? []);

// Other runs read the folder at any moment, so a manifest appears whole or not at all.
function save(key: string, batch: Batch): void {
  const temporary = `${manifest(key)}.${process.pid}`;
  writeFileSync(temporary, JSON.stringify(batch));
  renameSync(temporary, manifest(key));
}

function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM"; }
}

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

/** Forget a batch, so its pictures no longer count as current. Refuses while another process is still capturing it. */
export function dropBatch(key: string): void {
  const pid = read(key)?.pid;
  if (pid && pid !== process.pid && alive(pid))
    throw new Error(`Process ${pid} is already capturing ${key}. Wait for it, or delete ${manifest(key)} if that process is something else.`);
  rmSync(manifest(key), { force: true });
}

/**
 * Invalidate every batch this run will overwrite, before opening Chromium, so a failed retry leaves nothing looking current.
 * Batches of other buildings stay valid.
 */
export function beginBatch(key: string, names: string[] = []): void {
  if (!/^[\w.-]+$/.test(key)) throw new Error(`Invalid batch name: ${key}`);
  mkdirSync(OUT, { recursive: true });
  for (const other of keys()) {
    const pictures = read(other)?.pictures ?? {};
    if (other === key || names.some(name => Object.hasOwn(pictures, name))) dropBatch(other);
  }
  save(key, { pid: process.pid, pictures: Object.fromEntries(names.map(name => [name, null])) });
}

export function finishBatch(key: string, names: string[]): void {
  checkNames(names);
  if (read(key)?.pid !== process.pid) throw new Error(`Another run replaced batch ${key}. Capture it again.`);
  save(key, { pictures: Object.fromEntries(names.map(name => [name, statSync(imagePath(name)).mtimeMs])) });
}

export function requireCurrent(names: string[]): void {
  if (!names.length) return;
  const all = keys().flatMap(key => read(key) ?? []);
  const current = (batch: Batch, name: string): boolean => Object.hasOwn(batch.pictures, name) && batch.pictures[name] === written(name);
  if (all.some(batch => names.every(name => current(batch, name)))) return;
  const stale = names.find(name => !all.some(batch => current(batch, name))) ?? names.join(", ");
  throw new Error(`Stale render: ${stale}. Render all selected views together before making sheets.`);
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
