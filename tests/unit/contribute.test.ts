import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { snippet } from "../../src/ui/contributeText";

it("writes the prompt for each tool from what the visitor typed", () => {
  expect(snippet("make", "mac", "claude", "building", "  Olin\nHall ")).toBe("/contribute I want to model this building: Olin Hall");
  expect(snippet("make", "mac", "codex", "feature", "")).toMatch(/^\$contribute I want to add a feature: \w/);
  expect(snippet("install", "windows", "claude")).toContain("install.ps1");
});

it("points at skills that exist for both tools", () => {
  for (const dir of [".claude", ".agents"]) for (const skill of ["contribute", "review-pr"]) {
    const path = `${dir}/skills/${skill}/SKILL.md`;
    expect(existsSync(path), path).toBe(true);
    expect(readFileSync(path, "utf8")).toMatch(new RegExp(`^---\nname: ${skill}\n`));
  }
});
