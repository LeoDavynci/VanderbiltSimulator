import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig } from "vitest/config";

// buildings/index.html is served at /buildings/; also accept the URL without the slash.
const buildingsRoute = (req: IncomingMessage, _res: ServerResponse, next: () => void): void => {
  if (req.url && /^\/buildings(\?|$)/.test(req.url)) req.url = "/buildings/index.html";
  next();
};

export default defineConfig(({ command, mode }) => ({
  define: {
    "import.meta.env.GAME_DEPLOYMENT": JSON.stringify(
      command === "build" && mode === "production" ? process.env.VERCEL_ENV || "" : "development",
    ),
  },
  plugins: [{
    name: "buildings-page",
    configureServer(server) { server.middlewares.use(buildingsRoute); },
    configurePreviewServer(server) { server.middlewares.use(buildingsRoute); },
  }],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rolldownOptions: { input: { main: "index.html", buildings: "buildings/index.html" } },
  },
  test: { include: ["tests/unit/**/*.test.ts"] },
}));
