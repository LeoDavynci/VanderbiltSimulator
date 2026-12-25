import { readdirSync, readFileSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { defineConfig } from "vitest/config";
import { packSounds } from "./shared/soundPack";

// buildings/index.html is served at /buildings/, contribute and tour the same way; also accept the URLs without the slash.
const pageRoutes = (req: IncomingMessage, _res: ServerResponse, next: () => void): void => {
  const page = /^\/(buildings|contribute|tour)(\?|$)/.exec(req.url ?? "");
  if (page) req.url = `/${page[1]}/index.html`;
  next();
};

// Every height grid in one gzipped file, in terrain.json order: the loading screen makes one request, not one per chunk.
const packTerrain = (): Buffer => {
  const { chunks } = JSON.parse(readFileSync("public/world/terrain.json", "utf8")) as { chunks: { terrain: string }[] };
  return gzipSync(Buffer.concat(chunks.map((c) => readFileSync(`public/world/${c.terrain}`))));
};

const cachedTerrainPack = (): (() => Buffer) => {
  let key = "";
  let packed: Buffer | undefined;
  return () => {
    const manifest = "public/world/terrain.json";
    const { chunks } = JSON.parse(readFileSync(manifest, "utf8")) as { chunks: { terrain: string }[] };
    const nextKey = [manifest, ...chunks.map((c) => `public/world/${c.terrain}`)]
      .map((p) => { const s = statSync(p); return `${s.mtimeMs}:${s.size}`; })
      .join("|");
    if (!packed || nextKey !== key) {
      packed = packTerrain();
      key = nextKey;
    }
    return packed;
  };
};

// The recorded sounds, packed. The helicopter is left out: it plays through an Audio element, only when first heard.
const SFX = "public/assets/audio/sfx";
const soundPack = (): Uint8Array => packSounds(
  readdirSync(SFX).filter((f) => f !== "helicopter.mp3").sort().map((f) => [f, readFileSync(`${SFX}/${f}`)] as const),
);

export default defineConfig(({ command, mode }) => ({
  define: {
    "import.meta.env.GAME_DEPLOYMENT": JSON.stringify(
      command === "build" && mode === "production" ? process.env.VERCEL_ENV || "" : "development",
    ),
  },
  plugins: [{
    name: "extra-pages",
    configureServer(server) { server.middlewares.use(pageRoutes); },
    configurePreviewServer(server) { server.middlewares.use(pageRoutes); },
  }, {
    name: "terrain-pack",
    configureServer(server) {
      const getTerrain = cachedTerrainPack();
      server.middlewares.use("/world/terrain.bin", (_req, res) => { res.end(getTerrain()); });
    },
    generateBundle() { this.emitFile({ type: "asset", fileName: "world/terrain.bin", source: packTerrain() }); },
  }, {
    name: "sound-pack",
    configureServer(server) { server.middlewares.use("/sfx.bin", (_req, res) => { res.end(soundPack()); }); },
    // At the root, outside the day-long cache in vercel.json, so a new deploy's sounds are never stale.
    generateBundle() { this.emitFile({ type: "asset", fileName: "sfx.bin", source: soundPack() }); },
  }],
  resolve: { alias: [{ find: /^@babylonjs\/core$/, replacement: fileURLToPath(new URL("./src/core/babylon.ts", import.meta.url)) }] },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      input: { main: "index.html", buildings: "buildings/index.html", contribute: "contribute/index.html", tour: "tour/index.html" },
      // Babylon loads each shader as its own file, and every file is a billed CDN request.
      output: { codeSplitting: { groups: [{ name: "shaders", test: /@babylonjs[\\/]core[\\/]Shaders[\\/]/ }] } },
    },
  },
  test: { include: ["tests/unit/**/*.test.ts"], testTimeout: 60_000 },
}));
