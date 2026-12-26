// Contact sheets for building-fit: each reference photo next to its matching clean render, two pairs per
// image, so a builder or validator reads a few sheets instead of dozens of full-size files. 2576 wide is the most Claude reads
// without shrinking it.
// Run: npx tsx tests/e2e/sheet.ts <slug> [pairs.json]
// pairs.json (default data/reference/<slug>/pairs.json): [{ "ref": "ge-ne.png", "view": "fit-<slug>-ne", "note": "..." }]
// ref is relative to the pairs file. Leave out ref or view for an image with no partner, or give view2
// to put a second render in the reference column.
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { basename, dirname, extname, resolve } from "node:path";
import { requireCurrent } from "./renderBatch";
import { overlayRows } from "./overlay";
import { checkRenderer, launchBrowser } from "./browser";

interface Pair { ref?: string; view?: string; view2?: string; note?: string }

const [slug, pairsArg] = process.argv.slice(2).filter(a => !a.startsWith("--"));
if (!slug || !/^[\w.-]+$/.test(slug)) throw new Error("usage: sheet.ts <slug> [pairs.json]");
const pairsFile = resolve(pairsArg ?? `data/reference/${slug}/pairs.json`);
const pairs = JSON.parse(readFileSync(pairsFile, "utf8")) as Pair[];
const OUT = resolve("tests/e2e/out");
if (!pairs.length) throw new Error("Empty contact sheet");
requireCurrent(pairs.flatMap(p => [p.view, p.view2].filter((v): v is string => !!v)));
const PER_SHEET = 2;
let missing = 0;

const cell = (file: string | undefined, label: string): string => {
  label = label.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  if (!file) return `<figure></figure>`;
  if (!existsSync(file)) { missing++; console.warn("missing", file); return `<figure><figcaption>MISSING ${label}</figcaption></figure>`; }
  const type = extname(file).slice(1).replace("jpg", "jpeg");
  const time = statSync(file).mtime.toISOString().slice(11, 16);
  return `<figure><figcaption>${label} (${time} UTC)</figcaption><img src="data:image/${type};base64,${readFileSync(file).toString("base64")}"></figure>`;
};

// Drop old sheets so a shorter run cannot leave stale ones behind.
for (const f of existsSync(OUT) ? readdirSync(OUT) : []) if (f.startsWith(`sheet-${slug}-`) && /^\d+\.png$/.test(f.slice(slug.length + 7))) rmSync(`${OUT}/${f}`);

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 2576, height: 400 } });
  await checkRenderer(page);
  await page.evaluate("window.__name = f => f");
  for (let i = 0; i < pairs.length; i += PER_SHEET) {
    const rows = pairs.slice(i, i + PER_SHEET).map((p) =>
      (p.view2 ? cell(`${OUT}/${p.view2}-clean.png`, `RENDER ${p.view2}`) : cell(p.ref && resolve(dirname(pairsFile), p.ref), `REFERENCE ${basename(p.ref ?? "")} ${p.note ?? ""}`))
      + cell(p.view && `${OUT}/${p.view}-clean.png`, `RENDER ${p.view ?? ""}`)).join("");
    await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:1288px 1288px;background:#222;color:#ff0;font:14px sans-serif}
      figure{margin:0;padding:2px}img{width:1284px;height:704px;object-fit:contain;display:block}</style>${rows}`, { waitUntil: "load" });
    if (process.argv.includes("--overlay") || process.argv.includes("--diff")) {
      const differences = await page.evaluate(overlayRows, process.argv.includes("--overlay"));
      if (process.argv.includes("--diff")) for (const line of differences) console.log(line);
    }
    const file = `${OUT}/sheet-${slug}-${i / PER_SHEET + 1}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log("wrote", file);
  }
} finally {
  await browser.close();
}
process.exit(missing ? 1 : 0);
