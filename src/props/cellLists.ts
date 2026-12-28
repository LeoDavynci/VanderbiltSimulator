// Pure: which things lie in which cell of a grid, packed. The whole campus is looked up this way in several places at once, and a phone has no room for an array per cell.

export interface CellLists { /** Where a cell's list starts in items. */ at: Map<number, number>; /** For each cell: how many, then their numbers in the order they were put in. */ items: Uint32Array }

/** One key for a cell, good for 32768 cells each way. A number, since these are asked for every tuft and every step. */
export const cellKey = (cx: number, cz: number): number => (cx + 32768) * 65536 + cz + 32768;

/** cover(i, put) puts thing i into its cells, and is called twice for each: once to count, once to fill. */
export function cellLists(count: number, cover: (i: number, put: (cx: number, cz: number) => void) => void): CellLists {
  const at = new Map<number, number>();
  let total = 0;
  const tally = (cx: number, cz: number): void => { const k = cellKey(cx, cz); at.set(k, (at.get(k) ?? 0) + 1); total++; };
  for (let i = 0; i < count; i++) cover(i, tally);
  const items = new Uint32Array(total + at.size);
  let start = 0;
  for (const [k, n] of at) { at.set(k, start); start += n + 1; }
  const fill = (() => { let i = 0; return { of: (n: number) => { i = n; }, put: (cx: number, cz: number) => { const s = at.get(cellKey(cx, cz))!; items[s + ++items[s]!] = i; } }; })();
  for (let i = 0; i < count; i++) { fill.of(i); cover(i, fill.put); }
  return { at, items };
}
