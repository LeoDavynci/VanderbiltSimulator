import { describe, expect, it } from "vitest";
import { toLocal } from "../../shared/coords";
import { gridPoint } from "../../shared/grid";
import { earthUrl, groundBox, mergePairs } from "../e2e/capture";
import { fitViews, streetView } from "../e2e/fitViews";

const spot = { grid: 58.5, u: 100, w: -40, reach: 80, height: 20 };
const views = fitViews("hall", spot), view = (name: string) => views.find((v) => v.name === `fit-hall-${name}`)!;
const camera = (url: string): number[] => /@([-\d.]+),([-\d.]+),([-\d.]+)a,([\d.]+)d,([\d.]+)y,([\d.]+)h,([\d.]+)t/.exec(url)!.slice(1).map(Number);

describe("building fit cameras", () => {
  it("gives every grid four different corners, four walls and a top", () => {
    for (const grid of [0, 6, 45, 58.5, 89, 200]) expect(fitViews("hall", { ...spot, grid }).map((v) => v.name.slice(9)).sort()).toEqual(["ne", "nw", "se", "sw", "top", "u0", "u1", "w0", "w1"]);
  });

  it("puts the u1 camera straight out from the wall at the high u end", () => {
    const { pos, target } = view("u1"), out = Math.hypot(pos[0] - target[0], pos[2] - target[2]), [x, z] = gridPoint(spot.grid, spot.u + out, spot.w);
    expect(pos[0]).toBeCloseTo(x);
    expect(pos[2]).toBeCloseTo(z);
  });

  it("asks Google Earth for the render's own camera", () => {
    const { target } = view("u1"), [lat, lon, altitude, distance, lens, heading, tilt] = camera(earthUrl(view("u1"), 165)) as [number, number, number, number, number, number, number];
    const at = toLocal({ lat, lon });
    expect(at.x).toBeCloseTo(target[0], 1);
    expect(at.z).toBeCloseTo(target[2], 1);
    expect([altitude, distance, lens, heading, tilt]).toEqual([175, 136, 45, 238.5, 75]); // it looks back along +u, 15 degrees down
  });

  it("covers the aerial's ground with the top view", () => {
    const box = groundBox(view("top"));
    expect(box.tall).toBeCloseTo(spot.reach * 1.6);
    expect(box.wide / box.tall).toBeCloseTo(16 / 9);
  });

  it("reads a Street View address: 90 degrees tall is 121 wide in a 16:9 render, 100t looks up 10 degrees", () => {
    const { pos, target, hfov } = streetView("hall", 1, "https://www.google.com/maps/@36.1460079,-86.8028667,3a,90y,120h,100t/data=!3m7");
    expect(hfov).toBeCloseTo(121.3, 1);
    const dx = target[0] - pos[0], dz = target[2] - pos[2];
    expect(Math.atan2(dx, dz) * 180 / Math.PI).toBeCloseTo(120);
    expect(Math.atan2(target[1] - pos[1], Math.hypot(dx, dz)) * 180 / Math.PI).toBeCloseTo(10);
    expect(() => streetView("hall", 1, "https://maps.app.goo.gl/abc")).toThrow(/no Street View camera/);
  });

  it("replaces old standard pairs and keeps photo pairs", () => {
    const photo = { ref: "sv-w.png", view: "fit-hall-photo1", note: "Jan 2025" }, fresh = { ref: "ge-ne.jpg", view: "fit-hall-ne" };
    expect(mergePairs([{ ref: "ge-ne.png", view: "fit-hall-ne" }, photo], [fresh])).toEqual([fresh, photo]);
  });
});
