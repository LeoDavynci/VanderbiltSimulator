import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { SNIPPET_TARGET, snippet, snippetLabel, stepProgress, type Snippet } from "../../src/ui/contributeText";

it("writes the prompt for each tool from what the visitor typed", () => {
  expect(snippet("make", "mac", "claude", "building", "  Olin\nHall ")).toBe("/contribute I want to model this building: Olin Hall");
  expect(snippet("make", "mac", "codex", "feature", "")).toMatch(/^\$contribute I want to add a feature: \w/);
  expect(snippet("install", "windows", "claude")).toContain("install.ps1");
});

it("labels every snippet by where the visitor pastes it", () => {
  const ids = Object.keys(SNIPPET_TARGET) as Snippet[];
  expect(ids.sort()).toEqual(["install", "make", "manual", "open", "review", "send", "setup", "start", "stuck"]);
  expect(snippetLabel("install", "mac", "claude")).toBe("Terminal");
  expect(snippetLabel("install", "windows", "codex")).toBe("PowerShell");
  expect(snippetLabel("setup", "mac", "claude")).toBe("Claude Code prompt");
  expect(snippetLabel("make", "windows", "codex")).toBe("Codex prompt");
  expect(snippet("stuck", "mac", "codex")).toMatch(/^\$contribute I am stuck/);
});

it("computes progress and the next unchecked step", () => {
  expect(stepProgress([], 7)).toEqual({ completed: 0, total: 7, percent: 0, nextIndex: 0 });
  expect(stepProgress([true, true, false, true], 7)).toEqual({ completed: 3, total: 7, percent: 43, nextIndex: 2 });
  expect(stepProgress(Array(7).fill(true) as boolean[], 7)).toEqual({ completed: 7, total: 7, percent: 100, nextIndex: -1 });
});

it("points at skills that exist for both tools", () => {
  for (const dir of [".claude", ".agents"]) for (const skill of ["contribute", "review-pr"]) {
    const path = `${dir}/skills/${skill}/SKILL.md`;
    expect(existsSync(path), path).toBe(true);
    expect(readFileSync(path, "utf8")).toMatch(new RegExp(`^---\nname: ${skill}\n`));
  }
});
