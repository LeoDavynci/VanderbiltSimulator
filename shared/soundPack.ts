// Every recorded sound in one file, so a visit makes one request instead of a hundred. vite.config.ts writes it, src/core/recordings.ts reads it.
// Layout: index length (uint32, little endian), a JSON list of [name, bytes], then the files back to back.

export function packSounds(files: readonly (readonly [string, Uint8Array])[]): Uint8Array<ArrayBuffer> {
  const index = new TextEncoder().encode(JSON.stringify(files.map(([name, data]) => [name, data.length])));
  const out = new Uint8Array(4 + index.length + files.reduce((n, [, data]) => n + data.length, 0));
  new DataView(out.buffer).setUint32(0, index.length, true);
  out.set(index, 4);
  let at = 4 + index.length;
  for (const [, data] of files) { out.set(data, at); at += data.length; }
  return out;
}

/** Each file is a copy, because decodeAudioData takes the buffer it is given. */
export function unpackSounds(pack: ArrayBuffer): Map<string, () => ArrayBuffer> {
  const size = new DataView(pack).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, size))) as [string, number][];
  let at = 4 + size;
  return new Map(index.map(([name, length]) => {
    const start = at;
    at += length;
    return [name, () => pack.slice(start, start + length)];
  }));
}
