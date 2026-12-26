import { Color3, DynamicTexture, Mesh, MeshBuilder, StandardMaterial, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";

const N = CONFIG.net;

export type DeviceIcon = "laptop" | "phone";
const ICON_W = 60, ICON_GAP = 14; // plate pixels

/** A small outline of a laptop or a phone, centered on (cx, cy). */
function drawDeviceIcon(ctx: CanvasRenderingContext2D, device: DeviceIcon, cx: number, cy: number): void {
  ctx.save();
  ctx.strokeStyle = "#fff"; ctx.fillStyle = "#fff"; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.beginPath();
  if (device === "phone") {
    ctx.roundRect(cx - 14, cy - 24, 28, 48, 6);
    ctx.stroke();
    ctx.fillRect(cx - 5, cy + 14, 10, 4);
  } else {
    ctx.roundRect(cx - 22, cy - 20, 44, 30, 4);
    ctx.stroke();
    ctx.moveTo(cx - 30, cy + 18); ctx.lineTo(cx + 30, cy + 18);
    ctx.stroke();
  }
  ctx.restore();
}

/** A name plate that always faces the camera: white text with a soft shadow, as big as fits. Starts disabled; see fadeTag. `key` keeps the engine names apart. `device` adds a small laptop or phone icon before the name, `color` replaces the white of the text. */
export function makeNameTag(scene: Scene, key: string, text: string, device?: DeviceIcon, color = "#fff"): Mesh {
  const w = N.tagWidth, h = w / 4;
  const tex = new DynamicTexture(`tag${key}`, { width: 512, height: 128 }, scene, true);
  tex.hasAlpha = true;
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 512, 128);
  const room = device ? 480 - ICON_W - ICON_GAP : 480;
  let size = N.tagFont; // as big as fits: long names shrink instead of running off the plate
  for (ctx.font = `bold ${size}px Barlow, sans-serif`; ctx.measureText(text).width > room && size > 24; ctx.font = `bold ${size}px Barlow, sans-serif`) size -= 4;
  ctx.shadowColor = "rgba(0,0,0,0.75)"; ctx.shadowBlur = 10; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4; // a soft shadow behind white text, no outline
  ctx.fillStyle = color;
  if (device) {
    const textW = ctx.measureText(text).width, left = 256 - (ICON_W + ICON_GAP + textW) / 2;
    drawDeviceIcon(ctx, device, left + ICON_W / 2, 64); // restores the fill
    ctx.textAlign = "left";
    ctx.fillText(text, left + ICON_W + ICON_GAP, 64 + size * 0.35);
  } else {
    ctx.textAlign = "center";
    ctx.fillText(text, 256, 64 + size * 0.35);
  }
  tex.update();
  const mat = new StandardMaterial(`tagMat${key}`, scene);
  mat.diffuseTexture = tex; mat.emissiveColor = Color3.White(); mat.disableLighting = true; mat.useAlphaFromDiffuseTexture = true; mat.backFaceCulling = false;
  const m = MeshBuilder.CreatePlane(`tagPlane${key}`, { width: w, height: h }, scene);
  m.material = mat; m.billboardMode = Mesh.BILLBOARDMODE_ALL; m.isPickable = false; m.layerMask = CONFIG.render.sharedLayerMask;
  m.setEnabled(false);
  return m;
}

/** Put a tag at a spot and fade it with the camera's distance: full up close, gone by tagFadeEnd. Hidden outright when `hidden`. */
export function placeTag(scene: Scene, tag: Mesh, x: number, y: number, z: number, hidden = false, fadeStart: number = N.tagFadeStart, fadeEnd: number = N.tagFadeEnd): void {
  tag.position.set(x, y, z);
  const cam = scene.activeCamera, d = cam ? Vector3.Distance(cam.globalPosition, tag.position) : 0;
  const fade = Math.min(1, Math.max(0, (fadeEnd - d) / (fadeEnd - fadeStart)));
  if (tag.material) tag.material.alpha = fade;
  tag.setEnabled(fade > 0 && !hidden);
}

/** Two-line floating plate (name + department subtitle) that always faces the camera. */
export function makeSubtitledNameTag(scene: Scene, key: string, title: string, subtitle: string, width: number, titleFont: number, subFont: number, cache?: Map<string, DynamicTexture>): Mesh {
  const h = width * (160 / 512);
  const cached = cache?.get(key);
  const tex = cached ?? new DynamicTexture(`tag${key}`, { width: 512, height: 160 }, scene, true);
  if (!cached) paintSubtitled(tex, title, subtitle, titleFont, subFont);
  if (!cached) cache?.set(key, tex);
  const mat = new StandardMaterial(`tagMat${key}`, scene);
  mat.diffuseTexture = tex; mat.emissiveColor = Color3.White(); mat.disableLighting = true; mat.useAlphaFromDiffuseTexture = true; mat.backFaceCulling = false;
  const m = MeshBuilder.CreatePlane(`tagPlane${key}`, { width, height: h }, scene);
  m.material = mat; m.billboardMode = Mesh.BILLBOARDMODE_ALL; m.isPickable = false; m.layerMask = CONFIG.render.sharedLayerMask;
  m.setEnabled(false);
  return m;
}

function paintSubtitled(tex: DynamicTexture, title: string, subtitle: string, titleFont: number, subFont: number): void {
  tex.hasAlpha = true;
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, 512, 160);
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 3;
  let size = titleFont;
  for (ctx.font = `bold ${size}px Barlow, sans-serif`; ctx.measureText(title).width > 480 && size > 24; ctx.font = `bold ${size}px Barlow, sans-serif`) size -= 3;
  ctx.fillStyle = "#fff";
  ctx.fillText(title, 256, 74);
  let sub = subFont;
  for (ctx.font = `600 ${sub}px Barlow, sans-serif`; ctx.measureText(subtitle).width > 470 && sub > 18; ctx.font = `600 ${sub}px Barlow, sans-serif`) sub -= 2;
  ctx.fillStyle = "rgba(255, 232, 173, 0.96)";
  ctx.fillText(subtitle, 256, 122);
  tex.update();
}

/** Remove a tag and its texture, or only the plate and material when the texture lives on in a cache. */
export function disposeTag(tag: Mesh, keepTexture = false): void {
  tag.material?.dispose(true, !keepTexture);
  tag.dispose();
}
