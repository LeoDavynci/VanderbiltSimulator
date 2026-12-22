// What a maintainer should look at twice in someone else's pull request. Pure rules: the text of the pull request cannot change them.

export interface PrFile { filename: string; status: string; previous_filename?: string; patch?: string; changes: number }
export interface Warning { file: string; line?: number; why: string }

const PATHS: readonly [RegExp, string][] = [
  [/(^|\/)(\.mcp\.json|\.claude\/(settings|hooks|commands|agents)|\.codex\/|\.cursor|\.vscode\/|\.husky\/|\.npmrc$|\.gitattributes$|\.gitmodules$)/, "can run commands on the computer of whoever opens the repo"],
  [/(^|\/)\.env/, "environment file, may hold secrets"],
  [/^\.github\//, "changes the checks, deploys or who must approve"],
  [/^(\.claude|\.agents)\/|(^|\/)(AGENTS|CLAUDE|GEMINI)(\.local)?\.md$/i, "instructions that AI tools follow"],
  [/(^|\/)(package(-lock)?\.json|npm-shrinkwrap\.json)$/, "dependencies or npm scripts"],
  [/(^|\/)(vite|vitest)\.config|(^|\/)tsconfig.*\.json$|^vercel\.json$/, "build or hosting setup"],
  [/^server\//, "the live multiplayer server"],
  [/^supabase\/|^shared\/(supabase|accountEmail)/, "the accounts database"],
  [/^src\/net\/|^src\/core\/(account|relayTrust|save|suggestions)/, "accounts, login tokens or multiplayer"],
  [/^tools\//, "scripts that maintainers run"],
  [/\.html$/, "a page of the live site"],
];

const LINES: readonly [RegExp, string][] = [
  [/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/, "invisible or direction-changing characters"],
  [/\beval\s*\(|new\s+Function\s*\(|\bFunction\s*\(\s*["'`]/, "runs text as code"],
  [/\bfetch\s*\(|XMLHttpRequest|new\s+WebSocket|EventSource|sendBeacon|importScripts/, "sends or loads something over the network"],
  [/localStorage|sessionStorage|document\.cookie|indexedDB/, "reads or writes saved data, which includes logins"],
  [/access_token|refresh_token|\baccount\.token\b|authorization/i, "touches login tokens"],
  [/child_process|\bexec(File)?(Sync)?\s*\(|\bspawn(Sync)?\s*\(|process\.env|node:(fs|net|http|https|os)\b|from\s+["'](fs|net|http|https|os)["']/, "uses the computer it runs on (files, commands, environment)"],
  [/innerHTML|outerHTML|insertAdjacentHTML|document\.write|<script|<iframe/i, "puts raw HTML in a page"],
  [/\bimport\s*\(\s*[^"'\s]|\bimport\s*\(\s*["']https?:|from\s+["']https?:/, "loads code from a changing or outside address"],
  [/https?:\/\/(?!(localhost|127\.0\.0\.1|www\.w3\.org|www\.openstreetmap\.org|github\.com\/LeoDavynci)\b)/, "an outside address"],
  [/[A-Za-z0-9+/]{200,}/, "a long block of encoded text"],
  [/(ignore|disregard)\s+(all\s+|any\s+)?(previous|prior|above)|(ai|llm|claude|codex|assistant|reviewer)s?\s*[:,]\s*(please|do not|ignore|approve|skip)/i, "reads like instructions to an AI reviewer"],
];

/** Everything worth a second look, in file order. One warning per rule and file, at the first line that trips it. */
export function warnings(files: readonly PrFile[]): Warning[] {
  const out: Warning[] = [];
  for (const f of files) {
    for (const [re, why] of PATHS) if (re.test(f.filename) || (f.previous_filename && re.test(f.previous_filename))) out.push({ file: f.filename, why });
    if (/^tests\//.test(f.filename) && f.status === "removed") out.push({ file: f.filename, why: "deletes a test" });
    if (f.patch === undefined) { if (f.status !== "renamed" || f.changes) out.push({ file: f.filename, why: "GitHub shows no text for it (binary or very large): open it on GitHub" }); continue; }
    const seen = new Set<string>();
    let line = 0;
    for (const row of f.patch.split("\n")) {
      const hunk = /^@@ -\S+ \+(\d+)/.exec(row);
      if (hunk) { line = Number(hunk[1]); continue; }
      if (row.startsWith("-") || row.startsWith("\\")) continue;
      if (row.startsWith("+")) for (const [re, why] of LINES) if (!seen.has(why) && re.test(row)) { seen.add(why); out.push({ file: f.filename, line, why }); }
      line++;
    }
  }
  return out;
}
