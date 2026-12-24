import { NullEngine, Scene, VertexBuffer } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { bodyMiddle } from "../../src/vehicles/carPhysics";
import { SnowTracks } from "../../src/vehicles/snowTracks";
import { WheelSplash } from "../../src/vehicles/wheelSplash";
import {
  snowDepth, snowStrength, speedFromMove, splashFade, splashKick, splashLife, splashRate, splashSize, trackAlpha, trackHeight, trackStep, trackWidth, wheelContacts,
} from "../../src/vehicles/wheelTrailMath";

const SN = CONFIG.wheelTrails.snow, SP = CONFIG.wheelTrails.splash;

describe("wheel contacts", () => {
  it("puts a bike's wheels on its centerline at the model's front and rear offsets", () => {
    const out: number[] = [];
    expect(wheelContacts("bike", 10, 20, 0, out)).toBe(2); // facing north
    expect(out[0]).toBeCloseTo(10); expect(out[1]).toBeCloseTo(20 + CONFIG.rideModel.bike.frontZ);
    expect(out[2]).toBeCloseTo(10); expect(out[3]).toBeCloseTo(20 + CONFIG.rideModel.bike.rearZ);
    wheelContacts("scooter", 0, 0, Math.PI / 2, out); // facing east
    expect(out[0]).toBeCloseTo(CONFIG.rideModel.scooter.frontZ); expect(out[1]).toBeCloseTo(0);
    expect(out[2]).toBeCloseTo(CONFIG.rideModel.scooter.rearZ);
    expect(wheelContacts("onewheel", 3, 4, 1, out)).toBe(1); // one wheel, right under the rider
    expect(out.slice(0, 2)).toEqual([3, 4]);
  });

  it("puts a car's four wheels at the corners around the body middle, front pair first", () => {
    const out: number[] = [], m = CONFIG.traffic.models.sedan;
    expect(wheelContacts("car", 0, 0, 0, out)).toBe(4);
    const mid = bodyMiddle(0, 0, 0);
    expect(out[0]).toBeCloseTo(mid.x - m.wheelX); expect(out[1]).toBeCloseTo(mid.z + m.axleF); // front left
    expect(out[2]).toBeCloseTo(mid.x + m.wheelX); expect(out[3]).toBeCloseTo(mid.z + m.axleF); // front right
    expect(out[4]).toBeCloseTo(mid.x - m.wheelX); expect(out[5]).toBeCloseTo(mid.z + m.axleR); // rear left
    expect(out[6]).toBeCloseTo(mid.x + m.wheelX); expect(out[7]).toBeCloseTo(mid.z + m.axleR);
  });

  it("turns with the car, and uses the narrower FSAE layout when asked", () => {
    const out: number[] = [], wide: number[] = [];
    wheelContacts("car", 0, 0, Math.PI / 2, out); // facing east: front left is ahead and north
    const mid = bodyMiddle(0, 0, Math.PI / 2);
    expect(out[0]).toBeCloseTo(mid.x + CONFIG.traffic.models.sedan.axleF); expect(out[1]).toBeCloseTo(mid.z + CONFIG.traffic.models.sedan.wheelX);
    wheelContacts("car", 0, 0, 0, wide, true);
    expect(wide[2]! - wide[0]!).toBeCloseTo(2 * CONFIG.fsae.wheelX);
  });
});

