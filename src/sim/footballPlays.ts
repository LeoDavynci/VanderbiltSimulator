// The playbook: where the 11 line up and what each does. Pure data, in yards. Every formation has seven on the line: the five linemen, a receiver split wide
// left and the tight end right. A route step is counted from where the receiver lined up, and its dx is away from the ball: out is positive, in is negative.
import type { DefenseJob, DefensePlay, OffenseJob, OffensePlay, RouteStep } from "./footballTypes";

type Spot = readonly [number, number];
const LINE: readonly Spot[] = [[-3.2, -0.6], [-1.6, -0.6], [0, -0.6], [1.6, -0.6], [3.2, -0.6]]; // left tackle to right tackle
const form = (qb: Spot, rb: Spot, wr1: Spot, wr2: Spot, wr3: Spot, te: Spot = [4.8, -0.6]): readonly Spot[] => [qb, rb, wr1, wr2, wr3, te, ...LINE];

const SHOTGUN = form([0, -5], [-2, -5.2], [-16, -0.6], [16, -1.6], [-8.5, -1.6]);
const SHOTGUN_RIGHT = form([0, -5], [2, -5.2], [-16, -0.6], [16, -1.6], [-8.5, -1.6]); // the back on the other side
const UNDER_CENTER = form([0, -1.7], [0, -7], [-14, -0.6], [14, -1.6], [-4.8, -1.6]);
const TIGHT = form([0, -5], [-2, -5.2], [-13, -0.6], [9, -1.6], [-6.5, -1.6]);

const QB: OffenseJob = { kind: "quarterback" }, PASS: OffenseJob = { kind: "passBlock" };
const run = (dx = 0): OffenseJob => ({ kind: "runBlock", dx }), carry = (dx: number): OffenseJob => ({ kind: "carry", dx }), route = (...steps: RouteStep[]): OffenseJob => ({ kind: "route", steps });
const five = (j: OffenseJob): readonly OffenseJob[] => [j, j, j, j, j];

