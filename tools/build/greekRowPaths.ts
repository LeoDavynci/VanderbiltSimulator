import { gridPoint } from "../../shared/grid";
import type { PathOut } from "./paths";

// Estimated clear widths in metres. Compare the West End block aerials with
// IMG_6113, 6110 and 6109. Preserve OSM junction vertices for routing.
const widths = new Map<number, number>([
  [681462530, 8.6], // Vanderbilt Place
  [1052161819, 8], // Kensington Place west of 25th
  [1052161822, 5.8], // Kensington Promenade
  [1052161818, 3.6], // central north-south walk
  [722828015, 3.2], [722828017, 3.2], // east-west walk beside the oval
  [1052161817, 1.8], // oval return
  [1053160443, 1.65], [1053160449, 1.65], // garden walks
  [1053160445, 2.62], [1053160450, 2.69], [1053160452, 2.32], [1053160456, 1.65],
  [19479452, 6.2], [1120485749, 5.6], [722828011, 5.4],
]);

// Former 24th and West Side Row are still tagged as service roads.
const greenways = new Set([19479452, 1120485749, 722828011]);
const pavers = new Set([...greenways, 1052161822, 1052161818, 722828015, 722828017]);

export function fitGreekRow(paths: PathOut[]): void {
  for (const p of paths) {
    if (p.area) continue;
    const id = Number(p.id.slice(4));
    const width = widths.get(id);
    if (!width) continue;
    p.width = width;
    if (greenways.has(id)) p.kind = "sidewalk";
    if (pavers.has(id)) p.pavers = true;
  }
  // IMG_6109: a single straight run from the ramp to the promenade.
  // Move the shared nodes on both crossing walks too, preserving route links.
  const ato = paths.find(p => p.id === "way/1053160445");
  if (ato?.points.length === 3) {
    const aligned = [-18.85, -12.19, -5.30].map(w => gridPoint(58.5, -470.22, w));
    const old = ato.points;
    for (const p of paths) {
      if (!["way/1053160445", "way/1053160443", "way/1052161822"].includes(p.id)) continue;
      p.points = p.points.map(([x,z]) => aligned[old.findIndex(([a,b]) => a === x && b === z)] ?? [x,z]);
    }
  }
  // The promenade flares along the south retaining wall and at the walk
  // junctions. These paving aprons add no duplicate routing edges.
  const apron = (id: string, ring: [number, number][], grid = 58.6) => {
    paths.push({ id: "greek/" + id, kind: "plaza", area: true, width: 0, pavers: true,
      points: ring.map(([u, w]) => gridPoint(grid, u, w).map(v => +v.toFixed(2)) as [number, number]) });
  };
  // The northern arm narrows where it turns west along the garden.
  const arm = paths.find(p => p.id === "way/1052161823");
  if (arm && arm.points.length === 10) {
    paths.push({ ...arm, id: arm.id + "#garden", points: arm.points.slice(3) });
    arm.points = arm.points.slice(0, 4);
    // IMG_6054. The rack bay is a widening of the brick walk. Keep its
    // inner edge inside the walk so only the lawn perimeter gets a border.
    apron("pi-phi-bikes", [
      [-368,-35.05],[-369.6,-35.05],[-370.1,-34.9],[-370.55,-34.48],
      [-372.88,-34.48],[-372.88,-23.35],[-370.55,-23.35],
      [-370.1,-22.93],[-369.6,-22.78],[-368,-22.78],
    ], 59.3);
    arm.width = 4.4;
    arm.pavers = true;
  }
  if (paths.some(p => p.id === "way/1052161822")) {
    // Phi Psi's stair forecourt joins the pavers along the lowest retaining wall.
    apron("phi-psi", [[-340,-3],[-336,-7.6],[-317,-7.6],[-312,-2],[-325,-3]], 58.9);
    apron("terrace", [[-437,-4],[-367,-4],[-364,0],[-377,2.3],[-391,4.8],[-400,4.8],[-411,2],[-422,0]]);
    apron("central", [[-376,-3],[-371,-6],[-367,-9],[-362,-6],[-354,-4],[-360,0],[-359,4],[-364,4],[-370,2]]);
    apron("west", [[-491,-9],[-483,-5],[-483,-3],[-491,0]]);
  }
  // Keep the opening between the stone seating rows grassed.
  if (paths.some(p => p.id === "way/722828017")) {
    apron("oval", [[-361,61],[-355,57],[-349,61],[-354,67]]);
  }
}
