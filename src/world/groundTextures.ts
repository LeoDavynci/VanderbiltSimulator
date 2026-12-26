import { makeNormal, moveNormal } from "./proceduralNormals";
import { tryCompressDynamicTexture } from "./compressedTextureUpload";
import { uploadOnce } from "../core/gpuMemory";
import { DynamicTexture, Scene, Texture } from "@babylonjs/core";
import { CONFIG } from "../core/config";

const G = CONFIG.ground;

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Draw a shape, repeating it across the tile edges so the texture wraps without seams. */
function wrapped(size: number, x: number, y: number, r: number, draw: (x: number, y: number) => void): void {
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const px = x + dx * size, py = y + dy * size;
    if (px > -r && px < size + r && py > -r && py < size + r) draw(px, py);
  }
}

function make(scene: Scene, name: string, fill: (ctx: CanvasRenderingContext2D, size: number, r: () => number) => void, seed: number): Texture {
  const size = G.texSize;
  const tex = new DynamicTexture(name, size, scene, true);
  fill(tex.getContext() as unknown as CanvasRenderingContext2D, size, rng(seed));
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = (scene.metadata as { maxAnisotropy?: number } | null)?.maxAnisotropy ?? 8;
  const t = CONFIG.realism.textures;
  makeNormal(tex, name === "grass" ? t.grassBumpLevel : t.pathBumpLevel, name === "brickWalk");
  const compressed = tryCompressDynamicTexture(tex, true);
  if (compressed) {
    moveNormal(tex, compressed);
    const canvas = tex.getContext().canvas as HTMLCanvasElement;
    canvas.width = canvas.height = 0;
    tex.dispose();
    return compressed;
  }
  uploadOnce(tex);
  return tex;
}

/** Mottled lawn: soft color blobs for patches plus short blade strokes. Average color is near the config grass color. */
export function grassTexture(scene: Scene, base: readonly [number, number, number]): Texture {
  return make(scene, "grass", (ctx, size, r) => {
    const c = (k: number, a = 1) => `rgba(${Math.round(Math.min(1, base[0] * k) * 255)},${Math.round(Math.min(1, base[1] * k) * 255)},${Math.round(Math.min(1, base[2] * k) * 255)},${a})`;
    ctx.fillStyle = c(1);
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 40; i++) {
      const x = r() * size, y = r() * size, rad = 14 + r() * 40, k = 1 - G.patchContrast / 2 + r() * G.patchContrast;
      wrapped(size, x, y, rad, (px, py) => {
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, c(k, 0.5));
        g.addColorStop(1, c(k, 0));
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      });
    }
    ctx.lineWidth = 1.2;
    for (let i = 0; i < G.grassBlades; i++) {
      const x = r() * size, y = r() * size, len = 3 + r() * 5, lean = (r() - 0.5) * 3;
      ctx.strokeStyle = c(0.72 + r() * 0.5, 0.8);
      wrapped(size, x, y, len, (px, py) => { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + lean, py - len); ctx.stroke(); });
    }
  }, 11);
}

/** Neutral grey speckle for pavement and asphalt. Multiplied by the vertex color of each path kind. */
export function speckleTexture(scene: Scene): Texture {
  return make(scene, "speckle", (ctx, size, r) => {
    ctx.fillStyle = "rgb(235,235,235)";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < G.speckles; i++) {
      const v = Math.round(190 + r() * 65);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      const x = r() * size, y = r() * size, s = 1 + r() * 2.5;
      wrapped(size, x, y, s, (px, py) => ctx.fillRect(px, py, s, s));
    }
    ctx.strokeStyle = "rgba(150,150,150,0.5)"; // slab joints about every 2 m at the speckle tile size
    ctx.lineWidth = 2;
    for (const p of G.slabJoints ? [0, size / 2] : []) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
  }, 23);
}

export function brickWalkTexture(scene: Scene, promenade = false): Texture {
  const p = promenade ? { ...G.brickWalk, ...G.promenade } : G.brickWalk;
  return make(scene, promenade ? "promenade" : "brickWalk", (ctx, size, random) => {
    const unit = size / p.cells;
    ctx.fillStyle = p.mortar;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < p.cells; y++) for (let x = 0; x < p.cells; x++) {
      // Each diagonal four-cell repeat starts one horizontal and one vertical brick.
      const diagonal = (x - y + p.cells) % 4;
      if (diagonal !== 0 && diagonal !== 3) continue;
      ctx.fillStyle = p.colors[Math.floor(random() * p.colors.length)]!;
      wrapped(size, x * unit, y * unit, 2 * unit, (px, py) => {
        ctx.fillRect(px + 0.5, py + 0.5, unit * (diagonal === 0 ? 2 : 1) - 1, unit * (diagonal === 3 ? 2 : 1) - 1);
      });
    }
  }, p.seed);
}

/** Exposed pebble concrete: rounded stones in brown, tan and cream packed over a darker bed. */
export function aggregateTexture(scene: Scene): Texture {
  const p = G.aggregateWalk;
  return make(scene, "aggregateWalk", (ctx, size, random) => {
    ctx.fillStyle = p.bed;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < p.stones; i++) {
      const x = random() * size, y = random() * size, r = (p.stone[0] + random() * (p.stone[1] - p.stone[0])) * size / p.tile, squash = 0.6 + random() * 0.4, turn = random() * Math.PI;
      ctx.fillStyle = p.colors[Math.floor(random() * p.colors.length)]!;
      wrapped(size, x, y, r, (px, py) => { ctx.beginPath(); ctx.ellipse(px, py, r, r * squash, turn, 0, Math.PI * 2); ctx.fill(); });
    }
  }, p.seed);
}
