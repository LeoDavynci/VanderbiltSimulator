import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { defineConfig } from "vitest/config";

// buildings/index.html is served at /buildings/, and contribute the same way; also accept the URLs without the slash.
const pageRoutes = (req: IncomingMessage, _res: ServerResponse, next: () => void): void => {
  const page = /^\/(buildings|contribute)(\?|$)/.exec(req.url ?? "");
  if (page) req.url = `/${page[1]}/index.html`;
  next();
};

// Every height grid in one gzipped file, in terrain.json order: the loading screen makes one request, not one per chunk.
const packTerrain = (): Buffer => {
  const { chunks } = JSON.parse(readFileSync("public/world/terrain.json", "utf8")) as { chunks: { terrain: string }[] };
  return gzipSync(Buffer.concat(chunks.map((c) => readFileSync(`public/world/${c.terrain}`))));
};

export default defineConfig({
  plugins: [{
    name: "extra-pages",
    configureServer(server) { server.middlewares.use(pageRoutes); },
    configurePreviewServer(server) { server.middlewares.use(pageRoutes); },
  }, {
    name: "terrain-pack",
    configureServer(server) { server.middlewares.use("/world/terrain.bin", (_req, res) => { res.end(packTerrain()); }); },
    generateBundle() { this.emitFile({ type: "asset", fileName: "world/terrain.bin", source: packTerrain() }); },
  }],
  resolve: { alias: [{ find: /^@babylonjs\/core$/, replacement: fileURLToPath(new URL("./src/core/babylon.ts", import.meta.url)) }] },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rolldownOptions: { input: { main: "index.html", buildings: "buildings/index.html", contribute: "contribute/index.html" } },
  },
  test: { include: ["tests/unit/**/*.test.ts"], testTimeout: 60_000 },
});
