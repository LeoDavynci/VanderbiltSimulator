// The playbook: where the 7 line up and what each does. Pure data, in yards. Every formation has two tackles with the ball between them, three receivers
// spread over the field, and a back. A route step is counted from where the receiver lined up, and its dx is away from the ball: out is positive, in is negative.
import type { DefenseJob, DefensePlay, OffenseJob, OffensePlay, RouteStep } from "./footballTypes";

type Spot = readonly [number, number];
const LINE: readonly Spot[] = [[-1.6, -0.6], [1.6, -0.6]]; // left tackle, right tackle
const form = (qb: Spot, rb: Spot, wr1: Spot, wr2: Spot, wr3: Spot): readonly Spot[] => [qb, rb, wr1, wr2, wr3, ...LINE];

const SHOTGUN = form([0, -5], [-2, -5.2], [-16, -0.6], [16, -0.6], [-8.5, -1.6]);
const TRIPS = form([0, -5], [2, -5.2], [-16, -0.6], [17, -0.6], [9, -1.6]); // two receivers and the back on the right
const UNDER_CENTER = form([0, -1.7], [0, -7], [-14, -0.6], [14, -0.6], [-7, -1.6]);
const TIGHT = form([0, -5], [-2, -5.2], [-13, -0.6], [9, -1.6], [-6.5, -1.6]);

const QB: OffenseJob = { kind: "quarterback" }, PASS: OffenseJob = { kind: "passBlock" };
const run = (dx = 0): OffenseJob => ({ kind: "runBlock", dx }), carry = (dx: number): OffenseJob => ({ kind: "carry", dx }), route = (...steps: RouteStep[]): OffenseJob => ({ kind: "route", steps });

// jobs are in OFFENSE_SLOTS order: QB, RB, WR1, WR2, WR3, LT, RT. Only the receivers are thrown to: a back on a route is a decoy. The right tackle tells
// everyone a run (runBlock) from a pass or a draw (passBlock).
export const OFFENSE_PLAYS: readonly OffensePlay[] = [
  { id: "inside", name: "Up the Middle", blurb: "Hand it off and run behind the big guys.", group: "run", line: UNDER_CENTER, reads: [],
    jobs: [QB, carry(0.4), run(), run(), run(1), run(), run()] },
  { id: "outside", name: "Outside Sweep", blurb: "Race to the right edge, then turn it upfield.", group: "run", line: SHOTGUN, reads: [],
    jobs: [QB, carry(7), run(), run(-1), run(), run(1.5), run(1.5)] },
  { id: "draw", name: "Draw", blurb: "Looks like a pass. It is not a pass.", group: "run", line: SHOTGUN, reads: [],
    jobs: [QB, carry(-0.8), route([0, 14]), route([0, 14]), route([0, 9], [4, 11]), PASS, PASS] },
  { id: "slants", name: "Quick Slants", blurb: "Three steps, cut inside, throw it now.", group: "short", line: SHOTGUN, reads: [2, 3, 4],
    jobs: [QB, route([2, 5], [5, 6]), route([0, 3.5], [-8, 9]), route([0, 3.5], [-8, 9]), route([0, 4], [6, 5]), PASS, PASS] },
  { id: "curls", name: "Curls", blurb: "Run deep, stop, turn around, catch.", group: "short", line: SHOTGUN, reads: [4, 2, 3],
    jobs: [QB, PASS, route([0, 12], [-1.5, 9.5]), route([0, 12], [-1.5, 9.5]), route([0, 8], [-1, 6]), PASS, PASS] },
  { id: "screen", name: "Screen Pass", blurb: "Let them rush, then dump it over their heads.", group: "short", line: SHOTGUN, reads: [4],
    jobs: [QB, PASS, run(), route([0, 14], [1, 20]), route([1, -1.5], [3.5, -1]), run(-4), PASS] },
  { id: "crossers", name: "Crossers", blurb: "Two receivers cross paths and lose their defenders.", group: "short", line: TIGHT, reads: [4, 3, 2],
    jobs: [QB, route([4, 4], [7, 5]), route([0, 11], [-11, 13]), route([0, 5], [-18, 8]), route([-1, 3], [-20, 5.5]), PASS, PASS] },
  { id: "verticals", name: "Three Verticals", blurb: "Everybody go long.", group: "deep", line: SHOTGUN, reads: [4, 2, 3],
    jobs: [QB, PASS, route([1, 12], [2, 40]), route([1, 12], [2, 40]), route([0, 10], [-3, 40]), PASS, PASS] },
  { id: "postCorner", name: "Post and Corner", blurb: "One breaks to the posts, one to the flag.", group: "deep", line: SHOTGUN, reads: [2, 4, 3],
    jobs: [QB, PASS, route([0, 12], [-9, 30]), route([0, 14], [1.5, 11]), route([0, 11], [8, 21]), PASS, PASS] },
  { id: "flood", name: "Flood the Right", blurb: "Three receivers, one side, one long throw.", group: "deep", line: TRIPS, reads: [4, 3, 2],
    jobs: [QB, route([6, 2], [12, 3.5]), route([0, 9], [-24, 15]), route([0.5, 13], [1, 40]), route([0, 10], [7, 11.5]), PASS, PASS] },
  { id: "endAround", name: "End Around", blurb: "Everyone goes one way. The receiver sneaks the other.", group: "trick", line: TIGHT, reads: [],
    jobs: [QB, run(-4), run(), run(-1), carry(8), run(-1), run(-1)] },
  { id: "reverse", name: "Reverse", blurb: "Hand it off, then hand it off again going back.", group: "trick", line: TIGHT, reads: [],
    jobs: [QB, carry(6), run(), carry(-9), run(-1), run(-1), run(1)] },
];

