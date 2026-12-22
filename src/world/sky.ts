// Pure sun and sky model. Hour is 0..24. Axes: +x east, +y up, +z north.
import { CONFIG } from "../core/config";

export type Rgb = [number, number, number];

export interface SkyState {
  elevationDeg: number; // sun above the horizon, negative at night
  toSun: [number, number, number]; // geometric sun direction, including below the horizon
  sunGlow: number; // sky disc and halo as the sun crosses the horizon
  sunDiscColor: Rgb;
  toLight: [number, number, number]; // unit vector toward the light that casts shadows: the sun, the moon, or a blend, never below ~9 degrees
  sunIntensity: number; // intensity of that light
  sunColor: Rgb;
  ambient: number; // hemispheric light intensity
  ambientColor: Rgb; // sky fill tint, bluish at night
  sky: Rgb; // clear and fog color, also the horizon color
  zenith: Rgb; // color straight overhead
}

const N = CONFIG.night, T = CONFIG.twilight;
const [darkDeg, blueDeg, goldDeg, dayDeg] = T.elevations;
const SUNRISE = 6, SUNSET = 19.5, MAX_ELEV = 68, SUN_MAX = 1.0, AMBIENT_DAY = 0.78;
const mix = (a: Readonly<Rgb>, b: Readonly<Rgb>, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number): number => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const DAY_SKY: Rgb = [0.55, 0.8, 0.98], DAY_ZENITH: Rgb = [0.12, 0.4, 0.9];
const DAY_SUN: Rgb = [1, 0.96, 0.88], LOW_SUN: Rgb = [1, 0.6, 0.32], MOON: Rgb = [0.45, 0.55, 0.85];

export const MOON_DIR: [number, number, number] = (() => { const l = Math.hypot(-0.4, 0.75, 0.5); return [-0.4 / l, 0.75 / l, 0.5 / l]; })();
const MIN_LIGHT_Y = 0.16; // the light never gets lower than about 9 degrees, so shadows never stretch to infinity at dusk
const NIGHT_AMBIENT: Rgb = [0.5, 0.56, 0.85];

export function nightLampLevel(elevationDeg: number, fadeDegrees: number): number {
  return smooth(0, fadeDegrees, -elevationDeg);
}

export function twilightGradient(elevationDeg: number) {
  const G = T.gradient;
  return {
    glow: smooth(...G.glowIn, elevationDeg) * (1 - smooth(...G.glowOut, elevationDeg)),
    belt: smooth(...G.beltIn, elevationDeg) * (1 - smooth(...G.beltOut, elevationDeg)),
  };
}

export function skyState(hour: number): SkyState {
  const h = ((hour % 24) + 24) % 24;
  const dayT = (h - SUNRISE) / (SUNSET - SUNRISE); // 0..1 across daylight
  const sunUp = dayT > 0 && dayT < 1;
  const nightT = ((h - SUNSET + 24) % 24) / (24 - (SUNSET - SUNRISE)); // 0..1 across the night
  // Signed elevation is continuous through sunrise and sunset, so sky and light never snap.
  const elev = sunUp ? Math.sin(dayT * Math.PI) * MAX_ELEV : -Math.sin(nightT * Math.PI) * 30;
  const az = (sunUp ? 90 + dayT * 180 : 270 + nightT * 180) * (Math.PI / 180);
  const el = elev * (Math.PI / 180);
  const dir: [number, number, number] = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  const blue = smooth(darkDeg, blueDeg, elev);
  const gold = smooth(blueDeg, goldDeg, elev);
  const day = smooth(goldDeg, dayDeg, elev);
  const palette = (nightColor: Readonly<Rgb>, blueColor: Readonly<Rgb>, goldColor: Readonly<Rgb>, dayColor: Readonly<Rgb>) =>
    mix(mix(mix(nightColor, blueColor, blue), goldColor, gold), dayColor, day);
  const sunlight = smooth(0, goldDeg, elev);
  const sunI = sunlight * (T.gold.sunlight + (SUN_MAX - T.gold.sunlight) * day);
  const moonI = N.moonIntensity * (1 - sunlight);
  const total = sunI + moonI;
  const sunDiscColor = mix(LOW_SUN, DAY_SUN, day);
  const toLight: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) toLight[i] = (dir[i]! * sunI + MOON_DIR[i]! * moonI) / total;
  toLight[1] = Math.max(toLight[1], MIN_LIGHT_Y);
  const len = Math.hypot(...toLight);
  return {
    elevationDeg: elev,
    toSun: dir,
    sunGlow: smooth(...T.discFade, elev),
    sunDiscColor,
    toLight: [toLight[0] / len, toLight[1] / len, toLight[2] / len],
    sunIntensity: total,
    sunColor: mix(MOON, sunDiscColor, sunI / total),
    ambient: N.ambientIntensity + (T.blue.ambient - N.ambientIntensity) * blue
      + (T.gold.ambient - T.blue.ambient) * gold + (AMBIENT_DAY - T.gold.ambient) * day,
    ambientColor: palette(NIGHT_AMBIENT, T.blue.ambientColor, T.gold.ambientColor, mix([1, 1, 1], DAY_SKY, 0.35)),
    sky: palette(N.horizon, T.blue.horizon, T.gold.horizon, DAY_SKY),
    zenith: palette(N.zenith, T.blue.zenith, T.gold.zenith, DAY_ZENITH),
  };
}

export interface CloudLook {
  light: Rgb; // sunlit tops
  shade: Rgb; // darker bases
  opacity: number; // 0..1, nearly zero at night
}

/** Cloud colors and visibility for a sky state. Tops take the sun color, bases fall toward the sky, sunset tints both. */
export function cloudLook(s: SkyState, nightOpacity: number, sunsetTint: number): CloudLook {
  const day = smooth(darkDeg, goldDeg, s.elevationDeg);
  const low = (1 - smooth(goldDeg, dayDeg, s.elevationDeg)) * day * sunsetTint;
  const white: Rgb = [1, 1, 1];
  const top = mix(white, mix(s.sunColor, s.sky, low), 0.35 + low * 0.5);
  const bright = N.cloudBrightness + (1 - N.cloudBrightness) * day;
  const light: Rgb = [top[0] * bright, top[1] * bright, top[2] * bright];
  const shade = mix(light, s.zenith, 0.35).map((v) => v * (0.92 - 0.12 * low)) as Rgb;
  return { light, shade, opacity: nightOpacity + (1 - nightOpacity) * day };
}
