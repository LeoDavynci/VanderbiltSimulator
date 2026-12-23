// The /contribute page: fills in the commands for the visitor's computer and AI tool, tracks progress, and remembers state.
// It is its own Vite entry (contribute/index.html) and does not load the game.
import { KINDS, SNIPPET_TARGET, snippet, snippetLabel, stepProgress, type Kind, type Os, type Snippet, type Tool } from "./contributeText";

const KEY = "contribute-guide";
const THEME_KEY = "contribute-theme";
interface Saved { os: Os; tool: Tool; kind: Kind; what: string; done: boolean[] }

const state: Saved = {
  os: /Win/.test(navigator.userAgent) ? "windows" : "mac",
  tool: "claude",
  kind: "building",
  what: "",
  done: [],
};

try {
  const s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>;
  if (s.os === "mac" || s.os === "windows") state.os = s.os;
  if (s.tool === "claude" || s.tool === "codex") state.tool = s.tool;
  if (s.kind && Object.hasOwn(KINDS, s.kind)) state.kind = s.kind;
  if (typeof s.what === "string") state.what = s.what;
  if (Array.isArray(s.done)) state.done = s.done.map((d) => d === true);
} catch { /* a fresh guide */ }

const all = <T extends HTMLElement>(q: string): T[] => [...document.querySelectorAll<T>(q)];
const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const svgIcon = (paths: string, cls = "icon icon-sm"): SVGSVGElement => {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", cls);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = paths;
  return svg;
};

const ICONS = {
  copy: `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
  check: `<polyline points="20 6 9 17 4 12"/>`,
  terminal: `<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>`,
  prompt: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
  building: `<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 21v-4h6v4M8 7h1M15 7h1M8 11h1M15 11h1"/>`,
  improve: `<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>`,
  inside: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M9 12h12"/>`,
  feature: `<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>`,
  fix: `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>`,
  info: `<circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/>`,
  alert: `<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`,
};

const statusLive = byId("status");
const announce = (msg: string): void => {
  statusLive.textContent = "";
  requestAnimationFrame(() => { statusLive.textContent = msg; });
};

const kindGrid = byId("kind-grid");
const what = byId<HTMLTextAreaElement>("what");
const whatLabel = byId("what-label");
const charCount = byId("char-count");
const approvalNote = byId("approval-note");
const approvalText = byId("approval-text");
const setupSummary = byId("setup-summary");
const mobileSummary = byId("mobile-summary");
const topProgress = byId("top-progress");
const topProgressText = byId("top-progress-text");
const topMeterFill = byId("topbar-meter-fill");
const railProgressText = byId("rail-progress-text");
const railProgressFill = byId("rail-progress-fill");
const doneBanner = byId("done-banner");
const themeToggle = byId<HTMLButtonElement>("theme-toggle");
const resetBtn = byId<HTMLButtonElement>("reset-progress");
const resetBtnMobile = byId<HTMLButtonElement>("reset-progress-mobile");
const startAnother = byId<HTMLButtonElement>("start-another");

const steps = all<HTMLElement>(".step[data-step]");
const boxes = steps.map((s) => s.querySelector<HTMLInputElement>("input[type=checkbox]")!);
const navLinks = all<HTMLAnchorElement>("[data-nav]");

// Build Step 4 kind buttons
const kindButtons: HTMLButtonElement[] = [];
for (const [value, k] of Object.entries(KINDS) as [Kind, (typeof KINDS)[Kind]][]) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "kind-btn";
  btn.dataset.kind = value;
  btn.append(svgIcon(ICONS[value]), document.createTextNode(k.short));
  btn.onclick = () => {
    state.kind = value;
    draw();
    announce(`Selected ${k.short}.`);
  };
  kindGrid.append(btn);
  kindButtons.push(btn);
}

// Build typed code/prompt cards with header badge and accessible Copy button
interface CodeCardRef { id: Snippet; kindEl: HTMLElement; pre: HTMLPreElement }
const codeRefs: CodeCardRef[] = [];
for (const box of all("[data-code]")) {
  const id = box.dataset.code as Snippet;
  const target = SNIPPET_TARGET[id];
  const head = document.createElement("div");
  head.className = "code-head";

  const kindEl = document.createElement("span");
  kindEl.className = `code-kind${target === "prompt" ? " is-prompt" : ""}`;

  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "copy-btn";
  const setCopyState = (label: string, copied: boolean): void => {
    copy.classList.toggle("is-copied", copied);
    copy.replaceChildren(svgIcon(copied ? ICONS.check : ICONS.copy), document.createTextNode(label));
  };
  setCopyState("Copy", false);

  const pre = document.createElement("pre");
  let timer: number | undefined;
  copy.onclick = async () => {
    const text = pre.textContent ?? "";
    window.clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("Copied", true);
      announce(`${snippetLabel(id, state.os, state.tool)} copied to clipboard.`);
    } catch {
      getSelection()?.selectAllChildren(pre);
      setCopyState("Press Ctrl/Cmd+C", false);
      announce("Clipboard unavailable. Text selected so you can copy manually.");
    }
    timer = window.setTimeout(() => setCopyState("Copy", false), 1800);
  };

  head.append(kindEl, copy);
  box.append(head, pre);
  codeRefs.push({ id, kindEl, pre });
}

