import { expect, it } from "vitest";
import { BROADWAY, BARK_LINES, pickLine, type BarkKind } from "../../src/npc/barkLines";
import { BROADWAY_EXCHANGES, EXCHANGES, fitting } from "../../src/npc/overheard";
import { Overheard } from "../../src/systems/overheard";

it("has distinct Broadway reactions for every crowd trigger", () => {
  for (const kind of Object.keys(BARK_LINES) as BarkKind[]) {
    const first = pickLine(kind, () => 0, -1, BROADWAY);
    const second = pickLine(kind, () => 0, first, BROADWAY);
    expect(first).not.toBe(second);
    expect(BROADWAY.list[first]!.kind).toBe(kind);
    expect(BARK_LINES[kind]).not.toContain(BROADWAY.list[first]!.text);
  }
});

it("switches overheard conversations on travel, including mid-exchange", () => {
  const p = { x: 0, z: 0 }, heard: string[] = [];
  const system = new Overheard({ talkers: () => [[0, 1]], cue: () => true },
    (_, text) => { heard.push(text); return true; }, () => p, () => false, () => ["rain"]);
  for (const x of [0, 2300, 0]) {
    p.x = x;
    system.update(60);
    const starts = fitting(2, ["rain"], x ? BROADWAY_EXCHANGES : EXCHANGES).map(e => e.lines[0]![1]);
    expect(starts).toContain(heard.at(-1));
  }
});
