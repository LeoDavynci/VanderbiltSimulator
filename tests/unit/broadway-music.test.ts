import { renderStreet, streetMix } from "../../src/systems/broadwayStreetMusic";
import { street } from "../../shared/broadway/frame";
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

it("opens up the club sound at Aldean's door and fades away from the block", () => {
  const mix = (w: number) => {
    const [x,z] = street(83.55,w);
    return streetMix({ x,z });
  };
  const entrance = mix(15.5), road = mix(0), away = mix(160);
  expect(entrance.gain).toBeGreaterThan(road.gain);
  expect(entrance.hz).toBeGreaterThan(road.hz);
  expect(away.gain).toBeLessThan(road.gain/5);
});

it("renders a clean club loop with a downbeat on every beat", () => {
  const track = renderStreet(), { sampleRate, clubBpm } = CONFIG.audio.broadway;
  const beat = Math.round(sampleRate*60/clubBpm);
  expect(track.length).toBe(64*beat);
  for (let i = 0; i < track.length; i += beat) {
    const peak = track.subarray(i,i+beat).reduce((p,v) => Math.max(p,Math.abs(v)),0);
    expect(peak).toBeGreaterThan(0.25);
    expect(peak).toBeLessThan(1);
  }
});
