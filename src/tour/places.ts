// Where the tours stop: on a sidewalk outside each place, in world meters, facing it. Checked against the map in tests/unit/tour.test.ts.
const spot = (x: number, z: number, tox: number, toz: number) => ({ x, z, yaw: Math.atan2(tox - x, toz - z) });

export const PLACES = {
  commons: spot(536.4, -742.1, 509, -722),
  ingram: spot(556.1, -863.6, 545, -831),
  stevenson: spot(82.2, -329.8, 78, -389),
  featheringill: spot(23.4, -311.2, -26, -379),
  rand: spot(-15, -241.5, -24, -205),
  library: spot(239.5, -241.1, 224, -275),
  kirkland: spot(-32.3, -5.2, -1, 1),
  alumniLawn: spot(-66.8, -23.6, -48, -29),
  rec: spot(-574.3, -804.8, -554, -912),
  bookstore: spot(-493, -177.5, -513, -204),
} as const;

/** Buildings with an inside to walk into. */
export const INSIDE = { stevenson: "way/544597163", featheringill: "way/178414029" } as const;