function draw(): void {
  const osName = state.os === "windows" ? "Windows" : "Mac";
  const toolName = state.tool === "claude" ? "Claude Code" : "Codex";

  for (const b of all("[data-os]")) b.setAttribute("aria-pressed", String(b.dataset.os === state.os));
  for (const b of all("[data-tool]")) b.setAttribute("aria-pressed", String(b.dataset.tool === state.tool));
  for (const e of all("[data-for]")) e.hidden = e.dataset.for !== state.os && e.dataset.for !== state.tool;

  setupSummary.textContent = `Showing ${osName} commands for ${toolName}. Everything updates live.`;

  for (const ref of codeRefs) {
    const target = SNIPPET_TARGET[ref.id];
    const label = snippetLabel(ref.id, state.os, state.tool);
    ref.kindEl.replaceChildren(svgIcon(target === "shell" ? ICONS.terminal : ICONS.prompt), document.createTextNode(label));
    ref.pre.textContent = snippet(ref.id, state.os, state.tool, state.kind, state.what);
  }

  const activeKind = KINDS[state.kind];
  for (const btn of kindButtons) btn.setAttribute("aria-pressed", String(btn.dataset.kind === state.kind));
  whatLabel.textContent = activeKind.ask;
  what.placeholder = activeKind.example;
  charCount.textContent = `${what.value.length} / ${what.maxLength}`;

  const needsApproval = activeKind.needsApproval;
  approvalNote.className = `callout ${needsApproval ? "warn" : "ok"}`;
  approvalNote.querySelector("svg")?.replaceWith(svgIcon(needsApproval ? ICONS.alert : ICONS.info, "icon"));
  approvalText.textContent = needsApproval
    ? "Approval needed first: wait for a maintainer to add the approved label on your issue before spending tokens building a feature. Once it is approved, paste the same Step 4 prompt again to start building."
    : "Ready to start: buildings, interiors, and bug fixes can begin right away.";

  const prog = stepProgress(state.done, steps.length);
  const doneAll = prog.completed === prog.total && prog.total > 0;
  const countLabel = `${prog.completed} of ${prog.total}`;

  topProgressText.textContent = countLabel;
  topProgress.classList.toggle("started", prog.completed > 0 && !doneAll);
  topProgress.classList.toggle("complete", doneAll);
  topMeterFill.style.width = `${prog.percent}%`;
  topMeterFill.classList.toggle("complete", doneAll);

  railProgressText.textContent = countLabel;
  railProgressFill.style.width = `${prog.percent}%`;
  railProgressFill.classList.toggle("complete", doneAll);
  mobileSummary.textContent = `${countLabel} steps done · saved in this browser.`;

  steps.forEach((stepEl, i) => {
    const checked = state.done[i] === true;
    const isNext = !checked && i === prog.nextIndex;
    boxes[i]!.checked = checked;
    stepEl.classList.toggle("is-done", checked);
    stepEl.classList.toggle("is-next", isNext);
  });

  navLinks.forEach((link) => {
    const idx = Number(link.dataset.nav);
    const checked = state.done[idx] === true;
    link.classList.toggle("is-done", checked);
    link.classList.toggle("is-next", !checked && idx === prog.nextIndex);
  });

  doneBanner.hidden = !doneAll;

  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: nothing is remembered */ }
}

// Wire OS and tool pickers
for (const b of all("[data-os]")) b.onclick = () => {
  state.os = b.dataset.os as Os;
  draw();
  announce(`Switched to ${state.os === "windows" ? "Windows" : "Mac"} commands.`);
};
for (const b of all("[data-tool]")) b.onclick = () => {
  state.tool = b.dataset.tool as Tool;
  draw();
  announce(`Switched to ${state.tool === "claude" ? "Claude Code" : "Codex"} prompts.`);
};

what.value = state.what;
what.oninput = () => { state.what = what.value; draw(); };

boxes.forEach((b, i) => {
  b.onchange = () => {
    state.done[i] = b.checked;
    draw();
    const prog = stepProgress(state.done, steps.length);
    announce(b.checked
      ? `Step ${i + 1} marked complete. ${prog.completed} of ${prog.total} done.`
      : `Step ${i + 1} marked incomplete. ${prog.completed} of ${prog.total} done.`);
  };
});

// Two-click inline reset (avoids disruptive confirm() dialog)
function wireReset(btn: HTMLButtonElement, idleLabel: string): void {
  let armTimer: number | undefined;
  let armed = false;
  const disarm = (): void => {
    armed = false;
    btn.classList.remove("confirming");
    btn.textContent = idleLabel;
  };
  btn.onclick = () => {
    window.clearTimeout(armTimer);
    if (!armed) {
      armed = true;
      btn.classList.add("confirming");
      btn.textContent = "Click again to reset";
      armTimer = window.setTimeout(disarm, 4000);
      return;
    }
    state.done = [];
    disarm();
    draw();
    announce("All step checkmarks cleared.");
  };
}
wireReset(resetBtn, "Reset progress");
wireReset(resetBtnMobile, "Reset");

startAnother.onclick = () => {
  state.done = [];
  state.what = "";
  what.value = "";
  draw();
  document.getElementById("step-4")?.scrollIntoView({ block: "start" });
  announce("Checklist cleared. Ready for your next contribution.");
};

// Theme toggle (persists independently of checklist state)
themeToggle.onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
  announce(`Switched to ${next} theme.`);
};

draw();

// Scroll-spy: highlight the step currently in view in the sticky Progress nav.
if ("IntersectionObserver" in window && navLinks.length > 0) {
  const visible = new Set<number>();
  const setCurrent = (idx: number): void => {
    navLinks.forEach((link) => {
      const active = Number(link.dataset.nav) === idx;
      link.classList.toggle("is-current", active);
      if (active) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
  };
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const idx = Number((entry.target as HTMLElement).dataset.step);
      if (entry.isIntersecting) visible.add(idx);
      else visible.delete(idx);
    }
    if (visible.size > 0) setCurrent(Math.min(...visible));
  }, { rootMargin: "-90px 0px -55% 0px", threshold: 0 });
  for (const stepEl of steps) observer.observe(stepEl);
}
