import { describe, expect, it } from "vitest";
import { isShadowCaster, isShadowReceiver, needsShadowTwin } from "../../src/systems/shadowRules";

describe("shadow rules", () => {
  it("casts from tree proxies, buildings, and near props, but nothing that moves", () => {
    for (const n of ["buildingShadow_0_0", "treeShadow_treeL0_12", "treeShadow_treeL1_13", "propShadow_lamp_pole_0", "conditionOfMan", "conditionOfManStone", "christmasTree"]) expect(isShadowCaster(n), n).toBe(true);
    expect(isShadowCaster("avatarBodyMesh")).toBe(false);
  });
  it("casts for near props through a twin, so the prop itself can be left out off screen", () => {
    for (const n of ["benchL0_1", "street_post_0", "street_rack_0", "street_shrub_0_", "lamp_sidewalk_0"]) expect([needsShadowTwin(n), isShadowCaster(n), isShadowReceiver(n)], n).toEqual([true, false, true]);
    for (const n of ["street_rack_1", "lamp_sidewalk_1", "treeL0_12"]) expect(needsShadowTwin(n), n).toBe(false);
    expect(isShadowReceiver("propShadow_lamp_pole_0")).toBe(false);
  });
  it("skips far LODs and ground", () => {
    for (const n of ["treeL0_12", "treeL1_13", "treeL2_4", "coniferL1_3", "coniferL2_1", "street_rack_1", "lamp_sidewalk_1", "0_0_terrain", "paths_0_0", "playerBlob"]) expect(isShadowCaster(n), n).toBe(false);
  });
  it("receives on ground and buildings but not the avatar", () => {
    expect(isShadowReceiver("3_-1_terrain")).toBe(true);
    expect(isShadowReceiver("paths_1_1")).toBe(true);
    expect(isShadowReceiver("buildings_1_1")).toBe(true);
    expect(isShadowReceiver("avatarArmMesh")).toBe(false);
    expect(isShadowReceiver("treeL0_green_0")).toBe(true);
    expect(isShadowReceiver("treeL1_green_0")).toBe(false);
    expect(isShadowReceiver("treeShadow_treeL0_green_0")).toBe(false);
  });
  it("keeps draw-only roof detail out of the shadow map but lets it receive", () => {
    expect(isShadowCaster("buildings_-3_-1_roofdetail")).toBe(false);
    expect(isShadowCaster("buildings_-3_-1_roof")).toBe(false); // cast by the merged proxy instead
    expect(isShadowReceiver("buildings_-3_-1_roof")).toBe(true);
    expect(isShadowReceiver("buildingShadow_-3_-1")).toBe(false);
    expect(isShadowReceiver("buildings_-3_-1_roofdetail")).toBe(true);
  });
  it("lets people, cars and statues cast only in Hyper", () => {
    for (const n of ["crowd_lod.torso", "sedanBody", "ascensionStatue", "park_thomas_0"]) {
      expect(isShadowCaster(n), n).toBe(false);
      expect(isShadowCaster(n, true), n).toBe(true);
    }
    expect(isShadowCaster("park_jet_1", true)).toBe(false);
  });
});
