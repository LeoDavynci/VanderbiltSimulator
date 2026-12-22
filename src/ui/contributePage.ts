// The /contribute page: fills in the commands for the visitor's computer and AI tool, and remembers which steps they ticked.
// It is its own Vite entry (contribute/index.html) and does not load the game.
import { KINDS, snippet, type Kind, type Os, type Snippet, type Tool } from "./contributeText";

const KEY = "contribute-guide";
interface Saved { os: Os; tool: Tool; kind: Kind; what: string; done: boolean[] }
const state: Saved = { os: /Win/.test(navigator.userAgent) ? "windows" : "mac", tool: "claude", kind: "building", what: "", done: [] };
try {
  const s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>;
  if (s.os === "mac" || s.os === "windows") state.os = s.os;
  if (s.tool === "claude" || s.tool === "codex") state.tool = s.tool;
  if (s.kind && Object.hasOwn(KINDS, s.kind)) state.kind = s.kind;
  if (typeof s.what === "string") state.what = s.what;
  if (Array.isArray(s.done)) state.done = s.done.map((d) => d === true);
} catch { /* a fresh guide */ }

const all = <T extends HTMLElement>(q: string): T[] => [...document.querySelectorAll<T>(q)];
const kind = document.querySelector<HTMLSelectElement>("#kind")!, what = document.querySelector<HTMLTextAreaElement>("#what")!;
const label = document.querySelector<HTMLElement>("#what-label")!;
const boxes = all<HTMLInputElement>(".step input[type=checkbox]");

for (const [value, k] of Object.entries(KINDS)) kind.add(new Option(k.label, value));
for (const box of all(".code")) {
  const pre = document.createElement("pre"), copy = document.createElement("button");
  copy.textContent = "Copy";
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(pre.textContent ?? ""); copy.textContent = "Copied"; }
    catch { getSelection()?.selectAllChildren(pre); copy.textContent = "Press Ctrl or Cmd C"; } // no clipboard permission: leave it selected
    setTimeout(() => { copy.textContent = "Copy"; }, 1500);
  };
  box.append(pre, copy);
}

function draw(): void {
  for (const b of all("[data-os]")) b.setAttribute("aria-pressed", String(b.dataset.os === state.os));
  for (const b of all("[data-tool]")) b.setAttribute("aria-pressed", String(b.dataset.tool === state.tool));
  for (const e of all("[data-for]")) e.hidden = e.dataset.for !== state.os && e.dataset.for !== state.tool;
  for (const c of all("[data-code]")) c.querySelector("pre")!.textContent = snippet(c.dataset.code as Snippet, state.os, state.tool, state.kind, state.what);
  label.textContent = KINDS[state.kind].ask;
  what.placeholder = KINDS[state.kind].example;
  boxes.forEach((b, i) => { b.checked = state.done[i] ?? false; b.closest(".step")!.classList.toggle("done", b.checked); });
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: nothing is remembered */ }
}

for (const b of all("[data-os]")) b.onclick = () => { state.os = b.dataset.os as Os; draw(); };
for (const b of all("[data-tool]")) b.onclick = () => { state.tool = b.dataset.tool as Tool; draw(); };
kind.value = state.kind;
what.value = state.what;
kind.onchange = () => { state.kind = kind.value as Kind; draw(); };
what.oninput = () => { state.what = what.value; draw(); };
boxes.forEach((b, i) => { b.onchange = () => { state.done[i] = b.checked; draw(); }; });
draw();
