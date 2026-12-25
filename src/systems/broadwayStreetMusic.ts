// Original club ambience heard through the walls on Lower Broadway.
import { street } from "../../shared/broadway/frame";
import { lotPoint, LOTS } from "../../shared/broadway/lots";
import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";

const M = CONFIG.audio.broadway;
const doors = LOTS.filter(l => /bar|saloon|honky|club|tootsie|lucky|casa rosa|whiskey|32 bridge|posty's/i.test(l.name))
  .flatMap(l => l.doors.map(d => street(...lotPoint(l, d.x))));

/** Let a little more of the treble through as the player passes a venue. */
export function streetMix({ x, z }: { x: number; z: number }) {
  let distance = Infinity;
  for (const [a, b] of doors) distance = Math.min(distance, (x-a)**2 + (z-b)**2);
  const near = 1 / (1 + distance / M.doorM**2);
  return {
    gain: M.streetGain * (1 + near) / (1 + distance / M.blockM**2),
    hz: M.streetHz + (M.doorHz - M.streetHz) * near,
  };
}

// Sustained voicings and an offbeat bass swell leave the foreground clear for dialogue.
const chords = [
  [33, 52, 59, 60, 67], [36, 52, 55, 62, 67], [41, 53, 57, 60, 64], [38, 53, 57, 60, 67],
  [33, 52, 55, 60, 64], [43, 50, 57, 59, 64], [38, 53, 57, 60, 65], [41, 52, 55, 60, 69],
] as const;

export function renderStreet(): Float32Array {
  const rate = M.sampleRate, beat = Math.round(60 * rate / M.clubBpm), tau = 2 * Math.PI;
  const track = new Float32Array(beat * chords.length * 8), rng = mulberry32(M.seed);
  const wave = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(tau*i/4096));
  const hz = (note: number) => 440 * 2 ** ((note-69)/12);
  const sin = (cycles: number) => wave[Math.floor(cycles*4096) & 4095]!;
  // Overlap the chord releases across the end of the loop.
  chords.forEach((chord, j) => {
    const offset = j * 8 * beat;
    for (const note of chord.slice(1)) {
      const step = hz(note)/rate;
      for (let i = 0; i < 10*beat; i++) {
        const k = (offset+i) % track.length, phase = i*step;
        const env = Math.min(1, i/beat, (10*beat-i)/(2*beat));
        track[k] = track[k]! + 0.027*env*(sin(phase) + 0.75*sin(phase*1.004) + 0.24*sin(phase*2));
      }
    }
  });
  let air = 0, room = 0;
  for (let i = 0; i < track.length; i++) {
    const pulse = Math.floor(i/beat), f = (i%beat)/beat, t = (i%beat)/rate;
    const bass = hz(chords[Math.floor(pulse/8)]![0])*t;
    const swell = Math.sin(Math.PI*f)**2;
    const low = swell*(0.155*sin(bass) + 0.079*sin(2*bass) + 0.035*sin(3*bass));
    const phase = 51*t + 2.25*(1-Math.exp(-36*t));
    const kick = (0.42*sin(phase) + 0.15*sin(2*phase) + 0.07*sin(3*phase))*Math.exp(-12*t)*Math.min(1, t*300);
    const noise = rng()*2-1;
    air += 0.16*(noise-air);
    room += 0.021*(air-room);
    const clap = pulse%2 ? 0.39*air*Math.exp(-17*t) : 0;
    const hat = f>0.5 ? 0.052*noise*Math.exp(-32*(f-0.5)) : 0;
    track[i] = track[i]!*(0.32+0.68*swell) + low + kick + clap + hat + 0.24*room;
  }
  return track;
}