const FRONT: readonly Spot[] = [[-2.4, 0.9], [2.4, 0.9]]; // the two ends, each on the outside shoulder of a tackle
const RUSH: DefenseJob = { kind: "rush" }, BLITZ: DefenseJob = { kind: "blitz" }, CONTAIN: DefenseJob = { kind: "contain" };
const man = (slot: number): DefenseJob => ({ kind: "man", slot }), zone = (x: number, z: number, r: number): DefenseJob => ({ kind: "zone", x, z, r });

// jobs are in DEFENSE_SLOTS order: DE1, DE2, LB1, LB2, CB1, CB2, S1. The sim lines a corner up over the widest receiver on his side, and a man defender over his man.
export const DEFENSE_PLAYS: readonly DefensePlay[] = [
  { id: "cover2", name: "Cover 2", blurb: "Two deep, three short. Safe against almost anything.", group: "zone", line: [...FRONT, [-2.6, 4.2], [2.6, 4.2], [-16, 7], [16, 7], [0, 8]],
    jobs: [RUSH, RUSH, zone(-10, 8, 7), zone(10, 8, 7), zone(-12, 19, 13), zone(12, 19, 13), zone(0, 10, 7)] },
  { id: "cover3", name: "Cover 3", blurb: "Three deep. Good against the long ball.", group: "zone", line: [...FRONT, [-2.4, 4.2], [2.4, 4.2], [-16, 7.5], [16, 7.5], [0, 11]],
    jobs: [CONTAIN, CONTAIN, zone(-8, 8, 8), zone(8, 8, 8), zone(-18, 18, 10), zone(18, 18, 10), zone(0, 20, 11)] },
  { id: "man", name: "Man to Man", blurb: "Everyone picks a receiver and stays with him.", group: "man", line: [...FRONT, [-1, 4.2], [-8, 5], [-16, 5], [16, 5], [0, 10]],
    jobs: [RUSH, RUSH, man(1), man(4), man(2), man(3), zone(0, 20, 16)] },
  { id: "blitz", name: "Blitz", blurb: "Send four. Get there first or get burned.", group: "blitz", line: [...FRONT, [-4.4, 3], [4.4, 3], [-16, 4], [16, 4], [-8, 5]],
    jobs: [RUSH, RUSH, BLITZ, BLITZ, man(2), man(3), man(4)] },
  { id: "goalLine", name: "Goal Line", blurb: "Pack the middle and stop the run.", group: "run", line: [[-3.2, 0.9], [3.2, 0.9], [-1, 2.6], [1, 4.2], [-16, 3.5], [16, 3.5], [-7, 5]],
    jobs: [CONTAIN, CONTAIN, BLITZ, zone(0, 5, 9), man(2), man(3), man(4)] },
  { id: "prevent", name: "Prevent", blurb: "Give up the short stuff. Nothing gets behind you.", group: "deep", line: [...FRONT, [-6, 9], [6, 9], [-16, 13], [16, 13], [0, 19]],
    jobs: [CONTAIN, CONTAIN, zone(-9, 11, 9), zone(9, 11, 9), zone(-17, 25, 11), zone(17, 25, 11), zone(0, 28, 11)] },
  { id: "fireZone", name: "Zone Blitz", blurb: "Three come, three stay deep, and nobody knows which three.", group: "blitz", line: [...FRONT, [-4.4, 3.2], [2.6, 4.2], [-16, 7.5], [16, 7.5], [0, 11]],
    jobs: [RUSH, CONTAIN, BLITZ, zone(0, 8, 10), zone(-18, 18, 10), zone(18, 18, 10), zone(0, 20, 11)] },
  { id: "edgeBlitz", name: "Edge Blitz", blurb: "One more comes around the corner. Mind the man he left.", group: "blitz", line: [...FRONT, [5.4, 2.2], [-1, 4.2], [-16, 5], [16, 5], [-8, 5]],
    jobs: [RUSH, RUSH, BLITZ, man(1), man(2), man(3), man(4)] },
  { id: "twoMan", name: "Two Man", blurb: "A man on every receiver, and two deep in case he is fast.", group: "man", line: [...FRONT, [-8, 4.8], [4, 9], [-16, 4], [16, 4], [-4, 9]],
    jobs: [RUSH, RUSH, man(4), zone(12, 19, 13), man(2), man(3), zone(-12, 19, 13)] },
  { id: "quarters", name: "Four Deep", blurb: "Four across the back. Long balls come here to retire.", group: "zone", line: [...FRONT, [0, 4.2], [4.5, 8], [-16, 7.5], [16, 7.5], [-4.5, 8]],
    jobs: [RUSH, RUSH, zone(0, 9, 10), zone(7, 17, 8), zone(-19, 17, 8), zone(19, 17, 8), zone(-7, 17, 8)] },
];
