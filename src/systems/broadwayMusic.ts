// Original two-step for Lower Broadway. Render each instrument sample once, then mix a seamless 32-bar loop.
import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";

const M = CONFIG.audio.broadway, rate = M.sampleRate;
const roots = [38, 38, 43, 38, 47, 43, 45, 45, 38, 42, 43, 43, 38, 45, 38, 45];
const fills = [
  [66, 69, 71, 69, 64, 62, -1, 66],
  [74, -1, 71, 69, 67, -1, 66, 64],
  [69, 66, -1, 62, 64, 66, 69, -1],
  [71, -1, 69, 66, 64, -1, -1, 61],
];

export function renderBroadway(): Float32Array {
  const beat = Math.round(rate * 60 / M.bpm), track = new Float32Array(beat * 128);
  const random = mulberry32(M.seed);
  const sample = (sec: number, wave: (t: number) => number) => {
    const data = new Float32Array(Math.round(rate * sec));
    for (let i = 0; i < data.length; i++) data[i] = wave(i / rate);
    return data;
  };
  const kick = sample(0.32, t => Math.sin(2*Math.PI*(53*t + 2.3*(1-Math.exp(-44*t)))) * Math.exp(-19*t));
  const brush = sample(0.17, t => (random()*2-1 + 0.4*Math.sin(1170*t)) * Math.exp(-36*t));
  let last = 0;
  const hat = sample(0.07, t => {
    const n = random()-0.5, v = n-last;
    last = n;
    return v * Math.exp(-85*t);
  });
  // Plucked strings, with a short pitch scoop on the lead and a brighter attack than sustain.
  const strings = new Map<string, Float32Array>();
  function pluck(note: number, voice: "bass" | "lead" | "chop") {
    const key = note + voice, cached = strings.get(key);
    if (cached) return cached;
    const hz = 440 * 2 ** ((note-69)/12), lead = voice === "lead", bass = voice === "bass";
    const tone = sample(lead ? 0.83 : bass ? 0.48 : 0.19, t => {
      const phase = 2*Math.PI*hz*(t + (lead ? 0.0014*(Math.exp(-32*t)-1) : 0));
      const attack = Math.min(1,t*320), decay = Math.exp(-(lead ? 8 : bass ? 12 : 35)*t);
      return attack*decay*(Math.sin(phase) + 0.38*Math.sin(2*phase) +
        Math.exp(-16*t)*(0.32*Math.sin(3*phase) + 0.21*Math.sin(5*phase)));
    });
    strings.set(key,tone);
    return tone;
  }
  function mix(sound: Float32Array, at: number, gain: number) {
    let k = Math.round(at*beat) % track.length;
    for (let i = 0; i < sound.length; i++) {
      track[k] = track[k]! + sound[i]!*gain;
      if (++k === track.length) k = 0;
    }
  }
  for (let bar=0; bar<32; bar++) {
    const root = roots[bar % roots.length]!, third = root === 47 || root === 42 ? 3 : 4;
    const phrase = fills[(Math.floor(bar/2) + Math.floor(bar/16)) % fills.length]!;
    for (let i=0; i<4; i++) {
      const at = bar*4+i;
      mix(hat,at,0.065);
      mix(hat,at+0.62,0.04);
      if (i%2 === 0) {
        mix(kick,at,0.24);
        mix(pluck(root + (i ? (root > 42 ? -5 : 7) : 0),"bass"),at,0.28);
      } else {
        mix(brush,at,0.17);
        [12,12+third,19,24].forEach((n,j) => mix(pluck(root+n,"chop"),at+j*0.019,0.068));
      }
      if (bar%2 === 1 || (bar>=16 && i>=2)) {
        for (const off of [0,1]) {
          const note = phrase[i*2+off]!;
          if (note < 0) continue;
          const lead = pluck(note + (bar%2 ? 0 : -12),"lead");
          mix(lead,at+off*0.62,0.17);
          mix(lead,at+off*0.62+0.205,0.038);
        }
      }
    }
  }
  return track;
}
