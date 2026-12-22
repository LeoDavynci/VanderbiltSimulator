// Leafy bushes of a planted garden (opt-in Massing.plants, Garland rock garden). They are drawn as thin instances of the shared campus
// shrub (src/world/streetProps.ts), so their leaves are the same drawn bundles the trees wear. This file only says where, how big and
// which color. Pure, no Babylon imports. Looks live in CONFIG.gardenPlants.bushes. Axes: +x east, +y up, +z north.
import type { GardenPlant, Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { rng } from "./boulderGeometry";
import { facadeGround } from "./buildingFacadeGrade";
import { plantingGround } from "./gardenPaving";

const G = CONFIG.gardenPlants;
type Rgb = readonly [number, number, number];

export interface BushLook {
  colors: readonly Rgb[]; // one is picked per bush
  flower?: Rgb; // flower heads of this color sit on the leaves
}
export interface GardenBush { x: number; y: number; z: number; yaw: number; size: [number, number, number]; color: Rgb; flower?: Rgb }

const isBush = (kind: string): kind is keyof typeof G.bushes => kind in G.bushes;

/** Pure: one plant as an instance of the unit shrub, or null when it is not a bush. `ground` is the soil height under it. */
export function gardenBush(grid: number, plant: GardenPlant, ground: (x: number, z: number) => number): GardenBush | null {
  if (!isBush(plant.kind)) return null;
  const look: BushLook = G.bushes[plant.kind], rand = rng(plant.seed), [x, z] = gridPoint(grid, plant.u, plant.w), [wide, tall] = G.bushSize;
  const color = look.colors[Math.floor(rand() * look.colors.length)]!, tint = G.bushTint;
  return {
    x, z, y: ground(x, z) + G.bedLift + (plant.y ?? 0), yaw: rand() * Math.PI * 2,
    size: [plant.r * wide!, plant.h * tall!, plant.r * wide!],
    color: [color[0] * tint[0]!, color[1] * tint[1]!, color[2] * tint[2]!], ...(look.flower ? { flower: look.flower } : {}),
  };
}

/** Pure: every bush of a fitted building's grounds, standing on the same soil as its rocks and grasses. */
export function gardenBushes(mass: Massing, baseY: number, heightAt: (x: number, z: number) => number): GardenBush[] {
  const ground = plantingGround(mass, baseY, facadeGround(mass, baseY, heightAt));
  return (mass.plants ?? []).flatMap((p) => ("points" in p ? [] : gardenBush(mass.grid, p, ground) ?? []));
}
