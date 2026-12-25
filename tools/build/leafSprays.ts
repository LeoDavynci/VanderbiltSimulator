// Puts the Hyper style's leaf sprays together from photo scans of single leaves (ambientCG, CC0): every leaf is cut out of its scan, turned and laid along a twig.
// Writes public/assets/leaves/<kind>_c.webp (color, its average filled in around the leaves) and <kind>_n.webp (normal x, normal y, cutout), four sprays each with the twig at the
// bottom, and blades_c.webp: real grass blades straightened into columns, root at the bottom, color over its average (0.5).
// Run: ./node_modules/.bin/tsx tools/build/leafSprays.ts [kinds]. The browser does the image work, so no image library is needed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { launchBrowser } from "../../tests/e2e/browser";

const RAW = "data/raw/leaves", OUT = "public/assets/leaves", F = CONFIG.hyper.foliage, only = process.argv.slice(2);

async function scan(id: string): Promise<{ color: string; normal: string; opacity: string }> {
  const dir = `${RAW}/${id}`, zip = `${dir}/scan.zip`;
  mkdirSync(dir, { recursive: true });
  if (!existsSync(zip)) {
    const r = await fetch(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, { headers: { "User-Agent": "texture-fetch" } });
    if (!r.ok) throw new Error(`${id}: ${r.status}`);
    writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
  }
  execFileSync("unzip", ["-qo", zip, "*.jpg", "-d", dir]);
  const read = (map: string): string => `data:image/jpeg;base64,${readFileSync(`${dir}/${id}_1K-JPG_${map}.jpg`).toString("base64")}`;
  return { color: read("Color"), normal: read("NormalGL"), opacity: read("Opacity") };
}

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.goto("about:blank");
  await page.evaluate("window.__name = (f) => f;");
  mkdirSync(OUT, { recursive: true });
  // Shared by both jobs: reading pixels, finding the separate leaves on a scan, writing WebP.
  await page.evaluate(() => {
    const read = async (src: string): Promise<ImageData> => { const img = new Image(); img.src = src; await img.decode(); const c = new OffscreenCanvas(img.width, img.height), x = c.getContext("2d")!; x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
    const parts = (mask: ImageData, least: number): { x0: number; x1: number; y0: number; y1: number; n: number; id: number }[] & { own?: Int32Array } => {
      const { width: w, height: h, data } = mask, own = new Int32Array(w * h).fill(-1), found: { x0: number; x1: number; y0: number; y1: number; n: number; id: number }[] & { own?: Int32Array } = [];
      for (let s = 0, id = 0; s < w * h; s++) {
        if (own[s]! >= 0 || data[s * 4]! < 128) continue;
        const b = { x0: w, x1: 0, y0: h, y1: 0, n: 0, id: id++ }, stack = [s];
        own[s] = b.id;
        while (stack.length) {
          const p = stack.pop()!, x = p % w, y = (p / w) | 0;
          b.n++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = x + dx, ny = y + dy, q = ny * w + nx; if (nx >= 0 && nx < w && ny >= 0 && ny < h && own[q]! < 0 && data[q * 4]! >= 128) { own[q] = b.id; stack.push(q); } }
        }
        if (b.n > least * w * h) found.push(b);
      }
      found.own = own;
      return found;
    };
    const webp = async (data: Uint8ClampedArray, w: number, h: number, quality: number): Promise<string> => {
      const c = new OffscreenCanvas(w, h), x = c.getContext("2d")!; x.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
      const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality })).arrayBuffer());
      let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(s);
    };
    Object.assign(window, { read, parts, webp });
  });
  const save = (name: string, data: string): void => { const b = Buffer.from(data, "base64"); writeFileSync(`${OUT}/${name}.webp`, b); console.log(`${name} ${(b.length / 1024).toFixed(0)} KB`); };

  for (const [kind, look] of Object.entries(F.leaves)) {
    if (only.length && !only.includes(kind)) continue;
    const made = await page.evaluate(async ({ src, look, size, seed }) => {
      const { read, parts, webp } = window as unknown as { read(s: string): Promise<ImageData>; parts(m: ImageData, least: number): { x0: number; x1: number; y0: number; y1: number; n: number; id: number }[] & { own?: Int32Array }; webp(d: Uint8ClampedArray, w: number, h: number, q: number): Promise<string> };
      const [color, normal, mask] = await Promise.all([read(src.color), read(src.normal), read(src.opacity)]) as [ImageData, ImageData, ImageData];
      const w = mask.width, all = parts(mask, 0.006), leaves = all.filter((l) => !look.skip || l.n < look.skip * w * mask.height), own = all.own!;
      const lin = (v: number): number => (v / 255) ** 2.2, mean = [0, 0, 0];
      let n = 0;
      for (const l of leaves) for (let y = l.y0; y <= l.y1; y++) for (let x = l.x0; x <= l.x1; x++) if (own[y * w + x] === l.id) { n++; for (let k = 0; k < 3; k++) mean[k]! += lin(color.data[(y * w + x) * 4 + k]!); }
      const gain = mean.map((m, k) => look.mean[k]! ** 2.2 / (m / n));
      let q = seed; const r = (): number => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };
      const C = new Float32Array(size * size * 3), N = new Float32Array(size * size * 2), A = new Float32Array(size * size), half = size / 2;
      const put = (p: number, a: number, c: readonly number[], nx: number, ny: number): void => { for (let k = 0; k < 3; k++) C[p * 3 + k] = C[p * 3 + k]! * (1 - a) + c[k]! * a; N[p * 2] = N[p * 2]! * (1 - a) + nx * a; N[p * 2 + 1] = N[p * 2 + 1]! * (1 - a) + ny * a; A[p] = Math.max(A[p]!, a); };
      for (let tile = 0; tile < 4; tile++) {
        const ox = (tile % 2) * half, oy = (tile >> 1) * half;
        const inside = (x: number, y: number): boolean => x >= ox + 1 && x < ox + half - 1 && y >= oy + 1 && y < oy + half - 1;
        /** One scanned leaf with its stalk at (x, y), pointing along `dir` (0 up, turning right), `len` pixels long. */
        const leaf = (x: number, y: number, dir: number, len: number, tone: number): void => {
          const l = leaves[Math.floor(r() * leaves.length)]!, down = look.stem === "down", tall = down ? l.y1 - l.y0 : l.x1 - l.x0, k = tall / len, flip = r() < 0.5 ? -1 : 1, c = Math.cos(dir), s = Math.sin(dir), squash = 0.72 + 0.28 * r(), tx = (r() - 0.5) * 0.9, ty = (r() - 0.5) * 0.9;
          // The stalk is where the scan's mask touches its lower (or left) end.
          let sx = 0, sn = 0;
          for (let e = 0; e < 6; e++) for (let a = down ? l.x0 : l.y0; a <= (down ? l.x1 : l.y1); a++) { const p = down ? (l.y1 - e) * w + a : a * w + l.x0 + e; if (own[p] === l.id) { sx += a; sn++; } }
          sx /= Math.max(1, sn);
          for (let j = Math.floor(y - len * 1.1); j <= y + len * 1.1; j++) for (let i = Math.floor(x - len * 1.1); i <= x + len * 1.1; i++) {
            if (!inside(i, j)) continue;
            let a = 0, R = 0, G = 0, B = 0, nx = 0, ny = 0;
            for (let sub = 0; sub < 9; sub++) {
              const dx = i + (sub % 3) / 3 + 1 / 6 - x, dy = j + ((sub / 3) | 0) / 3 + 1 / 6 - y, along = dx * s - dy * c, across = (dx * c + dy * s) * flip / squash;
              const u = Math.round(down ? sx + across * k : l.x0 + along * k), v = Math.round(down ? l.y1 - along * k : sx + across * k);
              if (u < l.x0 || u > l.x1 || v < l.y0 || v > l.y1 || own[v * w + u] !== l.id) continue;
              const p = (v * w + u) * 4;
              a++; R += lin(color.data[p]!); G += lin(color.data[p + 1]!); B += lin(color.data[p + 2]!);
              const m0 = normal.data[p]! / 127.5 - 1, m1 = normal.data[p + 1]! / 127.5 - 1, ax = (down ? m0 : -m1) * flip, al = down ? m1 : m0; // slope across and along the leaf
              nx += c * ax + s * al; ny += -s * ax + c * al;
            }
            if (a) put(j * size + i, a / 9, [R / a * gain[0]! * tone, G / a * gain[1]! * tone, B / a * gain[2]! * tone], nx / a + tx, ny / a + ty);
          }
        };
        const twig = (x0: number, y0: number, x1: number, y1: number, d0: number, d1: number): void => {
          const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
          for (let t = 0; t <= steps; t++) { const f = t / steps, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, d = d0 + (d1 - d0) * f; for (let j = Math.floor(y - d); j <= y + d; j++) for (let i = Math.floor(x - d); i <= x + d; i++) if (inside(i, j) && Math.hypot(i - x, j - y) <= d) put(j * size + i, 1, [0.09, 0.065, 0.035], (i - x) / d * 0.6, 0); }
        };
        const L = look.long * half * 0.9;
        /** A twig from (x, y) along `dir` with leaves on alternate sides. */
        const branch = (x: number, y: number, dir: number, long: number, tone: number, gap: number): { x: number; y: number; dir: number }[] => {
          const at: { x: number; y: number; dir: number }[] = [], count = Math.max(2, Math.round(long / gap)), bend = (r() - 0.5) * 0.5 / count;
          for (let i = 0; i < count; i++) { const nx = x + Math.sin(dir) * long / count, ny = y - Math.cos(dir) * long / count; twig(x, y, nx, ny, 2.4 - 1.6 * i / count, 2.4 - 1.6 * (i + 1) / count); x = nx; y = ny; dir += bend; at.push({ x, y, dir }); }
          const order = at.map((_, i) => i).sort(() => r() - 0.5);
          for (const i of order) { const p = at[i]!, side = i % 2 ? 1 : -1; leaf(p.x, p.y, p.dir + side * (0.75 + 0.45 * r()), L * (0.75 + 0.35 * r()), tone * (0.82 + 0.3 * r())); if (r() < 0.45) leaf(p.x, p.y, p.dir - side * (0.7 + 0.6 * r()), L * (0.6 + 0.3 * r()), tone * (0.75 + 0.3 * r())); }
          leaf(x, y, dir + (r() - 0.5) * 0.3, L * (0.85 + 0.25 * r()), tone * (0.95 + 0.15 * r()));
          return at;
        };
        const bx = ox + half * 0.5, by = oy + half * 0.985, gap = L * 0.42;
        // Side twigs lie behind, the main twig on top.
        const spine = Array.from({ length: 10 }, (_, i) => by - half * (0.06 + 0.7 * i / 10));
        spine.forEach((y, i) => { const side = (i + tile) % 2 ? 1 : -1; branch(bx, y, side * (1 - 0.05 * i + 0.25 * r()), (half * 0.47 - L * 0.95) * (1.12 - 0.075 * i), 0.78 + 0.03 * i, gap); });
        branch(bx, by, (r() - 0.5) * 0.12, half * 0.97 - L * 1.15, 1, gap);
      }
      const out = new Uint8ClampedArray(size * size * 4), nor = new Uint8ClampedArray(size * size * 4);
      let full = 0;
      for (let p = 0; p < size * size; p++) {
        const a = A[p]!; full += a > 0.5 ? 1 : 0;
        for (let k = 0; k < 3; k++) out[p * 4 + k] = 255 * (C[p * 3 + k]! + look.mean[k]! ** 2.2 * 0.85 * (1 - a)) ** (1 / 2.2); // put() blended onto black, so the average fills the rest
        out[p * 4 + 3] = 255;
        nor.set([127.5 + 127.5 * Math.max(-1, Math.min(1, N[p * 2]!)), 127.5 + 127.5 * Math.max(-1, Math.min(1, N[p * 2 + 1]!)), 255 * a, 255], p * 4);
      }
      return { c: await webp(out, size, size, 0.88), n: await webp(nor, size, size, 0.9), leaves: leaves.length, cover: full / size / size };
    }, { src: await scan(look.scan), look: look as { stem: string; mean: readonly number[]; long: number; skip?: number }, size: F.size, seed: kind.length * 977 + kind.charCodeAt(0) });
    save(`${kind}_c`, made.c); save(`${kind}_n`, made.n);
    console.log(`  ${made.leaves} leaves cut out, sprays cover ${(made.cover * 100).toFixed(0)}%`);
  }

  if (!only.length || only.includes("blades")) save("blades_c", await page.evaluate(async ({ src, columns }) => {
    const { read, parts, webp } = window as unknown as { read(s: string): Promise<ImageData>; parts(m: ImageData, least: number): { x0: number; x1: number; y0: number; y1: number; n: number; id: number }[] & { own?: Int32Array }; webp(d: Uint8ClampedArray, w: number, h: number, q: number): Promise<string> };
    const [color, mask] = await Promise.all([read(src.color), read(src.opacity)]) as [ImageData, ImageData], w = mask.width, all = parts(mask, 0.002), own = all.own!;
    const blades = [...all].sort((a, b) => a.x0 - b.x0).slice(0, columns), cw = 64, ch = 512, W = cw * columns, out = new Uint8ClampedArray(W * ch * 4);
    blades.concat(blades).slice(0, columns).forEach((b, i) => {
      for (let y = 0; y < ch; y++) {
        const v = Math.round(b.y0 + (b.y1 - b.y0) * (y + 0.5) / ch);
        let lo = -1, hi = -1;
        for (let x = b.x0; x <= b.x1; x++) if (own[v * w + x] === b.id) { if (lo < 0) lo = x; hi = x; }
        for (let x = 0; x < cw; x++) { const u = Math.round(lo + (hi - lo) * (0.12 + 0.76 * (x + 0.5) / cw)), p = (v * w + Math.max(0, u)) * 4; out.set([color.data[p]!, color.data[p + 1]!, color.data[p + 2]!, 255], (y * W + i * cw + x) * 4); }
      }
    });
    // Over the average (0.5), so the lawn keeps its own color and the photo adds the veins.
    const mean = [0, 0, 0];
    for (let p = 0; p < out.length; p += 4) for (let k = 0; k < 3; k++) mean[k]! += out[p + k]! / (W * ch);
    for (let p = 0; p < out.length; p += 4) for (let k = 0; k < 3; k++) out[p + k] = 127.5 * (1 + 0.8 * (out[p + k]! / mean[k]! - 1));
    return webp(out, W, ch, 0.9);
  }, { src: await scan(F.blades.scan), columns: F.blades.columns }));
} finally {
  await browser.close();
}
