import { defineConfig, loadEnv } from "vite";
import tailwind from "@tailwindcss/vite";
import { localSaves } from "./local-saves";
export default defineConfig(({ command, mode }) => {
  const file = command === "serve" && loadEnv(mode, process.cwd(), "ADMIN_").ADMIN_CREDENTIAL_FILE;
  return {
    plugins: [tailwind(), file ? localSaves(file) : null],
    define: { "import.meta.env.LOCAL_SAVES": JSON.stringify(Boolean(file)) },
    server: { host: "127.0.0.1", cors: false, fs: { allow: [".", "../shared"] } },
  };
});
