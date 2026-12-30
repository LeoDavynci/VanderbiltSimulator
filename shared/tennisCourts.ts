// The tennis and pickleball courts by the Sportsplex: the map has them as bare pitches. Each gets a green surround, a blue court of the real size and its lines.
type P = [number, number];
/** The pitches of the map that are courts, all of them four cornered. */
export const COURT_PITCHES: ReadonlySet<string> = new Set([17, 19, 22, 27, 29, 31, 33, 35, 36, 38, 39, 41, 43, 44, 45, 46, 47, 48, 49, 50, 51].map((n) => `way/3473310${n}`));
/** The stadium court between the stands: light blue, with four pickleball courts. */
export const STADIUM = "way/347331027";
/** Length and width of the court, how far the service line lies from the net, and the width of the alleys beside the singles court, in meters. */
const TENNIS = { long: 23.77, wide: 10.97, service: 6.4, alley: 1.37 }, PICKLE = { long: 13.41, wide: 6.1, service: 2.13, alley: 0 };

export interface Court { blue: P[]; lines: [number, number, number, number][] }
/** The blue court in the middle of a pitch and its white lines, along the pitch's long side. A long pitch of two courts end to end gets both. */
export function courtsOn(ring: readonly (readonly [number, number])[]): Court[] {
  const [a, b, c] = ring as [P, P, P], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), [s, e, o, long, wide] = ab > bc ? [a, b, c, ab, bc] : [b, c, a, bc, ab];
  const u: P = [(e[0] - s[0]) / long, (e[1] - s[1]) / long], q = ab > bc ? e : s, v: P = [(o[0] - q[0]) / wide, (o[1] - q[1]) / wide], K = long > 22 ? TENNIS : PICKLE, side = Math.max(1, Math.floor(wide / (K.wide + 3)));
  return Array.from({ length: side }, (_, i): Court => {
    const m = (wide * (i + 0.5)) / side, at = (x: number, y: number): P => [s[0] + u[0] * (long / 2 + x) + v[0] * (m + y), s[1] + u[1] * (long / 2 + x) + v[1] * (m + y)], l = K.long / 2, w = K.wide / 2, n = w - K.alley;
    const line = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => [...at(x0, y0), ...at(x1, y1)], over = K === TENNIS ? 0 : l;
    return {
      blue: [at(-l - 0.3, -w - 0.3), at(l + 0.3, -w - 0.3), at(l + 0.3, w + 0.3), at(-l - 0.3, w + 0.3)],
      lines: [line(-l, -w, l, -w), line(-l, w, l, w), line(-l, -w, -l, w), line(l, -w, l, w), line(0, -w, 0, w), ...(K.alley ? [line(-l, -n, l, -n), line(-l, n, l, n)] : []), ...[-1, 1].flatMap((d) => [line(d * K.service, -n, d * K.service, n), line(d * (over ? K.service : 0), 0, d * (over || K.service), 0)])],
    };
  });
}
/** The four pickleball courts of the stadium, two by two along its long side. */
export function stadiumCourts(ring: readonly (readonly [number, number])[]): Court[] {
  const [a, b, c, d] = ring as [P, P, P, P], at = (s: number, t: number): P => [a[0] + (b[0] - a[0]) * s + (d[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s + (d[1] - a[1]) * t]; void c;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), wide = Math.hypot(d[0] - a[0], d[1] - a[1]), turned = long < wide, L = Math.max(long, wide), w = Math.min(long, wide), g = PICKLE.long / 2 + 1.6, h = PICKLE.wide / 2 + 1.6;
  return [0.26, 0.74].flatMap((s) => [0.25, 0.75].map((t): Court => { const q = (x: number, y: number): P => (turned ? at(t + y / w, s + x / L) : at(s + x / L, t + y / w)); return courtsOn([q(-g, -h), q(g, -h), q(g, h), q(-g, h)])[0]!; }));
}
