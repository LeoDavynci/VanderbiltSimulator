/** Pure: rounds off flat shaded triangles that own their corners. A corner takes the mean of the faces that meet there within `cos` of its own, so real edges stay sharp. */
export function smoothNormals(positions: ArrayLike<number>, normals: ArrayLike<number>, cos: number): number[] {
  const at = new Map<string, number[]>(), n = positions.length / 3;
  const keys = Array.from({ length: n }, (_, i) => [0, 1, 2].map((k) => Math.round(positions[i * 3 + k]! * 1e4)).join());
  keys.forEach((k, i) => { const l = at.get(k); if (l) l.push(i); else at.set(k, [i]); });
  const out = new Array<number>(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [normals[i * 3]!, normals[i * 3 + 1]!, normals[i * 3 + 2]!];
    let sx = 0, sy = 0, sz = 0;
    for (const j of at.get(keys[i]!)!) {
      const a = normals[j * 3]!, b = normals[j * 3 + 1]!, c = normals[j * 3 + 2]!;
      if (a * x + b * y + c * z >= cos) { sx += a; sy += b; sz += c; }
    }
    const l = Math.hypot(sx, sy, sz) || 1;
    out[i * 3] = sx / l; out[i * 3 + 1] = sy / l; out[i * 3 + 2] = sz / l;
  }
  return out;
}
