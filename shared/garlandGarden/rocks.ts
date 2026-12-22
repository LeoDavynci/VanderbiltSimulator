import type { Boulder } from "../buildingSpecs";
import type { GardenPart } from "./site";

// Garland rock garden: boulders, the fluted pillar, the petrified log and the stacked pedestal, south to north. Places are read off the
// 2025 aerial and the walking video, then kept the same gap off the walk edge as in the video. Faces are named as seen in the rock's
// own space: +x east, +z north before turn (see RockShape).
const boulders: Boulder[] = [
  // Green and white serpentine beside the sign: a tall blocky one and a low one with a smooth green back.
  { u: -193.7, w: 164.25, size: [1.05, 0.92, 1.3], kind: "serpentine", seed: 11, turn: 12, shape: { rough: 0.07, planes: [
    [0.25, 1, -0.3, 0.92], [-1, -0.12, -0.1, 0.88], [-0.55, 0.75, -0.2, 0.98], [-0.3, 0.05, -1, 0.92], [-0.7, 0.1, 0.75, 1.05], [1, 0.3, 0, 0.92], [0.1, 0.35, 1, 0.95], [0.7, 0.1, -0.7, 1.1]] } },
  { u: -192.25, w: 164.35, size: [0.74, 0.44, 0.95], kind: "serpentine", seed: 23, turn: -52, shape: { rough: 0.05, planes: [
    [-0.12, 1, 0.22, 0.95], [-0.7, 0.85, -0.2, 1.02], [-1, 0.1, -0.1, 0.9], [-0.4, 0.3, 1, 0.95], [-0.2, 0.55, -1, 1.02], [1, 0.4, 0, 0.98]] } },
  // White-grey banded pair: a flat topped wedge with its prow to the walk, and a small peak behind it.
  { u: -190.7, w: 164.6, size: [0.88, 0.6, 1.02], kind: "banded", seed: 31, turn: -32, shape: { rough: 0.035, planes: [
    [-0.05, 1, 0.1, 0.96], [-0.85, -0.32, 0.55, 0.72], [-0.45, -0.28, -0.95, 0.74], [1, -0.1, 0.25, 0.9], [0.55, 0.1, 1, 1.05], [0.9, 0.2, -0.8, 1.05]] } },
  { u: -189.45, w: 164.55, size: [0.56, 0.54, 0.6], kind: "banded", seed: 47, shape: { rough: 0.05, planes: [
    [-0.9, 0.55, -0.5, 0.78], [0.25, 0.42, -1, 0.8], [0.95, 0.6, 0.1, 0.86], [-0.35, 0.6, 1, 0.82], [-0.95, 0, 0.3, 0.92], [0.25, 1, 0.1, 1.04]] } },
  // Square white block among the oakleaf hydrangeas.
  { u: -181.1, w: 165.12, size: [0.72, 0.62, 0.78], kind: "banded", seed: 52, turn: 14, shape: { rough: 0.035, planes: [
    [0.1, 1, -0.12, 0.95], [-1, 0.06, 0.1, 0.86], [-0.05, 0.12, -1, 0.86], [1, 0.12, -0.1, 0.88], [0.1, 0.1, 1, 0.9], [-0.7, 0.7, -0.45, 1.16], [0.75, 0.45, -0.75, 1.15]] } },
  // Dark slates with white hairlines, bedding tipped toward the walk.
  { u: -178.75, w: 165.1, size: [0.94, 0.48, 1.32], kind: "slateDark", seed: 61, turn: 32, shape: { rough: 0.08, ledge: [3, 0.12], planes: [
    [-0.28, 1, 0.12, 0.88], [-0.8, 0.5, -0.65, 0.95], [-0.9, -0.1, 0.5, 0.92], [0.6, 0.4, -1, 1.0], [1, 0.4, 0.2, 0.9], [0.2, 0.55, 1, 0.98]] } },
  { u: -177.35, w: 164.95, size: [0.84, 0.52, 0.8], kind: "slateDark", seed: 73, turn: -12, shape: { rough: 0.07, ledge: [3, 0.14], planes: [
    [0.22, 1, 0.12, 0.92], [-1, 0.12, -0.05, 0.86], [-0.05, 0.05, -1, 0.86], [-0.6, 0.75, -0.5, 1.08], [1, 0.25, -0.35, 0.92], [0.2, 0.25, 1, 0.92]] } },
  // White marble by the bench, top falling away from the walk and a point at its north end.
  { u: -175.2, w: 159.95, size: [1.02, 0.74, 1.62], kind: "quartz", seed: 83, turn: -4, shape: { rough: 0.05, planes: [
    [-0.17, 1, -0.12, 0.93], [1, 0.12, -0.1, 0.9], [0.1, 0.1, -1, 0.92], [0.75, 0.1, 0.62, 0.92], [-0.85, 0.25, 0.5, 0.95], [-1, 0.2, -0.2, 0.9], [0.7, 0.65, -0.5, 1.08], [0.35, -0.25, -1, 0.92]] } },
  // Small white one with a horn on its north side and a rusty foot.
  { u: -171.4, w: 158.92, size: [0.5, 0.54, 0.56], kind: "quartz", seed: 97, turn: 18, shape: { rough: 0.09, planes: [
    [-0.3, 1, -0.35, 0.74], [0.25, 0.25, 1, 0.9], [0.9, 0.12, -0.35, 0.82], [-1, 0.1, 0, 0.85], [-0.2, 0.05, -1, 0.88]],
    dents: [[0.45, 0.45, -0.7, 0.5, 0.12], [0.45, 0.8, 0.5, 0.5, -0.4]], stains: [[0.7, 0.12, 0.1, 0.62], [0.3, 0.05, -0.9, 0.45]] } },
  // Big pale boulder with white veins and two rust bands, its crest on the walk side.
  { u: -170.2, w: 163.32, size: [1.36, 0.8, 1.26], kind: "rustGranite", seed: 101, turn: 22, shape: { rough: 0.035, planes: [
    [0.24, 1, -0.05, 0.95], [-0.12, 0.24, -1, 0.92], [-1, 0.2, -0.12, 0.88], [1, 0.16, -0.1, 0.92], [0.1, -0.35, -1, 0.82], [-0.6, 0.85, -0.35, 1.03], [0, 0.35, 1, 0.95], [-0.75, 0.1, -0.7, 1.08]],
    stains: [[0.55, 0.72, -0.62, 0.5], [0.4, 0.2, -0.95, 0.52], [0.85, 0.25, -0.7, 0.45], [-0.15, 0.08, -0.95, 0.42]] } },
  // Pink granite behind it.
  { u: -166.95, w: 162.35, size: [1.02, 0.62, 1.24], kind: "pinkGranite", seed: 113, turn: -10, shape: { rough: 0.06, planes: [
    [-0.18, 1, -0.32, 0.9], [-1, 0.4, -0.1, 0.92], [0.05, 0.35, -1, 0.92], [0.8, 0.8, -0.1, 1.02], [0.1, 0.5, 1, 0.98], [-0.75, 0.3, 0.75, 1.1]] } },
  // Cream lump in the cranesbill, west side.
  { u: -166.65, w: 158, size: [0.56, 0.42, 0.88], kind: "hollowLimestone", seed: 127, turn: 14, shape: { rough: 0.08, lump: [1.05, 1.0, 1.05], planes: [
    [0.25, 1, 0.2, 0.92], [1, 0.25, -0.1, 0.86], [-0.2, 0.6, -1, 0.95]], stains: [[0.7, 0.4, 0.4, 0.55], [0.4, 0.15, -0.6, 0.5]] } },
  // Grey-green lichen slab next to the grate: thin beds, a flaky top and a broken outline.
  { u: -159.65, w: 162.38, size: [1.2, 0.3, 1.4], kind: "lichenSlab", seed: 131, turn: 6, shape: { rough: 0.05, ledge: [2.5, 0.12], planes: [
    [0.05, 1, -0.04, 0.96], [-1, 0.05, 0.25, 0.9], [-0.55, 0, -0.85, 0.94], [0.3, 0.05, -1, 0.9], [1, 0.1, -0.2, 0.9], [0.5, 0, 0.9, 0.98], [-0.35, 0.05, 1, 0.94]], dents: [[-0.6, 0.6, -0.95, 0.4, 0.14]] } },
  // Ochre sandstones: the rough one to the south, the smooth one to the north.
  { u: -157.5, w: 162.6, size: [0.76, 0.56, 0.98], kind: "ochreRough", seed: 149, turn: 8, shape: { rough: 0.1, planes: [
    [-0.28, 1, -0.4, 0.86], [-1, 0.2, -0.05, 0.82], [0.1, 0.5, -1, 0.92], [0.9, 0.5, 0, 0.92], [0, 0.2, 1, 0.9], [-0.7, -0.1, -0.75, 1.0]] } },
  { u: -156.4, w: 162.78, size: [0.78, 0.66, 0.92], kind: "ochre", seed: 151, turn: -6, shape: { rough: 0.03, planes: [
    [-0.2, 1, 0.06, 0.95], [-0.95, 0.52, -0.1, 0.92], [-0.6, 0.35, -0.85, 0.96], [-0.75, -0.15, 0.55, 0.92], [0.05, 0.4, -1, 0.95], [-1, -0.25, -0.25, 0.8], [1, 0.3, 0, 0.9], [0.1, 0.2, 1, 0.92]] } },
  // Speckled gneiss pair, long and rounded, lying along the walk.
  { u: -155, w: 162.84, size: [0.74, 0.46, 1.12], kind: "gneiss", seed: 163, turn: -12, shape: { rough: 0.05, lump: [1.04, 0.98, 1.04], planes: [
    [-0.45, 1, -0.12, 0.92], [0.7, 0.8, 0.1, 1.0], [-1, 0.1, -0.35, 0.9]] } },
  { u: -153.85, w: 162.92, size: [0.8, 0.5, 1.14], kind: "gneiss", seed: 167, turn: 8, shape: { rough: 0.05, lump: [1.04, 1.0, 1.04], planes: [
    [-0.2, 1, 0.12, 0.93], [-0.9, 0.5, -0.4, 0.96], [0.3, 0.6, -1, 1.0]] } },
  // Brown fluted column section on its pale plinth, west side by the lamp.
  { u: -155.1, w: 158.52, size: [0.68, 1.16, 0.62], kind: "pillar", seed: 173, turn: 14 },
  // Big white limestone in the corner bed: hollows on the walk side and a peak at its east end.
  { u: -148.85, w: 158.1, size: [1.06, 0.94, 1.24], kind: "hollowLimestone", seed: 181, turn: 8, shape: { rough: 0.05, lump: [1.08, 1.02, 1.08], planes: [
    [-0.3, 1, 0.1, 0.93], [-0.55, 0.62, -0.9, 1.06], [0.45, 0.32, -1, 1.0], [1, 0.25, -0.1, 0.95], [-1, 0.2, 0.1, 0.98], [0.75, 0.9, -0.45, 1.13]],
    dents: [[0.46, 0.56, -0.62, 0.34, 0.24], [0.86, 0.3, -0.42, 0.34, 0.24], [0.62, 0.02, -0.82, 0.32, 0.3]], stains: [[0.55, 0.5, -0.6, 0.4]] } },
  // Triangle bed: petrified log with its cut end to the south-east, and the stacked pedestal by the rail.
  { u: -146.5, w: 161.9, size: [0.88, 0.52, 1.8], kind: "log", seed: 191, turn: -25 },
  { u: -144.2, w: 160.92, size: [0.52, 1.28, 0.48], kind: "pedestal", seed: 193, turn: -20 },
];

export const GARDEN_ROCKS: GardenPart = { boulders };
