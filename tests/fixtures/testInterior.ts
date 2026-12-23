// A made-up 20 x 16 m house that uses every feature of the plan format. It is never registered in the game.
// 10 pixels per meter, top of the plan faces grid north.
import type { InteriorPlan, PlanRect, PlanWall } from "../../shared/interiorPlan";

const atrium: PlanRect = [50, 70, 20, 60];
const slabs: PlanRect[] = [[0, 200, 0, 160]];

const outline = (bottom: PlanWall["openings"], left: PlanWall["openings"]): PlanWall[] => [
  { dir: "x", at: 0, from: 0, to: 200, t: 3, openings: [{ kind: "window", a: 20, b: 50 }] },
  { dir: "x", at: 160, from: 0, to: 200, t: 3, openings: bottom },
  { dir: "y", at: 0, from: 0, to: 160, t: 3, openings: left },
  { dir: "y", at: 200, from: 0, to: 160, t: 3, color: [0.2, 0.4, 0.6, 1], openings: [{ kind: "blocked", a: 95, b: 155 }] }, // painted, and walled up behind signs
];

/** Two top rooms and a stair hall, all opening onto the hall below. */
const upper: PlanWall[] = [
  { dir: "x", at: 90, from: 0, to: 200, t: 3, openings: [{ kind: "door", name: "west room", a: 30, b: 42 }, { kind: "door", a: 90, b: 102 }, { kind: "door", a: 150, b: 190, head: 3 }] },
  { dir: "y", at: 80, from: 0, to: 90, t: 2 },
  { dir: "y", at: 120, from: 0, to: 90, t: 2 },
];

export const TEST_PLAN: InteriorPlan = {
  slug: "testHouse",
  buildingId: "test/house",
  grid: 0,
  elevation: 1500,
  storey: 4.2,
  frame: { px: [0, 160], uw: [0, 0], pxPerM: 10, top: "+u" },
  floors: [
    {
      id: "B", y: -4.2, slabs,
      walls: [
        ...outline([], []), ...upper,
        { dir: "y", at: 70, from: 90, to: 125, t: 2, height: 2.2 }, // a divider with a wide way round it
      ],
      rooms: [{ name: "basement store", at: [40, 40] }, { name: "basement hall", at: [100, 140] }],
    },
    {
      id: "1", y: 0, slabs, openAbove: [atrium],
      fixtures: [{ rect: [54, 66, 28, 44], y: 0, h: 0.7, color: [0.5, 0.3, 0.2, 1], surface: "solid" }],
      murals: [{ from: [90, 1.5], to: [110, 1.5], layers: [[{ points: [[0, 1], [2, 1], [1, 2]], color: [0.8, 0.6, 0.3, 1] }]] }],
      chairs: [{ at: [50, 36], faces: "right", style: "wood", color: [0.7, 0.45, 0.2, 1] }, { at: [71, 36], faces: "left", style: "shell", color: [0.2, 0.3, 0.4, 1] }, { at: [60, 24], faces: "bottom", style: "stool", color: [0.6, 0.6, 0.6, 1] }],
      walls: [
        ...outline([{ kind: "exit", a: 90, b: 106, name: "Front doors" }], [{ kind: "exit", a: 100, b: 112, name: "Side door" }]),
        ...upper,
        { dir: "y", at: 70, from: 90, to: 160, t: 1, style: "glass", openings: [{ kind: "door", a: 110, b: 122 }] },
        { dir: "x", at: 130, from: 140, to: 200, t: 1, style: "half" },
      ],
      rooms: [{ name: "parlor", at: [40, 40] }, { name: "lift lobby", at: [100, 50] }, { name: "study", at: [35, 130] }, { name: "hall", at: [100, 110] }],
    },
    {
      id: "2", y: 4.2, canopy: [atrium],
      prisms: [{ points: [[50,20],[55,34],[55,46],[50,60]], y: -0.15, h: 0.15, color: [0.7,0.6,0.5,1], solid: true }],
      guards: [{ points: [[50,20],[55,34],[55,46],[50,60]], y: 0, cap: [0.5,0.3,0.2,1],
        post: [0.5,0.5,0.5,1], band: [0.2,0.3,0.4,1], apron: [1,1,1,1] }],
      slabs: [[0, 50, 0, 160], [70, 200, 0, 160], [50, 70, 0, 20], [50, 70, 60, 160]],
      walls: [
        ...outline([{ kind: "window", a: 80, b: 120 }], []), ...upper,
        { dir: "x", at: 20, from: 50, to: 70, t: 1, style: "rail" },
        { dir: "x", at: 60, from: 50, to: 70, t: 1, style: "rail" },
        { dir: "y", at: 70, from: 20, to: 60, t: 1, style: "rail" },
      ],
      rooms: [{ name: "bedroom", at: [40, 40] }, { name: "upper lobby", at: [100, 50] }, { name: "landing", at: [100, 120] }],
    },
  ],
  stairs: [
    { from: "B", to: "1", rect: [130, 190, 104, 126], up: "right", shape: "straight" },
    { from: "1", to: "2", rect: [150, 190, 10, 70], up: "top", shape: "switchback" },
  ],
  // A small stand beside the house: a curved balcony of chairs with a tunnel, a divider and a back wall.
  arena: {
    centre: [60, 8], floor: 0,
    tiers: [{ name: "stand", side: "north", seat: "chair", rows: 6, front: 8, tread: 0.8, z0: 4, rise: 0.4, half: 8, bow: [2, 2], back: 14, hang: 0.4,
      aisles: [{ at: -4, width: 1.2 }, { at: 4, width: 1.2, from: 0, to: 3 }], dividers: [3], cut: { at: 4, width: 2, from: 3, to: 6, z: 5.2 }, backWall: { height: 3, doors: [-4] }, sections: [] }],
  },
  elevators: [{ car: "T1", at: [120, 40], faces: "left", floors: ["B", "1", "2"] }],
};

/** Where its outside doors would be, one meter beyond each inside exit, as grid points. */
export const TEST_OUTSIDE: [number, number][] = [[-1, 9.8], [5.4, -1]];