// jobs are in OFFENSE_SLOTS order: QB, RB, WR1, WR2, WR3, TE, LT, LG, C, RG, RT
export const OFFENSE_PLAYS: readonly OffensePlay[] = [
  { id: "inside", name: "Up the Middle", blurb: "Hand it off and run behind the big guys.", group: "run", line: UNDER_CENTER, reads: [],
    jobs: [QB, carry(0.8), run(), run(), run(1), run(), ...five(run())] },
  { id: "outside", name: "Outside Sweep", blurb: "Race to the right edge, then turn it upfield.", group: "run", line: SHOTGUN, reads: [],
    jobs: [QB, carry(8), run(), run(-1), run(), run(1), ...five(run(1.5))] },
  { id: "draw", name: "Draw", blurb: "Looks like a pass. It is not a pass.", group: "run", line: SHOTGUN, reads: [],
    jobs: [QB, carry(-0.8), route([0, 14]), route([0, 14]), route([0, 9], [4, 11]), run(), ...five(PASS)] },
  { id: "slants", name: "Quick Slants", blurb: "Three steps, cut inside, throw it now.", group: "short", line: SHOTGUN, reads: [2, 3, 4, 5, 1],
    jobs: [QB, route([2, 5], [5, 6]), route([0, 3.5], [-8, 9]), route([0, 3.5], [-8, 9]), route([0, 4], [6, 5]), route([0, 6], [0.5, 5]), ...five(PASS)] },
  { id: "curls", name: "Curls", blurb: "Run deep, stop, turn around, catch.", group: "short", line: SHOTGUN, reads: [4, 2, 3, 5, 1],
    jobs: [QB, route([4, 3], [6, 4]), route([0, 12], [-1.5, 9.5]), route([0, 12], [-1.5, 9.5]), route([0, 8], [-1, 6]), route([0, 7], [-2, 5.5]), ...five(PASS)] },
  { id: "screen", name: "Screen Pass", blurb: "Let them rush, then dump it over their heads.", group: "short", line: SHOTGUN, reads: [1],
    jobs: [QB, route([0.5, 1], [6, 1.5], [7, 6]), route([0, 14]), route([0, 16]), run(-1), run(), PASS, run(-5), run(-4), PASS, PASS] },
  { id: "crossers", name: "Crossers", blurb: "Two receivers cross paths and lose their defenders.", group: "short", line: TIGHT, reads: [4, 5, 2, 3, 1],
    jobs: [QB, route([4, 4], [7, 5]), route([0, 11], [-11, 13]), route([1, 12], [4, 20]), route([-1, 3], [-20, 5.5]), route([0, 5], [-18, 8]), ...five(PASS)] },
  { id: "verticals", name: "Four Verticals", blurb: "Everybody go long.", group: "deep", line: SHOTGUN, reads: [4, 5, 2, 3, 1],
    jobs: [QB, route([1, 5], [1, 6]), route([1, 12], [2, 40]), route([1, 12], [2, 40]), route([0, 10], [1, 40]), route([1, 10], [2, 40]), ...five(PASS)] },
  { id: "postCorner", name: "Post and Corner", blurb: "One breaks to the posts, one to the flag.", group: "deep", line: SHOTGUN, reads: [2, 4, 3, 5],
    jobs: [QB, PASS, route([0, 12], [-9, 30]), route([0, 14], [1.5, 11]), route([0, 11], [8, 21]), route([0, 4], [-12, 6]), ...five(PASS)] },
  { id: "flood", name: "Flood the Right", blurb: "Three receivers, one side, one long throw.", group: "deep", line: SHOTGUN_RIGHT, reads: [5, 3, 4, 1],
    jobs: [QB, route([6, 2], [12, 3.5]), route([0, 13], [-8, 24]), route([0.5, 13], [1, 40]), route([0, 9], [-24, 15]), route([0, 10], [9, 11.5]), ...five(PASS)] },
  { id: "endAround", name: "End Around", blurb: "Everyone goes one way. The receiver sneaks the other.", group: "trick", line: TIGHT, reads: [],
    jobs: [QB, run(-4), run(), run(-1), carry(8), run(), ...five(run(-1))] },
  { id: "reverse", name: "Reverse", blurb: "Hand it off, then hand it off again going back.", group: "trick", line: TIGHT, reads: [],
    jobs: [QB, carry(6), run(), carry(-9), run(-1), run(), run(-1), run(-1), run(), run(1), run(1)] },
];

const FRONT: readonly Spot[] = [[-4.4, 0.9], [-1.2, 0.9], [1.6, 0.9], [5.4, 0.9]]; // end, tackle, tackle, end
const RUSH: DefenseJob = { kind: "rush" }, BLITZ: DefenseJob = { kind: "blitz" }, CONTAIN: DefenseJob = { kind: "contain" };
const man = (slot: number): DefenseJob => ({ kind: "man", slot }), zone = (x: number, z: number, r: number): DefenseJob => ({ kind: "zone", x, z, r });

