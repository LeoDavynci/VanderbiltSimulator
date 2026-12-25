// Pure: which lawn a game turns up on, what else is going on, and when the weather is good enough. No Babylon imports so Vitest can run it.
import { CONFIG } from "../core/config";
import type { SideKind } from "../sim/lawnPlay";

const G = CONFIG.lawnGames;
export type Spot = readonly [number, number, number]; // x, z and yaw in degrees
export interface Venue { readonly name: string; readonly court: Spot; readonly football?: Spot; readonly sides: number }
export interface SidePick { kind: SideKind; spot: Spot; venue: string }
export const VENUES: readonly Venue[] = G.venues;
export const SIDE_KINDS: readonly SideKind[] = ["football"];

/** Local (right, ahead) meters around a spot to world x and z, and back. */
export interface Frame { x: number; z: number; sin: number; cos: number; yaw: number }
export const frameAt = ([x, z, deg]: Spot): Frame => { const yaw = (deg * Math.PI) / 180; return { x, z, sin: Math.sin(yaw), cos: Math.cos(yaw), yaw }; };
export const toWorld = (f: Frame, u: number, v: number): { x: number; z: number } => ({ x: f.x + f.cos * u + f.sin * v, z: f.z - f.sin * u + f.cos * v });
export const toLocal = (f: Frame, x: number, z: number): { u: number; v: number } => { const dx = x - f.x, dz = z - f.z; return { u: f.cos * dx - f.sin * dz, v: f.sin * dx + f.cos * dz }; };

export interface Sky { kind: string; rain: number; snow: number; cover: number }
/** Dry, with no fog and no snow on the grass. Clouds are fine. */
export const goodWeather = (s: Sky): boolean => (s.kind === "clear" || s.kind === "cloudy") && Math.max(s.rain, s.snow, s.cover) < G.wet;

const away = (v: Venue, x: number, z: number): number => Math.hypot(v.court[0] - x, v.court[1] - z);
// busy: the name of a lawn that something else has, or null.
export const nearestVenue = (x: number, z: number, busy: string | null = null): Venue => VENUES.filter((v) => v.name !== busy).reduce((a, b) => (away(b, x, z) < away(a, x, z) ? b : a));

/** Every volleyball ring and the court it starts a match on: whoever steps in is at the end line, ready to serve. */
export const VOLLEY_RINGS: readonly { x: number; z: number; venue: Venue }[] = CONFIG.sportSpots.volleyball.courts.map(({ name, x, z, yaw }) => {
  const c = toWorld(frameAt([x, z, yaw]), 0, G.volley.length / 2 + G.ringBack);
  return { x, z, venue: { name, court: [c.x, c.z, yaw], sides: 0 } };
});

/** For a game that starts by itself: any lawn within reach but not right on top of the player, or null when none is. last: where the last one was, not picked again while there is another. */
export function randomVenue(x: number, z: number, rnd: () => number, busy: string | null = null, last: string | null = null): Venue | null {
  const near = VENUES.filter((v) => { const d = away(v, x, z); return v.name !== busy && d >= G.spawnM[0] && d <= G.spawnM[1]; }), fresh = near.filter((v) => v.name !== last), pool = fresh.length ? fresh : near;
  return pool[Math.floor(rnd() * pool.length)] ?? null;
}

/** One of each other game: as many beside the court as the lawn has room for, the rest one to a lawn on the closest others. */
export function pickSides(venue: Venue, rnd: () => number, busy: string | null = null): SidePick[] {
  const kinds = [...SIDE_KINDS];
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!]; }
  const out: SidePick[] = [], used = new Map<string, number>();
  const room = (v: Venue): boolean => (used.get(v.name) ?? 0) < (v === venue ? v.sides : 1);
  const lawns = VENUES.filter((v) => v.name !== busy).sort((a, b) => away(a, venue.court[0], venue.court[1]) - away(b, venue.court[0], venue.court[1]));
  for (const kind of kinds) {
    const at = lawns.find((v) => v[kind] && room(v));
    if (!at) continue;
    used.set(at.name, (used.get(at.name) ?? 0) + 1);
    out.push({ kind, spot: at[kind]!, venue: at.name });
  }
  return out;
}

const KEEP: readonly { x: number; z: number; r: number }[] = [
  { x: CONFIG.christmasTree.x, z: CONFIG.christmasTree.z, r: CONFIG.christmasTree.clearM },
  ...VOLLEY_RINGS.map(({ venue }) => ({ x: venue.court[0], z: venue.court[1], r: G.clear.court })),
  ...CONFIG.frisbeeCatch.lawns.map(({ x, z }) => ({ x, z, r: CONFIG.frisbeeCatch.clearM })),
  ...CONFIG.sportSpots.spikeball.spots.map(({ x, z }) => ({ x, z, r: CONFIG.spikeball.clearM })), // the spikeball rings
  ...VENUES.flatMap((v) => (["court", ...SIDE_KINDS] as const).flatMap((k) => { const s = v[k]; return s ? [{ x: s[0], z: s[1], r: G.clear[k] }] : []; })),
];
/** Grass a game may use or the Christmas tree stands on, which picnics and lawn chairs leave free. */
export const onGameLawn = (x: number, z: number): boolean => KEEP.some((k) => Math.hypot(k.x - x, k.z - z) < k.r);
