// Compact vertex attributes for the big chunk meshes: a normal and a color take 4 bytes each instead of 12 and 16. No Babylon here, the workers pack too.

/** Unit normals as signed bytes, 4 per vertex because attributes must start on a 4 byte boundary. */
export function packNormals(n: ArrayLike<number>): Int8Array {
  const out = new Int8Array(n.length / 3 * 4);
  for (let i = 0, o = 0; i < n.length; i += 3, o += 4) {
    out[o] = Math.round(n[i]! * 127); out[o + 1] = Math.round(n[i + 1]! * 127); out[o + 2] = Math.round(n[i + 2]! * 127);
  }
  return out;
}

/** RGBA as bytes. A mesh with any color brighter than 1 (some window panes) stays in floats, bytes would dim it. */
export function packColors(c: ArrayLike<number>): Uint8Array | Float32Array {
  const out = new Uint8Array(c.length);
  for (let i = 0; i < c.length; i++) {
    if (c[i]! > 1) return new Float32Array(c);
    out[i] = Math.round(c[i]! * 255);
  }
  return out;
}
