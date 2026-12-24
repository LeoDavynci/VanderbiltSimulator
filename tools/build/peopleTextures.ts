// Packs the people's textures for tools/build/people.ts. Every layer of `color` holds detail in red (over its own average, 0.5 = average) and
// opacity or occlusion in green; `normal` holds the folds. The four skins stay in full color. The browser does the image work.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { launchBrowser } from "../../tests/e2e/browser";

const P = CONFIG.hyper.people;
/** How a layer is made: "cloth" folds only (occlusion), "print" keeps the picture's light and dark, "hair" keeps opacity too, "brows" four small pictures. */
interface Recipe { mode: "cloth" | "denim" | "print" | "hair" | "brows" | "sneaker" | "plain"; color?: string[]; normal?: string; ao?: string; alpha?: string }

export async function peopleTextures(out: string, SYS: string, X: string): Promise<void> {
  const c = `${SYS}/clothes`, h = `${SYS}/hair`, hx = `${X}/hair01/hair`;
  const suit = (n: string): Recipe => ({ mode: "denim", color: [`${c}/${n}/${n}_diffuse.png`], normal: `${c}/${n}/${n}_normal.png`, ao: `${c}/${n}/${n}_ao.png` });
  const hair = (dir: string): Recipe => { const f = readdirSync(dir).filter((n) => /\.png$/i.test(n) && !/norm|spec/i.test(n)); return { mode: "hair", color: [`${dir}/${f[0]!}`] }; };
  const brow = (n: string): string => `${SYS}/eyebrows/${n}/${n}.png`;
  const recipes: Record<string, Recipe> = {
    plain: { mode: "plain" }, teeM: suit("male_casualsuit06"), longM: suit("male_casualsuit02"), teeF: suit("female_casualsuit01"),
    polo: { mode: "print", color: [`${X}/shirts01/clothes/namuhekam_male_polo_shirt/Polo_Base_Color.png`], normal: `${X}/shirts01/clothes/namuhekam_male_polo_shirt/Polo_Normal_OpenGL.png` },
    sneaker: { mode: "sneaker" }, boot: { mode: "print", color: [`${X}/shoes01/clothes/toigo_ankle_boots_male/BootsAnkleM.png`], normal: `${X}/shoes01/clothes/toigo_ankle_boots_male/BootsAnkle-norm.png` },
    brows: { mode: "brows", color: [brow("eyebrow001"), brow("eyebrow009"), brow("eyebrow002"), `${SYS}/eyelashes/eyelashes01/eyelashes01.png`] },
    ...Object.fromEntries(["short01", "short02", "short03", "short04", "afro01", "long01", "ponytail01"].map((n) => [n, hair(`${h}/${n}`)])),
    bun: hair(`${hx}/rehmanpolanski_hair_bun_brown`), bob: { mode: "hair", color: [`${hx}/toigo_blunt_bob_with_bangs/AuburnHair.png`] }, braids: hair(`${hx}/elvs_double_mh_braid`),
  };
  const url = (p: string): string => `data:image/png;base64,${readFileSync(p).toString("base64")}`;
  const browser = await launchBrowser();
  let total = 0;
  try {
    const page = await browser.newPage();
    await page.addInitScript("window.__name = (f) => f;");
    await page.goto("about:blank");
    await page.evaluate("window.__name = (f) => f;");
    const save = (name: string, data: string): void => { const b = Buffer.from(data, "base64"); total += b.length; writeFileSync(`${out}/${name}.webp`, b); console.log(name, (b.length / 1024).toFixed(0), "KB"); };
    for (const [i, name] of (P.layers as readonly string[]).entries()) {
      const r = recipes[name]!, made = await page.evaluate(async ({ r, size, wantNormal }) => {
        const read = async (src: string, s: number = size): Promise<Uint8ClampedArray> => { const img = new Image(); img.src = src; await img.decode(); const c = new OffscreenCanvas(s, s), x = c.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, s, s); return x.getImageData(0, 0, s, s).data; };
        const n = size * size, encode = async (fill: (i: number) => [number, number, number], q: number): Promise<string> => {
          const c = new OffscreenCanvas(size, size), x = c.getContext("2d")!, o = x.createImageData(size, size);
          for (let k = 0; k < n; k++) { const [a, b, d] = fill(k); o.data.set([a, b, d, 255], k * 4); }
          x.putImageData(o, 0, 0);
          const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality: q })).arrayBuffer());
          let s = ""; for (let k = 0; k < bytes.length; k += 8192) s += String.fromCharCode(...bytes.subarray(k, k + 8192));
          return btoa(s);
        };
        const lum = (d: Uint8ClampedArray, k: number): number => 0.3 * d[k * 4]! + 0.59 * d[k * 4 + 1]! + 0.11 * d[k * 4 + 2]!;
        /** The average brightness around a pixel, from s by s cells, counting only what shows. */
        const blurred = (d: Uint8ClampedArray, s: number): ((k: number) => number) => {
          const cell = size / s, sum = new Float32Array(s * s), cnt = new Float32Array(s * s);
          let all = 0, n1 = 0;
          for (let k = 0; k < n; k++) if (d[k * 4 + 3]! > 128) { const c = Math.floor(Math.floor(k / size) / cell) * s + Math.floor((k % size) / cell), v = lum(d, k); sum[c]! += v; cnt[c]!++; all += v; n1++; }
          const mean = all / Math.max(1, n1), at = (y: number, x: number): number => { const c = Math.max(0, Math.min(s - 1, y)) * s + Math.max(0, Math.min(s - 1, x)); return (sum[c]! + mean * 20) / (cnt[c]! + 20); };
          return (k) => { const y = Math.floor(k / size) / cell - 0.5, x = (k % size) / cell - 0.5, y0 = Math.floor(y), x0 = Math.floor(x), fy = y - y0, fx = x - x0; return (at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy) + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy; };
        };
        let color: (k: number) => [number, number, number] = () => [128, 255, 0], normal: ((k: number) => [number, number, number]) | null = null;
        if (r.normal) { const d = await read(r.normal); normal = (k) => [d[k * 4]!, d[k * 4 + 1]!, 255]; }
        if (r.mode === "denim") {
          const [d, ao] = [await read(r.color![0]!), await read(r.ao!)];
          let sum = 0, cnt = 0; // jeans are the blue pixels of the lower half; the shirts keep only their folds, since their prints are somebody's logo
          const blue = (k: number): boolean => k > n * 0.43 && d[k * 4 + 2]! > d[k * 4]! + 8;
          for (let k = 0; k < n; k++) if (blue(k)) { sum += lum(d, k); cnt++; }
          const avg = sum / Math.max(1, cnt);
          color = (k) => [k > n * 0.43 ? Math.min(255, 128 * (lum(d, k) / avg)) : 128, ao[k * 4]!, 0];
        } else if (r.mode === "print") {
          const d = await read(r.color![0]!);
          // Over a blurred copy, so only fine marks stay.
          const mean = blurred(d, 64);
          color = (k) => [Math.max(40, Math.min(220, 128 * Math.min(1.5, Math.max(0.4, (lum(d, k) + 12) / (mean(k) + 12))))), 255, 0];
        } else if (r.mode === "hair") {
          const d = await read(r.color![0]!);
          // Over the average around it: strands stay, the painted patches of light and dark do not.
          const mean = blurred(d, 24);
          color = (k) => [Math.max(30, Math.min(230, 128 * ((lum(d, k) + 8) / (mean(k) + 8)) ** 0.8)), d[k * 4 + 3]!, 0];
        } else if (r.mode === "brows") {
          const q = await Promise.all(r.color!.map((u) => read(u, size / 2))), half = size / 2;
          color = (k) => { const x = k % size, y = Math.floor(k / size), i = (x >= half ? 1 : 0) + (y >= half ? 2 : 0), p = (y % half) * half + (x % half); return [128, q[i]![p * 4 + 3]!, 0]; };
        } else if (r.mode === "sneaker") {
          // A plain running shoe drawn over the mesh's layout: toe at the bottom, opening above, laces between.
          const c = new OffscreenCanvas(size, size), x = c.getContext("2d")!, S = size, line = (p: number[][], w: number, col: string, close = false): void => { x.beginPath(); p.forEach(([a, b], k) => (k ? x.lineTo(a! * S, b! * S) : x.moveTo(a! * S, b! * S))); if (close) x.closePath(); x.lineWidth = w * S; x.strokeStyle = col; x.lineJoin = x.lineCap = "round"; x.stroke(); };
          const height = new OffscreenCanvas(size, size), hx = height.getContext("2d")!; hx.fillStyle = "#808080"; hx.fillRect(0, 0, S, S);
          x.fillStyle = "#808080"; x.fillRect(0, 0, S, S);
          for (let v = 0; v < 170; v++) for (let u = 0; u < 170; u++) { x.fillStyle = "rgba(40,40,40,.32)"; const px = (u + (v % 2) * 0.5) / 170, py = v / 170; if (py > 0.27) x.fillRect(px * S, py * S, S * 0.0026, S * 0.0026); }
          const both = (f: (m: (a: number) => number) => void): void => { f((a) => a); f((a) => 0.945 - a); };
          both((m) => { // overlays along the sides, heel to toe, and the toe cap
            x.fillStyle = "#9a9a9a"; x.beginPath(); x.moveTo(m(0.04) * S, 0.3 * S); x.lineTo(m(0.19) * S, 0.3 * S); x.lineTo(m(0.24) * S, 0.5 * S); x.lineTo(m(0.33) * S, 0.73 * S); x.lineTo(m(0.2) * S, 0.8 * S); x.lineTo(m(0.1) * S, 0.55 * S); x.closePath(); x.fill();
            line([[m(0.19), 0.3], [m(0.24), 0.5], [m(0.33), 0.73], [m(0.2), 0.8]], 0.003, "#5a5a5a"); line([[m(0.182), 0.3], [m(0.232), 0.505], [m(0.318), 0.725]], 0.0016, "#e0e0e0");
            line([[m(0.33), 0.42], [m(0.36), 0.58], [m(0.4), 0.73]], 0.02, "#8f8f8f"); line([[m(0.33), 0.42], [m(0.36), 0.58], [m(0.4), 0.73]], 0.0016, "#404040");
          });
          line([[0.2, 0.84], [0.33, 0.79], [0.4725, 0.775], [0.61, 0.79], [0.745, 0.84]], 0.003, "#505050");
          x.fillStyle = "#747474"; x.fillRect(0.405 * S, 0.42 * S, 0.135 * S, 0.31 * S); // tongue
          for (let k = 0; k < 7; k++) { const y = 0.45 + k * 0.042, w = 0.085 - k * 0.004; line([[0.4725 - w, y], [0.4725 + w, y + 0.02]], 0.013, "#3a3a3a"); line([[0.4725 + w, y], [0.4725 - w, y + 0.02]], 0.013, "#3a3a3a"); line([[0.4725 - w, y], [0.4725 + w, y + 0.02]], 0.0095, "#e6e6e6"); line([[0.4725 + w, y], [0.4725 - w, y + 0.02]], 0.0095, "#f2f2f2"); }
          x.fillStyle = "#4c4c4c"; x.fillRect(0.2 * S, 0, 0.8 * S, 0.255 * S); // the outsole's tread
          for (let k = 0; k < 26; k++) line([[0.2 + k * 0.032, 0], [0.215 + k * 0.032, 0.09], [0.2 + k * 0.032, 0.17], [0.215 + k * 0.032, 0.25]], 0.009, "#767676");
          x.fillStyle = "#8a8a8a"; x.fillRect(0.75 * S, 0.845 * S, 0.25 * S, 0.155 * S);
          for (let k = 0; k < 40; k++) line([[0.755 + k * 0.0062, 0.85], [0.755 + k * 0.0062, 1]], 0.002, "#6a6a6a");
          const d = x.getImageData(0, 0, size, size).data;
          color = (k) => [d[k * 4]!, 255, 0];
          normal = (k) => { const l = d[(k % size ? k - 1 : k) * 4]!, rr = d[(k % size < size - 1 ? k + 1 : k) * 4]!, u = d[(k >= size ? k - size : k) * 4]!, b = d[(k < n - size ? k + size : k) * 4]!; return [128 + Math.max(-90, Math.min(90, (l - rr) * 0.8)), 128 + Math.max(-90, Math.min(90, (b - u) * 0.8)), 255]; };
        }
        return { c: r.mode === "plain" ? null : await encode(color, 0.84), n: wantNormal && normal ? await encode(normal, 0.86) : null };
      }, { r: { ...r, color: r.color?.map(url), normal: r.normal && url(r.normal), ao: r.ao && url(r.ao) }, size: P.layerSize, wantNormal: i < P.normalLayers });
      if (made.c) save(`${name}_c`, made.c);
      if (made.n) save(`${name}_n`, made.n);
    }
    const skins = { skinM: "young_caucasian_male/young_lightskinned_male_diffuse.png", skinF: "young_caucasian_female/young_lightskinned_female_diffuse.png", skinDM: "young_african_male/young_darkskinned_male_diffuse.png", skinDF: "young_african_female/young_darkskinned_female_diffuse.png" };
    for (const [name, file] of Object.entries(skins)) save(name, await page.evaluate(async ({ src, size }) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = new OffscreenCanvas(size, size); c.getContext("2d")!.drawImage(img, 0, 0, size, size);
      const b = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality: 0.82 })).arrayBuffer());
      let s = ""; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192));
      return btoa(s);
    }, { src: url(`${SYS}/skins/${file}`), size: P.skinSize }));
    console.log(`textures ${(total / 1e6).toFixed(2)} MB`);
  } finally { await browser.close(); }
}
