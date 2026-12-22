// Hand-drawn with playzone.html (open it in the dev server). Local meters, +x east, +z north, origin Kirkland Hall.
// Props outside this polygon are not built, so nothing renders where players cannot go.
// Expanded to cover the full generated terrain and OSM/tree extent (Midtown, Elliston Place, West End, Belmont, Centennial Park).
export const PLAY_ZONE: ReadonlyArray<readonly [number, number]> = [
  [-1370, 680], [-410, 680], [-410, 360], [770, 360], [770, -1660],
  [-870, -1660], [-870, -760], [-1000, -740], [-1000, -500],
  [-1130, -490], [-1130, -250], [-1260, -240], [-1260, 0], [-1380, 20], [-1380, 190],
];

export function inPlayZone(x: number, z: number, zone: ReadonlyArray<readonly [number, number]> = PLAY_ZONE): boolean {
  let inside = false;
  for (let i = 0, j = zone.length - 1; i < zone.length; j = i++) {
    const [xi, zi] = zone[i]!, [xj, zj] = zone[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
