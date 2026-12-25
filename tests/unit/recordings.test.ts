import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { loadBanks, takes, vary, type Banks } from "../../src/core/recordings";
import { engineBlend } from "../../src/systems/playerAudioMath";

const DIR = "public/assets/audio/sfx";
const SYSTEMS = ["playerAudio", "campusAudio", "ambientAudio", "sportAudio"].map((f) => readFileSync(`src/systems/${f}.ts`, "utf8")).join("\n");
const wanted = [
  ...[...SYSTEMS.matchAll(/takes\("([\w-]+)", (\d+)\)/g)].flatMap((m) => takes(m[1]!, Number(m[2]))),
  ...[...SYSTEMS.matchAll(/\[((?:"[\w-]+\.(?:ogg|mp3)"(?:, )?)+)\]/g)].flatMap((m) => m[1]!.split(", ").map((s) => s.slice(1, -1))),
];

describe("recordings", () => {
  it("ships every file the audio systems ask for, credits it, and ships nothing else but the helicopter", () => {
    const shipped = readdirSync(DIR), credits = readFileSync("CREDITS.md", "utf8");
    expect(wanted.length).toBeGreaterThan(80);
    expect([...new Set(wanted)].sort()).toEqual(shipped.filter((f) => f !== "helicopter.mp3").sort());
    for (const f of shipped) expect([f, f.replace(/-[LR]?\d+(\.\w+)$/, "-*$1")].some((n) => credits.includes(`sfx/${n}`)), f).toBe(true);
  });

  it("numbers takes from 1 and keeps variation near 1", () => {
    expect(takes("punch", 2)).toEqual(["punch-1.ogg", "punch-2.ogg"]);
    for (let i = 0; i < 50; i++) expect(Math.abs(vary(CONFIG.audio.vary.rate) - 1)).toBeLessThanOrEqual(CONFIG.audio.vary.rate);
  });

  it("leaves out a file that does not load instead of failing", async () => {
    const real = globalThis.fetch;
    globalThis.fetch = ((url: string) => url.includes("bad") ? Promise.reject(new Error("offline")) : Promise.resolve(new Response(new ArrayBuffer(4)))) as typeof fetch;
    try {
      const into: Banks<"a" | "b" | "c"> = {}, buffer = {} as AudioBuffer, ctx = { decodeAudioData: () => Promise.resolve(buffer) } as unknown as BaseAudioContext;
      await loadBanks(ctx, { a: ["ok.ogg", "bad.ogg"], b: ["bad.ogg"], c: ["ok.ogg"] }, into, ["a", "b"]);
      expect(into).toEqual({ a: [buffer], b: [] });
    } finally { globalThis.fetch = real; }
  });
});

describe("engine recordings", () => {
  const [from, to] = CONFIG.audio.engine.blendHz;
  it("idles on one, revs on the other, and stays as loud in between", () => {
    expect(engineBlend(CONFIG.audio.engine.baseHz, from, to)).toEqual({ idle: 1, rev: 0 });
    expect(engineBlend(100, from, to).rev).toBeCloseTo(1);
    for (let hz = 20; hz < 110; hz += 5) { const b = engineBlend(hz, from, to); expect(b.idle ** 2 + b.rev ** 2).toBeCloseTo(1); }
  });
});
