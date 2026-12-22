import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { defineConfig } from "vitest/config";

// buildings/index.html is served at /buildings/; also accept the URL without the slash.
const buildingsRoute = (req: IncomingMessage, _res: ServerResponse, next: () => void): void => {
  if (req.url && /^\/buildings(\?|$)/.test(req.url)) req.url = "/buildings/index.html";
  next();
};

// Every height grid in one gzipped file, in terrain.json order: the loading screen makes one request, not one per chunk.
const packTerrain = (): Buffer => {
  const { chunks } = JSON.parse(readFileSync("public/world/terrain.json", "utf8")) as { chunks: { terrain: string }[] };
  return gzipSync(Buffer.concat(chunks.map((c) => readFileSync(`public/world/${c.terrain}`))));
};

export default defineConfig({
  plugins: [{
    name: "buildings-page",
    configureServer(server) { server.middlewares.use(buildingsRoute); },
    configurePreviewServer(server) { server.middlewares.use(buildingsRoute); },
  }, {
    name: "terrain-pack",
    configureServer(server) { server.middlewares.use("/world/terrain.bin", (_req, res) => { res.end(packTerrain()); }); },
    generateBundle() { this.emitFile({ type: "asset", fileName: "world/terrain.bin", source: packTerrain() }); },
  }],
  resolve: { alias: [{ find: /^@babylonjs\/core$/, replacement: fileURLToPath(new URL("./src/core/babylon.ts", import.meta.url)) }] },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rolldownOptions: { input: { main: "index.html", buildings: "buildings/index.html" } },
  },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
