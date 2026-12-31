// npx tsx tests/e2e/windowCatalog.ts. Nominal sizes, all rooms lit, shades up.
import { mkdirSync } from "node:fs";
import { createServer } from "vite";
import { WINDOW_TYPES, type WindowType } from "../../shared/windowTypes";
import { CONFIG } from "../../src/core/config";
import { addModeledWindow } from "../../src/world/windowModels";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { checkRenderer, launchBrowser } from "./browser";

const sizes: Record<string, { w: number; h: number }> = CONFIG.facadeStyles.window;
const samples = Object.entries<WindowType>(WINDOW_TYPES).map(([name, type]) => {
  const width = type.width ?? sizes[name]!.w, height = type.height ?? sizes[name]!.h;
  const mesh = emptyMesh();
  addModeledWindow(mesh, { ...type, width, height, stone: type.trimTone && CONFIG.massing.tones[type.trimTone],
    x: 0, y: -height / 2, z: 0, nx: 0, nz: -1, shades: false, allLit: true });
  if (!mesh.indices.length || !mesh.windows?.indices.length || !(width > 0 && height > 0)) throw new Error(`Invalid catalog entry ${name}`);
  return { name, width, height, mesh };
});

const server = await createServer({ server: { port: 0, hmr: false }, logLevel: "warn" });
try {
  await server.listen();
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await checkRenderer(page);
    await page.route("**/catalog.html", route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
    await page.goto(server.resolvedUrls!.local[0]! + "catalog.html");
    await page.evaluate(async samples => {
      const core = "/src/core/babylon.ts", atlas = "/src/world/windowAtlas.ts";
      const B: typeof import("../../src/core/babylon") = await import(core);
      const { windowMaterial }: typeof import("../../src/world/windowAtlas") = await import(atlas);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 384;
      const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true });
      const scene = new B.Scene(engine);
      const camera = new B.FreeCamera("catalog", new B.Vector3(0, 0, -10), scene);
      camera.mode = B.Camera.ORTHOGRAPHIC_CAMERA;
      const light = new B.HemisphericLight("sky", new B.Vector3(0, 1, -1), scene);
      const trim = new B.StandardMaterial("trim", scene), glass = new B.StandardMaterial("glass", scene), panes = windowMaterial(scene);
      trim.specularColor = glass.specularColor = B.Color3.Black();
      const sheet = document.body.appendChild(document.createElement("canvas"));
      const cols = 4, size = 208, row = size + 50;
      sheet.width = cols * (2 * size + 12);
      sheet.height = Math.ceil(samples.length / cols) * row + 60;
      const ctx = sheet.getContext("2d")!;
      ctx.fillStyle = "#101b29";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.fillStyle = "#f6d490";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText("WINDOW TYPES     /     Day · Night     /     Nominal sizes in metres, fitted to each panel", 12, 38);
      for (const [index, { name, width, height, mesh }] of samples.entries()) {
        const x = (index % cols) * (2 * size + 12) + 6, y = Math.floor(index / cols) * row + 60;
        ctx.fillStyle = "white";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText(name, x, y + 24);
        ctx.fillStyle = "#a9bed5";
        ctx.font = "18px sans-serif";
        ctx.fillText(`${width} × ${height} m`, x + size, y + 24);
        const half = Math.max(width, height) * 0.61;
        camera.orthoLeft = camera.orthoBottom = -half;
        camera.orthoRight = camera.orthoTop = half;
        for (const data of [mesh, mesh.windows, mesh.glass]) {
          if (!data) continue;
          const part = new B.Mesh(name, scene);
          Object.assign(new B.VertexData(), data).applyToMesh(part);
          part.material = data === mesh ? trim : data === mesh.windows ? panes : glass;
          part.hasVertexAlpha = data === mesh.glass;
        }
        await scene.whenReadyAsync();
        for (const night of [0, 1]) {
          scene.clearColor = night ? new B.Color4(0.11, 0.15, 0.21, 1) : new B.Color4(0.43, 0.36, 0.33, 1);
          light.intensity = night ? 0.32 : 1.1;
          panes.emissiveTexture!.level = night * panes.metadata.glowTextureLevel;
          scene.render();
          ctx.drawImage(canvas, x + size * night, y + 34, size, size);
        }
        for (const part of [...scene.meshes]) part.dispose();
      }
      engine.dispose();
    }, samples);
    const path = "tests/e2e/out/window-catalog.png";
    mkdirSync("tests/e2e/out", { recursive: true });
    await page.locator("canvas").screenshot({ path });
    console.log("wrote", path);
  } finally { await browser.close(); }
} finally { await server.close(); }
