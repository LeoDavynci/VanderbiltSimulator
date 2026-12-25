import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { background } from "../../src/systems/ambientAudioMath";
import { renderBroadway } from "../../src/systems/broadwayMusic";

it("keeps campus nature, outdoor Broadway, bar music and dedicated indoor shows separate", () => {
  expect(background(true, false, false)).toBe("nature");
  expect(background(false, false, false)).toBe("street");
  expect(background(false, true, true)).toBe("bar");
  expect(background(false, true, false)).toBe("quiet");
  expect(background(true, true, false)).toBe("quiet");
});

it("renders 32 bars of finite, audible audio with headroom", () => {
  const track = renderBroadway(), { sampleRate, bpm } = CONFIG.audio.broadway;
  expect(track.length).toBe(128*Math.round(sampleRate*60/bpm));
  let peak = 0, energy = 0;
  for (const v of track) {
    peak = Math.max(peak,Math.abs(v));
    energy += v*v;
  }
  expect(peak).toBeLessThan(1);
  expect(Math.sqrt(energy/track.length)).toBeGreaterThan(0.03);
});
