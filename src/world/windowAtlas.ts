// Paints the atlas that modeled windows read (windowModels.ts): a row per glazing, a column per room light and shade position, once by day and once as night light.
import { Color3, DynamicTexture, StandardMaterial, type Scene, type Texture } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { uploadDrawing } from "./compressedTextureUpload";

const W = CONFIG.windowModels, A = W.atlas;
type Rgb = readonly number[];
type Ctx = CanvasRenderingContext2D;
const css = (c: Rgb, k = 1): string => `rgb(${c.slice(0, 3).map((v) => Math.round(Math.min(1, v * k) * 255)).join(",")})`;

/** One window. By night only a lit room shows, with the frame as a dark shape and the shade as a softer light. */
function paintCell(ctx: Ctx, g: (typeof A.glazing)[keyof typeof A.glazing], light: Rgb | undefined, shade: number, night: boolean): void {
  if (night && !light) return;
  const [w, h] = A.cell, glow = night ? light : undefined, shine = ctx.createLinearGradient(0, 0, 0, h);
  shine.addColorStop(0, css(glow ?? A.glass.high));
  shine.addColorStop(1, glow ? css(glow, A.nightFloor) : css(A.glass.low));
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, w, h);
  if (glow) { // a ceiling lamp
    ctx.fillStyle = css(A.lamp);
    ctx.fillRect(w * 0.24, h * 0.13, w * 0.42, h * 0.022);
  }
  if (shade) {
    const cloth = glow?.map((v, i) => v * A.shade[i]!) ?? A.shade;
    ctx.fillStyle = css(cloth, glow ? A.shadeNight : 1);
    ctx.fillRect(0, 0, w, h * shade);
    ctx.fillStyle = glow ? css(cloth, A.shadeNight * 0.6) : css(A.hem);
    ctx.fillRect(0, h * (shade - 0.014), w, h * 0.014);
  }
  ctx.fillStyle = glow ? "#000" : css(A.frame);
  const [fx, fy] = [w * g.frame[0], h * g.frame[1]];
  ctx.fillRect(0, 0, fx, h); ctx.fillRect(w - fx, 0, fx, h);
  ctx.fillRect(0, 0, w, fy); ctx.fillRect(0, h - fy, w, fy);
  for (let i = 1; i < g.cols; i++) ctx.fillRect(w * i / g.cols - w * g.bar / 2, 0, w * g.bar, h);
  for (let i = 1; i < g.rows; i++) { const t = g.rail ? h * g.rail : w * g.bar; ctx.fillRect(0, h * i / g.rows - t / 2, w, t); }
}

function paintAtlas(scene: Scene, night: boolean): Texture {
  const [w, h] = A.cell, rows = Object.values(A.glazing), size = { width: w * A.rooms.length * A.shades.length, height: h * rows.length };
  const tex = new DynamicTexture(night ? "windowsGlow" : "windows", size, scene, true);
  const ctx = tex.getContext() as unknown as Ctx;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size.width, size.height);
  rows.forEach((g, row) => A.rooms.forEach((light, room) => A.shades.forEach((shade, i) => {
    ctx.save();
    ctx.translate((room * A.shades.length + i) * w, row * h);
    paintCell(ctx, g, light, shade, night);
    ctx.restore();
  })));
  const atlas = uploadDrawing(tex);
  atlas.anisotropicFilteringLevel = (scene.metadata as { maxAnisotropy?: number } | null)?.maxAnisotropy ?? 8;
  return atlas;
}

/** One material for every modeled window in the scene. Lighting fades the glow in as the sun goes down. */
export function windowMaterial(scene: Scene): StandardMaterial {
  const mat = new StandardMaterial("windows", scene);
  mat.specularColor = Color3.Black();
  mat.diffuseTexture = paintAtlas(scene, false);
  mat.emissiveTexture = paintAtlas(scene, true);
  mat.useEmissiveAsIllumination = true;
  mat.emissiveTexture.level = 0;
  mat.metadata = { glow: [1, 1, 1], glowTextureLevel: W.glow };
  return mat;
}
