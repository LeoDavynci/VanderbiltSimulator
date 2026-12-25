// Loads recorded sounds for any audio system. A file that does not load is left out, so its caller falls back to the sound made in code.
import { unpackSounds } from "../../shared/soundPack";
import { CONFIG } from "./config";

let pack: Promise<Map<string, () => ArrayBuffer>> | undefined;

/** The pack is downloaded once. A failed download is forgotten, so the next bank asked for tries again. */
const sounds = (): Promise<Map<string, () => ArrayBuffer>> => pack ??= fetch("/sfx.bin")
  .then(async (r) => {
    if (!r.ok) throw new Error(`sfx.bin: ${r.status}`);
    return unpackSounds(await r.arrayBuffer());
  })
  .catch((e: unknown) => { pack = undefined; throw e; });

/** File names for a bank of variations: takes("punch", 4) is punch-1.ogg to punch-4.ogg. */
export const takes = (name: string, count: number): readonly string[] => Array.from({ length: count }, (_, i) => `${name}-${i + 1}.ogg`);

export type Banks<K extends string> = Partial<Record<K, AudioBuffer[]>>;

/** Downloads and decodes the banks in `only` (all of them by default), filling `into` as each arrives. */
export async function loadBanks<K extends string>(ctx: BaseAudioContext, files: Readonly<Record<K, readonly string[]>>, into: Banks<NoInfer<K>>, only: readonly NoInfer<K>[] = Object.keys(files) as K[]): Promise<void> {
  await Promise.all(only.map(async (k) => {
    const list = await Promise.all(files[k].map(async (f) => {
      try { return await ctx.decodeAudioData((await sounds()).get(f)!()); } catch { return null; }
    }));
    into[k] = list.filter((b): b is AudioBuffer => b !== null);
  }));
}

export const pick = <T,>(a: readonly T[]): T | undefined => a[Math.floor(Math.random() * a.length)];

/** A multiplier near 1, so the same recording never sounds quite the same twice. */
export const vary = (by: number): number => 1 + (Math.random() * 2 - 1) * by;

/** Plays one take from a bank. False when there is none, and the caller makes the sound in code instead. */
export function playTake(out: AudioNode, bank: readonly AudioBuffer[] | undefined, gain: number, { at = 0, rate = 1, spread = CONFIG.audio.vary.rate }: { at?: number; rate?: number; spread?: number } = {}): boolean {
  const buffer = bank && pick(bank), ctx = out.context;
  if (!buffer) return false;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buffer; src.playbackRate.value = rate * vary(spread); g.gain.value = gain * vary(CONFIG.audio.vary.gain);
  src.connect(g).connect(out); src.start(at);
  return true;
}

/** A recording that repeats without a break, starting anywhere in it. */
export function loopTake(out: AudioNode, buffer: AudioBuffer, offset = Math.random() * buffer.duration): AudioBufferSourceNode {
  const src = out.context.createBufferSource();
  src.buffer = buffer; src.loop = true; src.connect(out); src.start(0, offset);
  return src;
}
