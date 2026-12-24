import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { kickOn, kickStep, landSpin, onSoftGround, rideSpeed, rideTurn } from "../../src/player/moves";
import { type RideModel, SPECS } from "../../src/player/rideFit";

const DT = 1 / 60, models = Object.keys(SPECS) as RideModel[];
/** Speed after sec seconds of W from a stop, or from v letting go. */
function ride(model: RideModel, sec: number, o: { soft?: number; from?: number; w?: boolean } = {}): number {
  const base = SPECS[model], w = o.w ?? true;
  let v = o.from ?? 0, phase = 0;
  for (let t = 0; t < sec; t += DT) {
    const spec = onSoftGround(base, o.soft ?? 0, CONFIG.softGround.drag, v);
    if (base.kick) phase = kickStep(phase, w && v < spec.maxSpeed * 0.97, DT, base.kick.sec);
    v = rideSpeed(v, w ? (base.kick ? +kickOn(phase, base.kick) : 1) : 0, spec, DT);
  }
  return v;
}
const most = (f: (m: RideModel) => number, among = models): RideModel => among.reduce((a, b) => (f(b) > f(a) ? b : a));

describe("every bike and scooter rides its own way", () => {
  it("no two share a top speed", () => expect(new Set(models.map((m) => SPECS[m].maxSpeed)).size).toBe(models.length));
  it("every one beats running on pavement", () => { for (const m of models) expect(ride(m, 12), m).toBeGreaterThan(CONFIG.student.sprint); });
  it("road bike: fastest on pavement, passed by the mountain bike on grass", () => {
    expect(most((m) => ride(m, 12))).toBe("roadBike");
    expect(ride("roadBike", 12, { soft: 1 })).toBeLessThan(ride("mountainBike", 12, { soft: 1 }) * 0.6);
    expect(ride("roadBike", 2, { soft: 1, from: 13 })).toBeLessThan(6); // it bogs down soon after leaving the path
  });
  it("off-road scooter: fastest thing on grass, and faster than the other scooters everywhere", () => {
    expect(most((m) => ride(m, 12, { soft: 1 }))).toBe("trailScooter");
    expect(ride("trailScooter", 12)).toBeGreaterThan(ride("scooter", 12));
    expect(ride("trailScooter", 12, { soft: 1 })).toBeCloseTo(ride("trailScooter", 12), 5);
  });
  it("electric scooter: quicker off the line than the other scooters", () => expect(most((m) => ride(m, 1.2), ["scooter", "kickScooter", "trailScooter", "onewheel"])).toBe("scooter"));
  it("cruiser: rolls on the longest", () => expect(most((m) => ride(m, 6, { from: 8, w: false }))).toBe("cruiser"));
  it("BMX: hops the highest, turns quicker in the air and loses nothing landing", () => {
    expect(most((m) => SPECS[m].hopHeight)).toBe("bmx");
    const air = 2 * Math.sqrt((2 * SPECS.bmx.hopHeight) / CONFIG.airtime.gravity);
    expect(Math.abs(rideTurn(8, 1, SPECS.bmx, air)) * SPECS.bmx.airTurn!).toBeGreaterThan(Math.PI); // a half turn off flat ground
    expect(SPECS.bmx.land).toBe(0);
  });
  it("kick scooter: slowest, in pushes, and turns the tightest", () => {
    expect(most((m) => -ride(m, 12))).toBe("kickScooter");
    expect(most((m) => SPECS[m].turnRate)).toBe("kickScooter");
    expect(ride("kickScooter", 12, { soft: 1 })).toBeGreaterThan(2.5); // grass slows it but never stops it
    expect(ride("kickScooter", 0.15)).toBe(0); // the foot has to reach the ground first
  });
});

describe("kicking", () => {
  it("goes round while pushing, finishes the stroke when let go, and rests on the deck", () => {
    expect(kickStep(0, false, DT, 0.8)).toBe(0);
    let phase = 1;
    for (let i = 0; i < 60; i++) phase = kickStep(phase, false, DT, 0.8);
    expect(phase).toBe(0);
    expect(kickStep(Math.PI * 2 - 0.01, true, DT, 0.8)).toBeGreaterThan(0);
  });
});

describe("landing a spin", () => {
  it("rolls on, backward after a half turn, and only loses speed well off line", () => {
    expect(landSpin(8, 0)).toBe(8); expect(landSpin(8, 0.9)).toBe(8);
    expect(landSpin(8, Math.PI)).toBe(-8); expect(Math.abs(landSpin(8, Math.PI / 2))).toBeLessThan(0.01);
  });
});
