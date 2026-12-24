// Downloads the Hyper style's photo scans (Poly Haven, CC0) and packs each into three small WebP files under public/assets/surfaces:
// <name>_c color over its own average (0.5 = average), <name>_n normal x, normal y, roughness, and <name>_h ambient occlusion, height.
// Run: npx tsx tools/build/scans.ts [names]. The browser does the image work, so no image library is needed.
import { mkdirSync, writeFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { launchBrowser } from "../../tests/e2e/browser";

const OUT = "public/assets/surfaces", { scans, scanSize } = CONFIG.hyper, only = process.argv.slice(2);
type Files = Record<string, Record<string, { jpg?: { url: string } }>>;
const headers = { "User-Agent": "texture-fetch" };

async function image(url: string): Promise<string> {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return `data:image/jpeg;base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
}

mkdirSync(OUT, { recursive: true });
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.addInitScript("window.__name = (f) => f;");
  await page.goto("about:blank");
  await page.evaluate("window.__name = (f) => f;");
  const made = new Set<string>();
  for (const [name, { scan }] of Object.entries(scans)) {
    if (made.has(scan) || (only.length && !only.includes(name))) continue;
    made.add(scan);
    const files = await (await fetch(`https://api.polyhaven.com/files/${scan}`, { headers })).json() as Files;
    const get = (map: string): Promise<string> => {
      const url = files[map]?.["1k"]?.jpg?.url;
      if (!url) throw new Error(`${scan} has no ${map} map, only ${Object.keys(files).join(", ")}`);
      return image(url);
    };
    const maps = await Promise.all(["Diffuse", "nor_gl", "Rough", "AO", "Displacement"].map(get));
    const packed = await page.evaluate(async ({ maps, size }) => {
      const read = async (src: string): Promise<Uint8ClampedArray> => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = new OffscreenCanvas(size, size), x = c.getContext("2d")!;
        x.drawImage(img, 0, 0, size, size);
        return x.getImageData(0, 0, size, size).data;
      };
      const [color, normal, rough, ao, height] = await Promise.all(maps.map(read)) as [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray];
      const lin = (v: number): number => (v / 255) ** 2.2, mean = [0, 0, 0], n = size * size;
      let lo = 255, hi = 0;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) mean[k]! += lin(color[i * 4 + k]!) / n;
        lo = Math.min(lo, height[i * 4]!); hi = Math.max(hi, height[i * 4]!);
      }
      const pack = async (fill: (i: number) => [number, number, number], quality: number): Promise<string> => {
        const c = new OffscreenCanvas(size, size), x = c.getContext("2d")!, out = x.createImageData(size, size);
        for (let i = 0; i < n; i++) { const [r, g, b] = fill(i); out.data.set([r, g, b, 255], i * 4); }
        x.putImageData(out, 0, 0);
        const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality })).arrayBuffer());
        let s = "";
        for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return btoa(s);
      };
      return {
        c: await pack((i) => [0, 1, 2].map((k) => 255 * Math.min(1, 0.5 * Math.sqrt(lin(color[i * 4 + k]!) / mean[k]!))) as [number, number, number], 0.86),
        n: await pack((i) => [normal[i * 4]!, normal[i * 4 + 1]!, rough[i * 4]!], 0.9),
        h: await pack((i) => [ao[i * 4]!, 255 * (height[i * 4]! - lo) / Math.max(1, hi - lo), 0], 0.8),
      };
    }, { maps, size: scanSize });
    let kb = 0;
    for (const [kind, data] of Object.entries(packed)) {
      const bytes = Buffer.from(data, "base64");
      kb += bytes.length / 1024;
      writeFileSync(`${OUT}/${scan}_${kind}.webp`, bytes);
    }
    console.log(`${name} (${scan}) ${kb.toFixed(0)} KB`);
  }
} finally {
  await browser.close();
}