describe("snow tracks", () => {
  it("leaves nothing on bare ground and grows with the snow", () => {
    expect(snowStrength(0)).toBe(0);
    expect(snowStrength(SN.minCover / 2)).toBe(0);
    expect(snowStrength(0.5)).toBeCloseTo(0.5);
    expect(snowStrength(1)).toBe(1);
    expect(trackAlpha(0, snowStrength(1))).toBeGreaterThan(trackAlpha(0, snowStrength(0.4)));
  });

  it("is full when laid, fades evenly and is gone by lifeSec (about five seconds)", () => {
    expect(SN.lifeSec).toBeGreaterThanOrEqual(4); expect(SN.lifeSec).toBeLessThanOrEqual(6);
    expect(trackAlpha(0, 1)).toBeCloseTo(SN.alpha);
    expect(trackAlpha(SN.lifeSec / 2, 1)).toBeCloseTo(SN.alpha / 2);
    expect(trackAlpha(SN.lifeSec, 1)).toBe(0);
    expect(trackAlpha(SN.lifeSec * 3, 1)).toBe(0);
    expect(trackAlpha(-1, 1)).toBeCloseTo(SN.alpha); // never brighter than a fresh mark
  });

  it("spaces marks by minStep, joins them, and restarts after a jump", () => {
    expect(trackStep(SN.minStep / 2)).toBe("wait");
    expect(trackStep(SN.minStep)).toBe("lay");
    expect(trackStep(SN.maxGap)).toBe("lay");
    expect(trackStep(SN.maxGap + 0.1)).toBe("restart");
  });

  it("lies on the terrain plus the snow layer, or on the ride's own level when it drives on a deck", () => {
    const D = CONFIG.weather.depthGround;
    expect(snowDepth(0)).toBe(0); expect(snowDepth(1)).toBeCloseTo(D); expect(snowDepth(0.5)).toBeCloseTo(D / 2);
    expect(trackHeight(10.1, 10, 1)).toBeCloseTo(10.1 + D + SN.lift);
    expect(trackHeight(10.1, 10, 0.5)).toBeCloseTo(10.1 + D / 2 + SN.lift); // thinner snow, lower track
    expect(trackHeight(2, 10, 1)).toBeCloseTo(10 + D + SN.lift);
    expect(SN.lift).toBeGreaterThanOrEqual(0.08); // clears the path ribbons that stand 8 cm proud
  });

  it("draws a car's track wider than a bike's, and a bike's wider than a scooter's", () => {
    expect(trackWidth("car")).toBeGreaterThan(trackWidth("bike"));
    expect(trackWidth("bike")).toBeGreaterThan(trackWidth("scooter"));
  });

  it("reads speed from the move, 0 for a stall, a long frame or a teleport", () => {
    expect(speedFromMove(0.5, 1 / 60)).toBeCloseTo(30);
    expect(speedFromMove(1, 0)).toBe(0);
    expect(speedFromMove(1, 1)).toBe(0);
    expect(speedFromMove(SN.maxGap + 1, 1 / 60)).toBe(0);
  });
});

describe("rain splash", () => {
  it("sprays nothing standing still or in a drizzle, and more the faster the ride", () => {
    expect(splashRate("bike", 0, 1)).toBe(0);
    expect(splashRate("bike", SP.minSpeed - 0.1, 1)).toBe(0);
    expect(splashRate("bike", 8, SP.minRain / 2)).toBe(0);
    const slow = splashRate("bike", 4, 1), fast = splashRate("bike", 10, 1);
    expect(slow).toBeGreaterThan(0); expect(fast).toBeGreaterThan(slow);
    expect(splashRate("bike", 100, 1)).toBeCloseTo(SP.rate.bike); // caps at the full rate
    expect(splashRate("bike", 10, 0.5)).toBeCloseTo(fast / 2);
    expect(splashRate("car", 100, 1)).toBeGreaterThan(splashRate("scooter", 100, 1));
  });

  it("flicks drops back against the heading and up, harder when faster", () => {
    const slow: number[] = [0, 0, 0], fast: number[] = [0, 0, 0];
    splashKick(0, 3, 0.5, 0.5, 0.5, slow); // heading north, no sideways push at r3 = 0.5
    expect(slow[2]).toBeLessThan(0); expect(slow[1]).toBeGreaterThan(0); expect(slow[0]).toBeCloseTo(0);
    splashKick(0, SP.fullSpeed, 0.5, 0.5, 0.5, fast);
    expect(fast[2]).toBeLessThan(slow[2]!); expect(fast[1]).toBeGreaterThan(slow[1]!);
    const east: number[] = [0, 0, 0];
    splashKick(Math.PI / 2, 8, 0.5, 0.5, 0.5, east); // heading east, so back is west
    expect(east[0]).toBeLessThan(0); expect(east[2]).toBeCloseTo(0);
    const left: number[] = [0, 0, 0], right: number[] = [0, 0, 0];
    splashKick(0, 8, 0.5, 0.5, 0, left); splashKick(0, 8, 0.5, 0.5, 1, right);
    expect(left[0]).toBeLessThan(0); expect(right[0]).toBeGreaterThan(0); // spread goes both sides
  });

  it("drops live about half a second, fade out and are small", () => {
    expect(splashLife(0)).toBeCloseTo(SP.lifeSec[0]); expect(splashLife(1)).toBeCloseTo(SP.lifeSec[1]);
    expect(SP.lifeSec[1]).toBeLessThanOrEqual(0.6);
    expect(splashFade(0, 0.5)).toBe(1);
    expect(splashFade(0.5, 0.5)).toBe(0);
    expect(splashFade(0.35, 0.5)).toBeGreaterThan(0); expect(splashFade(0.35, 0.5)).toBeLessThan(1);
    expect(splashSize(0)).toBeCloseTo(SP.size[0]); expect(splashSize(1)).toBeCloseTo(SP.size[1]);
  });
});

