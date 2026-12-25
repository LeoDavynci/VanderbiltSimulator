import { describe, expect, it } from "vitest";
import { formatLap } from "../../src/modes/kartRules";
import { KART_TOP_SIZE } from "../../src/net/kart";
import type { RaceTime } from "../../src/net/race";
import { paintRecords } from "../../src/ui/kartHud";

interface Draw { text: string; x: number; y: number }

function fakeContext(width: number, height: number): { ctx: CanvasRenderingContext2D; draws: Draw[] } {
  const draws: Draw[] = [];
  const ctx = {
    canvas: { width, height },
    fillStyle: "",
    font: "",
    textAlign: "left",
    textBaseline: "middle",
    fillRect() {},
    fillText(text: string, x: number, y: number) { draws.push({ text, x, y }); },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, draws };
}

describe("paintRecords", () => {
  it("shows the empty state when nobody has set a lap", () => {
    const { ctx, draws } = fakeContext(1024, 576);
    paintRecords(ctx, []);
    expect(draws.map((d) => d.text)).toContain("Nobody yet.");
  });

  it("draws the top ten fastest drivers inside the screen bounds", () => {
    const top: RaceTime[] = Array.from({ length: KART_TOP_SIZE + 2 }, (_, i) => ({ name: `Driver ${i + 1}`, sec: 25 + i * 0.5 }));
    const { ctx, draws } = fakeContext(1024, 576);
    paintRecords(ctx, top);
    const texts = draws.map((d) => d.text);
    for (let i = 0; i < KART_TOP_SIZE; i++) {
      expect(texts).toContain(String(i + 1));
      expect(texts).toContain(`Driver ${i + 1}`);
      expect(texts).toContain(formatLap(25 + i * 0.5));
    }
    expect(texts).not.toContain(`Driver ${KART_TOP_SIZE + 1}`);
    for (const d of draws) {
      expect(d.y).toBeGreaterThan(0);
      expect(d.y).toBeLessThan(576);
    }
  });
});