// jobs are in DEFENSE_SLOTS order: DE1, DT1, DT2, DE2, LB1, LB2, LB3, CB1, CB2, S1, S2. The sim lines a corner up over the widest receiver on his side, and a man defender over his man.
export const DEFENSE_PLAYS: readonly DefensePlay[] = [
  { id: "cover2", name: "Cover 2", blurb: "Two deep, five short. Safe against almost anything.", group: "zone", line: [...FRONT, [-5, 4.5], [0, 4.8], [5, 4.5], [-16, 5], [16, 5], [-9, 13], [9, 13]],
    jobs: [RUSH, RUSH, RUSH, RUSH, zone(-8, 9, 6), zone(0, 11, 6), zone(8, 9, 6), zone(-19, 6, 7), zone(19, 6, 7), zone(-12, 19, 13), zone(12, 19, 13)] },
  { id: "cover3", name: "Cover 3", blurb: "Three deep. Good against the long ball.", group: "zone", line: [...FRONT, [-5, 4.5], [0, 4.8], [5, 4.5], [-16, 7.5], [16, 7.5], [0, 14], [8, 8]],
    jobs: [CONTAIN, RUSH, RUSH, CONTAIN, zone(-14, 7, 7), zone(-4, 9, 6), zone(5, 9, 6), zone(-18, 18, 10), zone(18, 18, 10), zone(0, 20, 11), zone(15, 7, 7)] },
  { id: "man", name: "Man to Man", blurb: "Everyone picks a receiver and stays with him.", group: "man", line: [...FRONT, [-4, 4.5], [0, 4.8], [5, 4.5], [-16, 5], [16, 5], [0, 14], [-8, 6]],
    jobs: [RUSH, RUSH, RUSH, RUSH, man(1), zone(0, 9, 7), man(5), man(2), man(3), zone(0, 20, 16), man(4)] },
  { id: "blitz", name: "Blitz", blurb: "Send six. Get there first or get burned.", group: "blitz", line: [...FRONT, [-3, 3], [0, 4.5], [3.4, 3], [-16, 4], [16, 4], [5, 7], [-8, 5]],
    jobs: [CONTAIN, RUSH, RUSH, CONTAIN, BLITZ, man(1), BLITZ, man(2), man(3), man(5), man(4)] },
  { id: "goalLine", name: "Goal Line", blurb: "Pack the middle and stop the run.", group: "run", line: [...FRONT, [-3.2, 2.6], [0, 4.2], [3.6, 2.6], [-16, 3.5], [16, 3.5], [6.4, 6], [-7, 6]],
    jobs: [CONTAIN, RUSH, RUSH, CONTAIN, BLITZ, man(1), BLITZ, man(2), man(3), man(5), man(4)] },
  { id: "prevent", name: "Prevent", blurb: "Give up the short stuff. Nothing gets behind you.", group: "deep", line: [...FRONT, [-8, 9], [0, 10], [8, 9], [-16, 13], [16, 13], [-7, 19], [7, 19]],
    jobs: [CONTAIN, RUSH, RUSH, CONTAIN, zone(-12, 11, 8), zone(0, 11, 8), zone(12, 11, 8), zone(-19, 25, 9), zone(19, 25, 9), zone(-7, 28, 10), zone(7, 28, 10)] },
  { id: "fireZone", name: "Zone Blitz", blurb: "Five come, three stay deep, and nobody knows which five.", group: "blitz", line: [...FRONT, [-3.4, 3.2], [-1, 4.8], [4.4, 4.5], [-16, 7.5], [16, 7.5], [0, 14], [9, 7]],
    jobs: [RUSH, RUSH, RUSH, CONTAIN, BLITZ, zone(-11, 7, 8), zone(1, 8, 7), zone(-18, 18, 10), zone(18, 18, 10), zone(0, 20, 11), zone(13, 7, 8)] },
  { id: "edgeBlitz", name: "Edge Blitz", blurb: "One more comes around the corner. Mind the man he left.", group: "blitz", line: [...FRONT, [-5, 5], [0, 4.6], [5, 4.5], [-16, 5], [16, 5], [0, 14], [-7.4, 2.2]],
    jobs: [RUSH, RUSH, RUSH, RUSH, man(4), man(1), man(5), man(2), man(3), zone(0, 20, 16), BLITZ] },
  { id: "twoMan", name: "Two Man", blurb: "A man on everybody, and two deep in case he is fast.", group: "man", line: [...FRONT, [-6, 4.8], [0, 4.8], [5, 4.5], [-16, 4], [16, 4], [-9, 14], [9, 14]],
    jobs: [RUSH, RUSH, RUSH, RUSH, man(4), man(1), man(5), man(2), man(3), zone(-12, 19, 13), zone(12, 19, 13)] },
  { id: "quarters", name: "Four Deep", blurb: "Four across the back. Long balls come here to retire.", group: "zone", line: [...FRONT, [-6, 4.8], [0, 4.8], [6, 4.8], [-16, 7.5], [16, 7.5], [-6, 11], [6, 11]],
    jobs: [RUSH, RUSH, RUSH, RUSH, zone(-11, 8, 8), zone(0, 9, 7), zone(11, 8, 8), zone(-19, 17, 8), zone(19, 17, 8), zone(-7, 17, 8), zone(7, 17, 8)] },
];
