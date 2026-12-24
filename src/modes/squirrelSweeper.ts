// Pure rules of Squirrel Sweeper, a minesweeper: open every tile of lawn that has no sleeping squirrel under it.
export const SIDE = 9, SQUIRRELS = 10;

export interface Lawn { squirrels: ReadonlySet<number>; open: Set<number>; flags: Set<number> }

export function neighbors(i: number): number[] {
  const x = i % SIDE, y = Math.floor(i / SIDE), out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = x + dx, ny = y + dy;
    if ((dx || dy) && nx >= 0 && ny >= 0 && nx < SIDE && ny < SIDE) out.push(ny * SIDE + nx);
  }
  return out;
}

/** Squirrels never sleep under the first tile dug or beside it, so the first dig always opens a patch. */
export function plantLawn(first: number, rng: () => number): Lawn {
  const clear = new Set([first, ...neighbors(first)]);
  const spots = Array.from({ length: SIDE * SIDE }, (_, i) => i).filter((i) => !clear.has(i));
  const squirrels = new Set<number>();
  while (squirrels.size < SQUIRRELS) squirrels.add(spots.splice(Math.floor(rng() * spots.length), 1)[0]!);
  return { squirrels, open: new Set(), flags: new Set() };
}

export const nearby = (lawn: Lawn, i: number): number => neighbors(i).filter((n) => lawn.squirrels.has(n)).length;

/** Dig a tile, and everything around it for as long as no squirrel is near. True when a squirrel woke up. */
export function dig(lawn: Lawn, i: number): boolean {
  if (lawn.flags.has(i) || lawn.open.has(i)) return false;
  if (lawn.squirrels.has(i)) return true;
  const todo = [i];
  for (let at = todo.pop(); at !== undefined; at = todo.pop()) {
    if (lawn.open.has(at) || lawn.flags.has(at)) continue;
    lawn.open.add(at);
    if (nearby(lawn, at) === 0) todo.push(...neighbors(at));
  }
  return false;
}

export const cleared = (lawn: Lawn): boolean => lawn.open.size === SIDE * SIDE - SQUIRRELS;
