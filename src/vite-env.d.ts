interface ImportMetaEnv { readonly GAME_DEPLOYMENT: string; readonly VITE_PRODUCTION_ORIGIN?: string; readonly DEV: boolean }
interface ImportMeta { readonly env: ImportMetaEnv }
declare module "*?raw" { const text: string; export default text; }
declare module "*.css";
