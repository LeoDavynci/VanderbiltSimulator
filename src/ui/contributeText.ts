// The commands and prompts on the /contribute page, for each computer and AI tool. No DOM here, so they can be tested.
export type Os = "mac" | "windows";
export type Tool = "claude" | "codex";
export type Kind = keyof typeof KINDS;
export type Snippet = "install" | "start" | "setup" | "manual" | "open" | "make" | "send" | "review" | "stuck";
export type SnippetTarget = "shell" | "prompt";

const REPO = "LeoDavynci/VanderbiltSimulator", FOLDER = "VanderbiltSimulator";

/** What people can make: short title, menu text, question under it, example, prompt prefix, and whether maintainer approval is required first. */
export const KINDS = {
  building: { short: "Model a building", label: "model a building", ask: "Which building?", example: "Olin Hall", start: "I want to model this building:", needsApproval: false },
  improve: { short: "Improve a building", label: "improve a building", ask: "Which building, and what is wrong with it?", example: "Rand Hall, the steps on the south side are too steep", start: "I want to improve a building that is already in the game:", needsApproval: false },
  inside: { short: "Build an interior", label: "make the inside of a building", ask: "Which building, and which part?", example: "Buttrick Hall, the ground floor", start: "I want to make the inside of a building:", needsApproval: false },
  feature: { short: "Add a feature", label: "add a feature", ask: "What would a player see and do?", example: "Skateboards you can pick up outside Rand", start: "I want to add a feature:", needsApproval: true },
  fix: { short: "Fix a bug", label: "fix a bug", ask: "What goes wrong, and where?", example: "I fall through the stairs behind Wilson Hall", start: "I want to fix a bug:", needsApproval: false },
} as const;

/** Where each copyable box gets pasted, so the UI can label terminal commands separately from AI prompts. */
export const SNIPPET_TARGET: Record<Snippet, SnippetTarget> = {
  install: "shell",
  start: "shell",
  setup: "prompt",
  manual: "shell",
  open: "shell",
  make: "prompt",
  send: "prompt",
  review: "prompt",
  stuck: "prompt",
};

const INSTALL: Record<Tool, Record<Os, string>> = {
  claude: { mac: "curl -fsSL https://claude.ai/install.sh | bash", windows: "irm https://claude.ai/install.ps1 | iex" },
  codex: { mac: "curl -fsSL https://chatgpt.com/codex/install.sh | sh", windows: "winget install OpenJS.NodeJS.LTS\n# close this window, open a new one, then:\nnpm install -g @openai/codex" },
};

/** Human label for where a snippet should be pasted. */
export function snippetLabel(id: Snippet, os: Os, tool: Tool): string {
  if (SNIPPET_TARGET[id] === "shell") return os === "windows" ? "PowerShell" : "Terminal";
  return tool === "claude" ? "Claude Code prompt" : "Codex prompt";
}

/** Counts completed steps and finds the first unchecked step index (-1 if all done). */
export function stepProgress(done: readonly boolean[], total: number): { completed: number; total: number; percent: number; nextIndex: number } {
  let completed = 0;
  let nextIndex = -1;
  for (let i = 0; i < total; i++) {
    if (done[i]) completed++;
    else if (nextIndex === -1) nextIndex = i;
  }
  return { completed, total, percent: total > 0 ? Math.round((completed / total) * 100) : 0, nextIndex };
}

/** The text of one box. `what` is what the visitor typed, on one line. */
export function snippet(id: Snippet, os: Os, tool: Tool, kind: Kind = "building", what = ""): string {
  const skill = tool === "claude" ? "/contribute" : "$contribute";
  switch (id) {
    case "install": return INSTALL[tool][os];
    case "start": return tool;
    case "setup": return `Set up my computer to contribute to the GitHub project ${REPO}. I am new to this, so explain each step in one plain sentence and ask before you install anything.
1. Install Git, Node.js (the LTS version) and the GitHub CLI (gh) if they are missing${os === "mac" ? ", with Homebrew if I have it" : ", with winget"}.
2. If "gh auth status" says I am not signed in, tell me to open a second terminal window and run "gh auth login" there, choosing GitHub.com, HTTPS and the web browser. Wait until I say it worked.
3. In my home folder, run "gh repo fork ${REPO} --clone". Then run "npm ci" inside the new ${FOLDER} folder.
4. Tell me the full path of that folder, and stop there.`;
    case "manual": return `${os === "mac" ? "brew install git node gh" : "winget install Git.Git\nwinget install OpenJS.NodeJS.LTS\nwinget install --id GitHub.cli --source winget\n# close this window and open a new one, then:"}
gh auth login
cd ~
gh repo fork ${REPO} --clone
cd ${FOLDER}
npm ci`;
    case "open": return `cd ~/${FOLDER}\n${tool}`;
    case "make": return `${skill} ${KINDS[kind].start} ${what.replace(/\s+/g, " ").trim() || KINDS[kind].example}`;
    case "send": return `${skill} I am happy with it. Check everything and send it.`;
    case "review": return `${skill} Address the review on my pull request.`;
    case "stuck": return `${skill} I am stuck. Here is what I see on screen:\n`;
  }
}
