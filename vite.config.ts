import { readdirSync, readFileSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { defineConfig } from "vitest/config";
import { packSounds } from "./shared/soundPack";
import { buildSpecRegions, SPEC_REGION_CHUNKS, SPEC_REGION_SIZE_M, specRegionFile, stripSpecSummary, type BuildingBoundsInput, type SpecRegionEntry, type SpecRegionManifest, type SpecSummaryInput } from "./shared/specRegions";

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

const fnv1aHex = (text: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
};

interface BuiltSpecRegions {
  manifest: string;
  summary: string;
  files: Map<string, string>;
}

const cachedSpecRegions = (): (() => BuiltSpecRegions) => {
  let key = "";
  let built: BuiltSpecRegions | undefined;
  return () => {
    const bPath = "public/world/buildings.json";
    const sPath = "public/world/building-specs.json";
    const sb = statSync(bPath), ss = statSync(sPath);
    const nextKey = `${sb.mtimeMs}:${sb.size}|${ss.mtimeMs}:${ss.size}`;
    if (built && nextKey === key) return built;
    const bText = readFileSync(bPath, "utf8");
    const sText = readFileSync(sPath, "utf8");
    const buildings = JSON.parse(bText) as BuildingBoundsInput[];
    const specs = JSON.parse(sText) as SpecSummaryInput[];
    const grouped = buildSpecRegions(buildings, specs);
    const files = new Map<string, string>();
    const regions: Record<string, SpecRegionEntry> = {};
    for (const [rKey, r] of grouped) {
      const file = specRegionFile(r.rx, r.rz);
      const json = JSON.stringify(r.specs);
      files.set(file, json);
      regions[rKey] = {
        file,
        bytes: Buffer.byteLength(json),
        count: r.specs.length,
        cx: (r.rx + 0.5) * SPEC_REGION_SIZE_M,
        cz: (r.rz + 0.5) * SPEC_REGION_SIZE_M,
        rx: r.rx,
        rz: r.rz,
      };
    }
    const manifest: SpecRegionManifest = {
      regionChunks: SPEC_REGION_CHUNKS,
      globalHash: `${fnv1aHex(bText)}-${fnv1aHex(sText)}`,
      regions,
    };
    const round2 = (_k: string, v: unknown): unknown => (typeof v === "number" ? Math.round(v * 100) / 100 : v);
    const summary = JSON.stringify(specs.map(stripSpecSummary), round2);
    built = { manifest: JSON.stringify(manifest), summary, files };
    key = nextKey;
    return built;
  };
};

const serveSpecRegions = (get: () => BuiltSpecRegions) => (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
  const m = /^\/world\/specs\/([^?]+)/.exec(req.url ?? "");
  if (!m) { next(); return; }
  const name = m[1]!;
  let data: BuiltSpecRegions;
  try {
    data = get();
  } catch {
    res.statusCode = 404;
    res.end();
    return;
  }
  const body = name === "manifest.json" ? data.manifest : name === "summary.json" ? data.summary : data.files.get(name);
  if (body === undefined) { res.statusCode = 404; res.end(); return; }
  res.setHeader("content-type", "application/json");
  res.setHeader("content-length", String(Buffer.byteLength(body)));
  if (req.method === "HEAD") { res.end(); return; }
  res.end(body);
};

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
  }, {
    name: "building-specs-regions",
    configureServer(server) { server.middlewares.use(serveSpecRegions(cachedSpecRegions())); },
    configurePreviewServer(server) { server.middlewares.use(serveSpecRegions(cachedSpecRegions())); },
    generateBundle() {
      const data = cachedSpecRegions()();
      this.emitFile({ type: "asset", fileName: "world/specs/manifest.json", source: data.manifest });
      this.emitFile({ type: "asset", fileName: "world/specs/summary.json", source: data.summary });
      for (const [file, json] of data.files) this.emitFile({ type: "asset", fileName: `world/specs/${file}`, source: json });
    },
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
