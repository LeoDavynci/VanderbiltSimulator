// One launch for the entire selection, including matched facade views at day and night.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { comparison, dropBatch, OUT, selectViews } from "./renderBatch";
import { VIEWS, type View } from "./views";

const [slug, stage, ...args] = process.argv.slice(2);
if (!slug || !/^[a-z0-9-]+$/.test(slug) || !stage || !["before", "after", "review"].includes(stage))
  throw new Error("usage: fitRender.ts <slug> before|after|review [ne top ...] [--windows] [--views=file.json] [--overlay]");
const windows = args.includes("--windows");
const group = windows ? slug + "-windows" : slug;
dropBatch(group + "-views"); // screenshots.ts names its batch after the views file
for (const arg of args) if (arg.startsWith("--") && !["--windows", "--overlay"].includes(arg) && !/^--views=.+/.test(arg))
  throw new Error("Unknown render option: " + arg);
const custom = args.find(a => a.startsWith("--views="))?.slice(8);
const views: View[] = custom ? JSON.parse(readFileSync(custom, "utf8")) : VIEWS;
const selected = selectViews(views, slug, args.filter(a => !a.startsWith("--")), windows);
const names = selected.map(v => v.name);
const file = `${OUT}/${group}-views.json`;
const baseline = `${OUT}/${group}-baseline.json`;
if (stage === "after") {
  const before = JSON.parse(readFileSync(baseline, "utf8")) as View[];
  for (const view of selected) if (JSON.stringify(view) !== JSON.stringify(before.find(v => v.name === view.name)))
    throw new Error(`Missing or changed baseline camera ${view.name}. Capture before editing.`);
}
mkdirSync(OUT, { recursive: true });
writeFileSync(file, JSON.stringify(selected));
const run = (script: string, ...args: string[]): void => {
  execFileSync(process.execPath, ["--import", "tsx", `tests/e2e/${script}.ts`, ...args], { stdio: "inherit" });
};
let pairs: {view: string; ref?: string; note?: string}[] = names.map(view => ({ view }));
const folder = resolve("data/reference", slug);
if (stage === "review" && existsSync(folder + "/pairs.json")) {
  const refs = JSON.parse(readFileSync(folder + "/pairs.json", "utf8")) as {view?: string; ref?: string; camera?: View; note?: string}[];
  for (const pair of pairs) {
    const source = refs.find(p => p.view === pair.view);
    if (source?.ref) {
      const current = selected.find(v => v.name === pair.view);
      if (source.camera && JSON.stringify(current) !== JSON.stringify(source.camera))
        throw new Error("Camera changed since reference capture: " + pair.view);
      pair.ref = resolve(folder, source.ref);
      if (!existsSync(pair.ref)) throw new Error("Missing reference: " + pair.ref);
      pair.note = source.camera ? source.note : "VERIFY ALIGNMENT " + (source.note ?? "");
    } else console.warn("No reference for", pair.view);
  }
}
run("screenshots", "--clean", "--views=" + file);
if (stage !== "review") {
  pairs = comparison(group, names, stage);
  if (stage === "before") writeFileSync(baseline, JSON.stringify(selected));
}
const pairFile = `${OUT}/${group}-${stage}.json`;
writeFileSync(pairFile, JSON.stringify(pairs));
run("sheet", group + "-" + stage, pairFile, ...args.filter(a => a === "--overlay"), ...(stage === "after" ? ["--diff"] : []));
