// npx tsx tools/review/scan.ts <pull request number>: facts and warnings about a pull request, read through the GitHub API.
// It never downloads or runs the pull request's code. Used by the review-pr skill.
import { execFileSync } from "node:child_process";
import { warnings, type PrFile } from "./rules";

const REPO = "LeoDavynci/VanderbiltSimulator", MAX_FILES = 3000; // the API lists no more files than that
const number = process.argv[2] ?? "";
if (!/^\d+$/.test(number)) { console.error("usage: npx tsx tools/review/scan.ts <pull request number>"); process.exit(1); }
const gh = <T>(...args: string[]): T => JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28 })) as T;
const safe = (s: string): string => JSON.stringify(s); // names come from the contributor: no control characters in the terminal

interface Pull { title: string; user: { login: string }; author_association: string; head: { sha: string; ref: string; repo: { full_name: string } | null }; changed_files: number; additions: number; deletions: number; commits: number; mergeable_state: string; draft: boolean }
const pr = gh<Pull>("api", `repos/${REPO}/pulls/${number}`);
const files: PrFile[] = [];
for (let page = 1; files.length < Math.min(pr.changed_files, MAX_FILES); page++) {
  const more = gh<PrFile[]>("api", `repos/${REPO}/pulls/${number}/files?per_page=100&page=${page}`);
  if (!more.length) break;
  files.push(...more);
}
const { check_runs: checks } = gh<{ check_runs: { name: string; status: string; conclusion: string | null }[] }>("api", `repos/${REPO}/commits/${pr.head.sha}/check-runs`);

console.log(`#${number} ${safe(pr.title)}${pr.draft ? " (draft)" : ""}
by ${pr.user.login} (${pr.author_association.toLowerCase().replace(/_/g, " ")}) from ${pr.head.repo?.full_name ?? "a deleted fork"}
head commit ${pr.head.sha}
${pr.commits} commits, ${pr.changed_files} files, +${pr.additions} -${pr.deletions}, merge state: ${pr.mergeable_state}
checks: ${checks.map((c) => `${safe(c.name)} ${c.conclusion ?? c.status}`).join(", ") || "none have run on this commit"}

files:`);
for (const f of files) console.log(`  ${f.status.padEnd(9)}${safe(f.filename)}${f.previous_filename ? ` (was ${safe(f.previous_filename)})` : ""}`);
const found = warnings(files);
if (files.length < pr.changed_files || pr.changed_files >= MAX_FILES) found.unshift({ file: "(all)", why: "too many files to list: ask for it to be split" });
console.log(found.length ? `\n${found.length} warnings. A warning is a place to look, not proof of harm:` : "\nno warnings. Still read the diff.");
for (const w of found) console.log(`  ${safe(w.file)}${w.line ? `:${w.line}` : ""}  ${w.why}`);