describe("snow track and spray meshes", () => {
  const scene = (): Scene => new Scene(new NullEngine());

  it("joins a wheel's marks into strips on the snow, restarts after a jump, and fades them out", () => {
    const s = scene(), tracks = new SnowTracks(s), mesh = s.getMeshByName("snowTracks")!;
    expect(mesh.isEnabled()).toBe(false);
    tracks.lay(0, 0, 0, 5, 5, "bike", 1); // first mark only starts the strip
    expect(mesh.isEnabled()).toBe(false);
    tracks.lay(0, SN.minStep / 2, 0, 5, 5, "bike", 1); // too close: wait
    expect(mesh.isEnabled()).toBe(false);
    tracks.lay(0, SN.minStep, 0, 5, 5, "bike", 1);
    expect(mesh.isEnabled()).toBe(true);
    tracks.update(0);
    const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!, col = mesh.getVerticesData(VertexBuffer.ColorKind)!;
    expect(pos[1]).toBeCloseTo(5 + CONFIG.weather.depthGround + SN.lift); // on the terrain plus the snow layer
    expect(Math.abs(pos[2]! - pos[5]!)).toBeCloseTo(trackWidth("bike")); // a bike tire wide across the way it rolled
    expect(col[3]).toBeCloseTo(SN.alpha);
    tracks.lay(0, SN.minStep + SN.maxGap + 1, 0, 5, 5, "bike", 1); // a jump: new strip, no quad across the gap
    tracks.update(0);
    expect(mesh.getVerticesData(VertexBuffer.ColorKind)![16 + 3]).toBe(0);
    tracks.update(SN.lifeSec + 1); // everything has aged out
    expect(mesh.isEnabled()).toBe(false);
  });

  it("marks lighter in thinner snow and lifts the pen when told", () => {
    const s = scene(), tracks = new SnowTracks(s), mesh = s.getMeshByName("snowTracks")!;
    tracks.lay(1, 0, 0, 0, 0, "car", 0.5);
    tracks.lay(1, 1, 0, 0, 0, "car", 0.5);
    tracks.update(0);
    expect(mesh.getVerticesData(VertexBuffer.ColorKind)![3]).toBeCloseTo(SN.alpha * 0.5);
    tracks.lift(1);
    tracks.lay(1, 2, 0, 0, 0, "car", 0.5); // starts a new strip: nothing joins to the old end
    tracks.update(0);
    expect(mesh.getVerticesData(VertexBuffer.ColorKind)![16 + 3]).toBe(0);
  });

  it("throws drops that fall and die within half a second, and caps the count", () => {
    const s = scene(), splash = new WheelSplash(s), mesh = s.getMeshByName("wheelSplash")!;
    expect(mesh.isEnabled()).toBe(false);
    splash.emit(0, 0, 0, 0, 10);
    splash.update(0.01);
    expect(splash.count).toBe(1);
    expect(mesh.isEnabled()).toBe(true);
    let t = 0;
    while (splash.count > 0 && t < 2) { splash.update(1 / 60); t += 1 / 60; }
    expect(t).toBeLessThanOrEqual(SP.lifeSec[1] + 0.05);
    expect(mesh.isEnabled()).toBe(false);
    for (let i = 0; i < SP.max + 50; i++) splash.emit(0, 0, 0, 0, 10);
    expect(splash.count).toBe(SP.max);
  });
});
